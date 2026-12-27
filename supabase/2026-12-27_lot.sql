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

-- 4. Recherche de joueurs en tapant le debut du pseudo (amis et alliances). Rien de prive : pseudo, photo, niveau, en ligne
create or replace function public.players_search(p_q text) returns json language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); q text := lower(trim(coalesce(p_q, '')));
begin
  if me is null or length(q) < 2 or length(q) > 12 then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', t.id, 'name', t.name, 'avatar', t.avatar, 'level', t.level, 'online', t.online, 'ally', t.ally, 'friend', t.friend) order by t.k, t.online desc, t.name)
    from (select p.id, p.name, p.avatar, p.level, coalesce(p.last_seen > now() - interval '3 minutes', false) as online, p.alliance_id is not null as ally,
                 exists (select 1 from friends f where (f.a = me and f.b = p.id) or (f.b = me and f.a = p.id)) as friend,
                 case when lower(p.name) = q then 0 when strpos(lower(p.name), q) = 1 then 1 else 2 end as k
          from players p where p.id <> me and p.name is not null and strpos(lower(p.name), q) > 0
          order by k, online desc, p.name limit 8) t), '[]'::json);
end $$;

-- 5. Mode alsacien : offert a certains joueurs seulement. Offrir : insert into alsacien_gifts(pid) select id from players where name = 'PSEUDO' on conflict do nothing;
create table if not exists public.alsacien_gifts (pid uuid primary key references public.players(id) on delete cascade, created_at timestamptz not null default now());
alter table public.alsacien_gifts enable row level security; -- aucune policy : le joueur ne peut pas se l'offrir

create or replace function public.heartbeat() returns json language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n int; v boolean;
begin
  if me is null then raise exception 'non connecte'; end if;
  update players set last_seen = now() where id = me;
  select count(*) into n from messages where to_id = me and not seen;
  select coalesce(vip_until > now(), false) into v from players where id = me;
  return json_build_object('unread', n, 'vip', coalesce(v,false), 'aid', (select alliance_id from players where id = me), 'als', exists (select 1 from alsacien_gifts where pid = me));
end $$;

-- 6. Photo de profil : signalee par 3 joueurs differents en 30 jours => retiree et bloquee 30 jours (le filtre automatique est dans l'appli)
create table if not exists public.avatar_block (pid uuid primary key references public.players(id) on delete cascade, until timestamptz not null);
alter table public.avatar_block enable row level security;

create or replace function public.avatar_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.avatar is not null and exists (select 1 from avatar_block where pid = new.id and until > now()) then new.avatar := null; end if;
  return new;
end $$;
drop trigger if exists avatar_guard_t on public.players;
create trigger avatar_guard_t before insert or update of avatar on public.players for each row execute function public.avatar_guard();

create or replace function public.report_photo() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.target is not null and new.reason = 'photo'
     and exists (select 1 from players where id = new.target)
     and (select count(distinct reporter) from reports where target = new.target and reason = 'photo' and created_at > now() - interval '30 days') >= 3 then
    insert into avatar_block(pid, until) values (new.target, now() + interval '30 days') on conflict (pid) do update set until = excluded.until;
    update players set avatar = null where id = new.target;
  end if;
  return new;
end $$;
drop trigger if exists report_photo_t on public.reports;
create trigger report_photo_t after insert on public.reports for each row execute function public.report_photo();

revoke all on function public.avatar_guard(), public.report_photo(), public.players_search(text), public.heartbeat() from public;
grant execute on function public.players_search(text), public.heartbeat() to authenticated;
