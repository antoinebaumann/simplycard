-- EasyCards 27/12/2026 : classement mondial (general + par jeu), manille dans les ligues, moderation du chat.
-- A executer UNE fois dans Supabase > SQL Editor. Idempotent (peut etre relance sans casse). Ne supprime aucune donnee.

-- 1. La manille manquait dans les jeux acceptes : ses points de ligue n'arrivaient jamais au serveur
create or replace function public.league_set(p_game text, p_pts int) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); old int;
begin
  if me is null or p_game !~ '^(belote|contree|manille|whist|barbu|tarot|president|cinqrois|huit|echecs)$' then return; end if;
  select pts into old from league_points where pid = me and game = p_game;
  -- au plus +8 points par envoi (2 parties) pour limiter la triche
  insert into league_points (pid, game, pts) values (me, p_game, least(greatest(p_pts, 0), coalesce(old, 0) + 8))
  on conflict (pid, game) do update set pts = excluded.pts, updated_at = now();
end $$;

-- 2. Classement mondial. p_game null = general : moyenne des points de ligue sur les 8 jeux en ligne (jeu pas joue = 0)
create or replace function public.world_ranking(p_game text default null) returns json language sql stable security definer set search_path = public as $$
  with s as (
    select l.pid, case when p_game is null then round(sum(l.pts) / 8.0, 1) else sum(l.pts)::numeric end as pts
    from league_points l
    where l.game = any (array['belote','contree','manille','whist','barbu','tarot','president','cinqrois']) and (p_game is null or l.game = p_game)
    group by l.pid having sum(l.pts) > 0),
  r as (select s.pid, s.pts, rank() over (order by s.pts desc) as rk, p.name, p.avatar from s join players p on p.id = s.pid)
  select json_build_object(
    'total', (select count(*) from r),
    'rank', (select rk from r where pid = auth.uid()),
    'pts', (select pts from r where pid = auth.uid()),
    'top', coalesce((select json_agg(json_build_object('id', t.pid, 'rk', t.rk, 'name', t.name, 'avatar', t.avatar, 'pts', t.pts) order by t.rk, t.name)
                     from (select * from r order by rk, name limit 50) t), '[]'::json))
$$;

-- 3. Moderation : 1 avertissement, puis chat bloque 7 jours a chaque nouvelle insulte (le texte n'est jamais enregistre)
create table if not exists public.chat_mod (
  pid uuid primary key references public.players(id) on delete cascade,
  warned_at timestamptz, ban_until timestamptz, n int not null default 0
);
alter table public.chat_mod enable row level security; -- aucune policy : acces seulement par les fonctions ci-dessous

create or replace function public.chat_state() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('warned', coalesce((select warned_at is not null from chat_mod where pid = auth.uid()), false),
                           'until', (select ban_until from chat_mod where pid = auth.uid() and ban_until > now()))
$$;

create or replace function public.chat_strike(p_warned boolean default false) returns json language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); m chat_mod;
begin
  if me is null or not exists (select 1 from players where id = me) then return null; end if;
  insert into chat_mod(pid) values (me) on conflict do nothing;
  select * into m from chat_mod where pid = me for update;
  if m.ban_until is null or m.ban_until <= now() then
    if m.warned_at is null and not coalesce(p_warned, false) then
      update chat_mod set warned_at = now(), n = n + 1 where pid = me;
    else
      update chat_mod set warned_at = coalesce(warned_at, now()), ban_until = now() + interval '7 days', n = n + 1 where pid = me;
    end if;
  end if;
  return public.chat_state();
end $$;

-- le serveur refuse aussi les messages prives et le forum pendant le blocage
create or replace function public.chat_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from chat_mod where pid = auth.uid() and ban_until > now()) then raise exception 'chat_bloque'; end if;
  return new;
end $$;
drop trigger if exists chat_guard_msg on public.messages;
create trigger chat_guard_msg before insert on public.messages for each row when (new.kind = 'msg') execute function public.chat_guard();
drop trigger if exists chat_guard_post on public.forum_posts;
create trigger chat_guard_post before insert on public.forum_posts for each row execute function public.chat_guard();
drop trigger if exists chat_guard_topic on public.forum_topics;
create trigger chat_guard_topic before insert on public.forum_topics for each row execute function public.chat_guard();

revoke all on function public.chat_guard() from public;
grant execute on function public.league_set(text, int), public.world_ranking(text), public.chat_state(), public.chat_strike(boolean) to anon, authenticated;
