-- EasyCards 14/12/2026 : messages reserves aux amis (option), plus de galerie de photos, suppression du profil depuis l'appli, Donne du jour.
-- A executer UNE fois dans Supabase > SQL Editor. Idempotent (peut etre relance sans casse).

-- 1. « Je ne souhaite pas etre contacte par des joueurs qui ne sont pas mes amis »
alter table public.players add column if not exists friends_only boolean not null default false;
create or replace function public.set_contact_pref(p_friends_only boolean) returns text language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecte'; end if;
  update players set friends_only = coalesce(p_friends_only, false) where id = auth.uid();
  return 'ok';
end $$;

create or replace function public.send_message(p_to uuid, p_body text, p_kind text default 'msg') returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n int; ok boolean; amis boolean;
begin
  if me is null then raise exception 'non connecte'; end if;
  if p_kind not in ('msg', 'invite') then return 'refuse'; end if;
  if p_body is null or length(trim(p_body)) = 0 or length(p_body) > 300 then return 'longueur'; end if;
  if p_kind = 'msg' and public.ec_bad(p_body) then return 'filtre'; end if;
  if p_kind = 'invite' and p_body !~ '^[A-Z0-9]{4}\|[a-z]{3,12}$' then return 'refuse'; end if;
  select count(*) into n from messages where from_id = me and created_at > now() - interval '1 minute';
  if n >= 15 then return 'trop'; end if;
  amis := exists (select 1 from friends where status = 'ok' and ((a = me and b = p_to) or (a = p_to and b = me)));
  if not amis and exists (select 1 from players where id = p_to and friends_only) then return 'prive'; end if;
  ok := amis or public.ec_is_vip(me)
        or exists (select 1 from players a, players b where a.id = me and b.id = p_to and a.alliance_id is not null and a.alliance_id = b.alliance_id);
  if not ok then return 'pas_ami'; end if;
  insert into messages(from_id, to_id, kind, body) values (me, p_to, p_kind, trim(p_body));
  return 'ok';
end $$;

-- 2. Plus de galerie de photos entre joueurs (seulement la photo d'avatar, au choix du joueur)
update public.players set photos = '[]'::jsonb where photos is distinct from '[]'::jsonb;
create or replace function public.set_photos(p_photos jsonb) returns text language plpgsql security definer set search_path = public as $$
begin
  update players set photos = '[]'::jsonb where id = auth.uid();
  return 'refuse';
end $$;
create or replace function public.player_card(p_id uuid) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'level', p.level, 'rating', p.rating,
    'stars', case when p.stars_n > 0 then round(p.stars_sum::numeric / p.stars_n, 1) else null end, 'stars_n', p.stars_n,
    'vip', coalesce(p.vip_until > now(), false), 'online', coalesce(p.last_seen > now() - interval '3 minutes', false),
    'alliance', (select name from alliances where id = p.alliance_id), 'friends_only', p.friends_only,
    'photos', '[]'::jsonb, 'nphotos', 0)
  from players p where p.id = p_id
$$;

-- 3. Suppression du profil depuis l'appli (Apple 5.1.1 v) : efface toutes les donnees du joueur
--    (les achats restent dans ec_purchases : obligation comptable).
create or replace function public.delete_my_account() returns text language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid(); al record; nxt uuid;
begin
  if me is null then raise exception 'non connecte'; end if;
  delete from public.friends where a = me or b = me;
  delete from public.messages where from_id = me or to_id = me;
  delete from public.player_stars where rater = me or target = me;
  delete from public.alliance_invites where pid = me;
  delete from public.alliance_events where pid = me;
  for al in select id from public.alliances where ceo = me loop
    select id into nxt from public.players where alliance_id = al.id and id <> me order by created_at limit 1;
    if nxt is null then delete from public.alliances where id = al.id; else update public.alliances set ceo = nxt where id = al.id; end if;
  end loop;
  update public.forum_posts set author = null, author_name = 'Joueur parti' where author = me;
  update public.forum_topics set author = null, author_name = 'Joueur parti' where author = me;
  delete from public.league_points where pid = me;
  delete from public.referrals where referee = me or referrer = me;
  delete from public.tournament_players where pid = me;
  begin update public.tournament_tables set reported_by = null where reported_by = me; exception when others then null; end;
  delete from public.ec_active where pid = me;
  delete from public.reports where reporter = me or target = me;
  delete from public.daily_scores where pid = me;
  delete from public.players where id = me;
  delete from auth.users where id = me;
  return 'ok';
end $$;

-- 4. Donne du jour : un score par joueur et par jour, envoi accepte de 19h a 23h20 (heure de Paris)
create table if not exists public.daily_scores (day date not null, pid uuid not null, name text not null, game text not null, score int not null, created_at timestamptz not null default now(), primary key (day, pid));
create index if not exists daily_scores_day on public.daily_scores (day, score desc);
alter table public.daily_scores enable row level security;
create or replace function public.daily_top(p_day date) returns json language sql stable security definer set search_path = public as $$
  with r as (select pid, name, score, created_at, rank() over (order by score desc, created_at asc) rk from daily_scores where day = p_day)
  select json_build_object('n', (select count(*) from r),
    'top', coalesce((select json_agg(json_build_object('name', x.name, 'score', x.score, 'me', x.pid = auth.uid()) order by x.rk) from (select * from r order by rk limit 20) x), '[]'::json),
    'me', (select json_build_object('rank', rk, 'score', score) from r where pid = auth.uid()))
$$;
create or replace function public.daily_submit(p_day date, p_game text, p_score int) returns json language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); t timestamp := now() at time zone 'Europe/Paris'; nm text;
begin
  if me is null then raise exception 'non connecte'; end if;
  if p_day <> t::date or t::time < time '19:00' or t::time > time '23:20' then return json_build_object('err', 'ferme'); end if;
  if p_score < -3000 or p_score > 3000 or coalesce(p_game, '') !~ '^[a-z]{3,12}$' then return json_build_object('err', 'refuse'); end if;
  select name into nm from players where id = me;
  insert into daily_scores(day, pid, name, game, score) values (p_day, me, coalesce(nm, 'Joueur'), p_game, p_score) on conflict do nothing;
  return public.daily_top(p_day);
end $$;

grant execute on function public.set_contact_pref(boolean), public.send_message(uuid, text, text), public.set_photos(jsonb), public.player_card(uuid),
  public.delete_my_account(), public.daily_top(date), public.daily_submit(date, text, int) to authenticated;
grant execute on function public.daily_top(date) to anon;
