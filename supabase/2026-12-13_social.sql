-- EasyCards 13/12/2026 : amis, messages, invitations, forum, alliances, notes, signalements, photos, VIP, presence
-- A executer UNE fois dans Supabase > SQL Editor. Idempotent (peut etre relance sans casse).

alter table public.players add column if not exists last_seen timestamptz;
alter table public.players add column if not exists vip_until timestamptz;
alter table public.players add column if not exists photos jsonb not null default '[]'::jsonb;
alter table public.players add column if not exists alliance_id bigint;
alter table public.players add column if not exists stars_sum int not null default 0;
alter table public.players add column if not exists stars_n int not null default 0;

create table if not exists public.friends (a uuid not null, b uuid not null, status text not null default 'pending', created_at timestamptz not null default now(), primary key (a, b));
create table if not exists public.messages (id bigserial primary key, from_id uuid not null, to_id uuid not null, kind text not null default 'msg', body text not null, created_at timestamptz not null default now(), seen boolean not null default false);
create index if not exists messages_to on public.messages (to_id, id desc);
create index if not exists messages_from on public.messages (from_id, id desc);
create table if not exists public.reports (id bigserial primary key, reporter uuid not null, target uuid, target_name text, reason text, context text, created_at timestamptz not null default now());
create table if not exists public.forum_topics (id bigserial primary key, title text not null, author uuid, author_name text not null, pinned boolean not null default false, created_at timestamptz not null default now(), last_at timestamptz not null default now(), n_posts int not null default 0);
create table if not exists public.forum_posts (id bigserial primary key, topic_id bigint not null references public.forum_topics(id) on delete cascade, author uuid, author_name text not null, body text not null, created_at timestamptz not null default now());
create index if not exists forum_posts_topic on public.forum_posts (topic_id, id);
create table if not exists public.alliances (id bigserial primary key, name text not null unique, ceo uuid not null, created_at timestamptz not null default now());
create table if not exists public.alliance_invites (aid bigint not null references public.alliances(id) on delete cascade, pid uuid not null, created_at timestamptz not null default now(), primary key (aid, pid));
create table if not exists public.alliance_events (id bigserial primary key, aid bigint not null, pid uuid not null, name text not null, kind text not null, val int not null, created_at timestamptz not null default now(), unique (pid, kind, val));
create table if not exists public.player_stars (rater uuid not null, target uuid not null, game text not null, stars int not null check (stars between 1 and 5), created_at timestamptz not null default now(), primary key (rater, target, game));

alter table public.friends enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.forum_topics enable row level security;
alter table public.forum_posts enable row level security;
alter table public.alliances enable row level security;
alter table public.alliance_invites enable row level security;
alter table public.alliance_events enable row level security;
alter table public.player_stars enable row level security;
drop policy if exists forum_topics_read on public.forum_topics; create policy forum_topics_read on public.forum_topics for select using (true);
drop policy if exists forum_posts_read on public.forum_posts; create policy forum_posts_read on public.forum_posts for select using (true);
drop policy if exists alliances_read on public.alliances; create policy alliances_read on public.alliances for select using (true);
-- friends, messages, invites, events, stars, reports : lecture uniquement par les fonctions ci-dessous (aucune policy = aucun acces direct)

-- filtre anti-insultes / menaces cote serveur (le texte est refuse, donc jamais publie)
create or replace function public.ec_bad(t text) returns boolean language sql immutable as $$
  select lower(translate(coalesce(t,''), '0134@$€', 'oleaase')) ~ '(connard|connasse|encul|salope|salaud|\mpute\M|putain|batard|bâtard|\mfdp\M|\mntm\M|\mnique|\mtg\M|ta gueule|\mpd\M|pédé|\mpede\M|tapette|negro|nègre|\mnegre|bougnoul|youpin|bicot|\mcrève\M|\mcreve\M|vais te tuer|\mte tuer|tue[- ]toi|te buter|je te bute|\mviol\M|violer|fuck|\mshit\M|bitch|asshole|\mcunt\M|nigger|nigga|faggot|kill you|\mkys\M|hurensohn|scheiße|scheisse|arschloch|wichser|\mputa\M|cabrón|cabron|gilipollas|coño|vaffanculo|stronzo|cazzo|enfoiré|enfoire|abruti|débile|\mdebile|crétin|\mcretin|\mmongol|\mgogol|pétasse|petasse|grognasse)'
$$;

create or replace function public.ec_me() returns uuid language sql stable as $$ select auth.uid() $$;
create or replace function public.ec_is_vip(p uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select vip_until > now() from players where id = p), false)
$$;

create or replace function public.heartbeat() returns json language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n int; v boolean;
begin
  if me is null then raise exception 'non connecte'; end if;
  update players set last_seen = now() where id = me;
  select count(*) into n from messages where to_id = me and not seen;
  select coalesce(vip_until > now(), false) into v from players where id = me;
  return json_build_object('unread', n, 'vip', coalesce(v,false), 'aid', (select alliance_id from players where id = me));
end $$;

create or replace function public.friend_request(p_name text) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); t uuid; n int;
begin
  if me is null then raise exception 'non connecte'; end if;
  select id into t from players where lower(name) = lower(trim(p_name)) limit 1;
  if t is null then return 'introuvable'; end if;
  if t = me then return 'toi'; end if;
  select count(*) into n from friends where a = me or b = me; if n >= 200 then return 'plein'; end if;
  if exists (select 1 from friends where a = t and b = me) then
    update friends set status = 'ok' where a = t and b = me; return 'ami';
  end if;
  insert into friends(a, b) values (me, t) on conflict do nothing;
  insert into messages(from_id, to_id, kind, body) values (me, t, 'friend', 'demande');
  return 'envoye';
end $$;

create or replace function public.friend_accept(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin update friends set status = 'ok' where a = p_id and b = auth.uid(); end $$;

create or replace function public.friend_remove(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin delete from friends where (a = auth.uid() and b = p_id) or (a = p_id and b = auth.uid()); end $$;

create or replace function public.friends_list() returns table(id uuid, name text, avatar text, level int, online boolean, status text, incoming boolean, vip boolean) language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.avatar, p.level, coalesce(p.last_seen > now() - interval '3 minutes', false), f.status, (f.b = auth.uid()), coalesce(p.vip_until > now(), false)
  from friends f join players p on p.id = case when f.a = auth.uid() then f.b else f.a end
  where f.a = auth.uid() or f.b = auth.uid()
  order by 5 desc, p.name
$$;

create or replace function public.send_message(p_to uuid, p_body text, p_kind text default 'msg') returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n int; ok boolean;
begin
  if me is null then raise exception 'non connecte'; end if;
  if p_kind not in ('msg', 'invite') then return 'refuse'; end if;
  if p_body is null or length(trim(p_body)) = 0 or length(p_body) > 300 then return 'longueur'; end if;
  if p_kind = 'msg' and public.ec_bad(p_body) then return 'filtre'; end if;
  if p_kind = 'invite' and p_body !~ '^[A-Z0-9]{4}\|[a-z]{3,12}$' then return 'refuse'; end if;
  select count(*) into n from messages where from_id = me and created_at > now() - interval '1 minute';
  if n >= 15 then return 'trop'; end if;
  ok := exists (select 1 from friends where status = 'ok' and ((a = me and b = p_to) or (a = p_to and b = me)))
        or public.ec_is_vip(me)
        or exists (select 1 from players a, players b where a.id = me and b.id = p_to and a.alliance_id is not null and a.alliance_id = b.alliance_id);
  if not ok then return 'pas_ami'; end if;
  insert into messages(from_id, to_id, kind, body) values (me, p_to, p_kind, trim(p_body));
  return 'ok';
end $$;

create or replace function public.inbox(p_with uuid default null) returns table(id bigint, from_id uuid, from_name text, to_id uuid, kind text, body text, created_at timestamptz, seen boolean) language plpgsql security definer set search_path = public as $$
begin
  if p_with is not null then update messages m set seen = true where m.to_id = auth.uid() and m.from_id = p_with and not m.seen; end if;
  return query select m.id, m.from_id, coalesce(p.name, '?'), m.to_id, m.kind, m.body, m.created_at, m.seen
    from messages m left join players p on p.id = m.from_id
    where (m.to_id = auth.uid() or m.from_id = auth.uid()) and (p_with is null or m.from_id = p_with or m.to_id = p_with)
    order by m.id desc limit 60;
end $$;

create or replace function public.report_player(p_target uuid, p_name text, p_reason text, p_context text) returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'non connecte'; end if;
  select count(*) into n from reports where reporter = auth.uid() and created_at > now() - interval '1 hour'; if n >= 20 then return; end if;
  insert into reports(reporter, target, target_name, reason, context) values (auth.uid(), p_target, left(p_name, 40), left(p_reason, 60), left(p_context, 500));
end $$;

create or replace function public.forum_new_topic(p_title text, p_body text) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); nm text; lv int; tid bigint; n int;
begin
  select name, level into nm, lv from players where id = me;
  if nm is null then return 'non connecte'; end if;
  if coalesce(lv, 1) < 3 then return 'niveau'; end if;
  if length(trim(p_title)) < 3 or length(p_title) > 80 or length(trim(p_body)) < 2 or length(p_body) > 1000 then return 'longueur'; end if;
  if public.ec_bad(p_title) or public.ec_bad(p_body) then return 'filtre'; end if;
  select count(*) into n from forum_topics where author = me and created_at > now() - interval '1 hour'; if n >= 3 then return 'trop'; end if;
  insert into forum_topics(title, author, author_name, n_posts) values (trim(p_title), me, nm, 1) returning id into tid;
  insert into forum_posts(topic_id, author, author_name, body) values (tid, me, nm, trim(p_body));
  return 'ok';
end $$;

create or replace function public.forum_post(p_topic bigint, p_body text) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); nm text; lv int; n int;
begin
  select name, level into nm, lv from players where id = me;
  if nm is null then return 'non connecte'; end if;
  if coalesce(lv, 1) < 3 then return 'niveau'; end if;
  if length(trim(p_body)) < 2 or length(p_body) > 1000 then return 'longueur'; end if;
  if public.ec_bad(p_body) then return 'filtre'; end if;
  select count(*) into n from forum_posts where author = me and created_at > now() - interval '1 minute'; if n >= 5 then return 'trop'; end if;
  if not exists (select 1 from forum_topics where id = p_topic) then return 'introuvable'; end if;
  insert into forum_posts(topic_id, author, author_name, body) values (p_topic, me, nm, trim(p_body));
  update forum_topics set last_at = now(), n_posts = n_posts + 1 where id = p_topic;
  return 'ok';
end $$;

-- sujet epingle « message du jeu »
insert into public.forum_topics(title, author_name, pinned, n_posts)
select '📌 Bienvenue sur le forum EasyCards', 'EasyCards', true, 1
where not exists (select 1 from public.forum_topics where pinned);
insert into public.forum_posts(topic_id, author_name, body)
select id, 'EasyCards', 'Bienvenue à tous ! Ici on parle cartes, astuces et idées pour le jeu. Restez courtois : les insultes et menaces sont supprimées automatiquement. Bon jeu ! Le chat 🐱'
from public.forum_topics where pinned and not exists (select 1 from public.forum_posts p where p.topic_id = forum_topics.id);

create or replace function public.alliance_create(p_name text) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); aid bigint;
begin
  if me is null then return 'non connecte'; end if;
  if exists (select 1 from players where id = me and alliance_id is not null) then return 'deja'; end if;
  if length(trim(p_name)) < 3 or length(p_name) > 20 or public.ec_bad(p_name) or trim(p_name) !~ '^[[:alnum:] _.''-]+$' then return 'nom'; end if;
  if exists (select 1 from alliances where lower(name) = lower(trim(p_name))) then return 'pris'; end if;
  insert into alliances(name, ceo) values (trim(p_name), me) returning id into aid;
  update players set alliance_id = aid where id = me;
  return 'ok';
end $$;

create or replace function public.alliance_invite(p_name text) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); aid bigint; t uuid; n int;
begin
  select id into aid from alliances where ceo = me; if aid is null then return 'pas_ceo'; end if;
  select count(*) into n from players where alliance_id = aid; if n >= 10 then return 'plein'; end if;
  select id into t from players where lower(name) = lower(trim(p_name)) limit 1; if t is null then return 'introuvable'; end if;
  if exists (select 1 from players where id = t and alliance_id is not null) then return 'deja'; end if;
  insert into alliance_invites(aid, pid) values (aid, t) on conflict do nothing;
  insert into messages(from_id, to_id, kind, body) values (me, t, 'alliance', aid::text);
  return 'ok';
end $$;

create or replace function public.alliance_join(p_aid bigint) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n int;
begin
  if not exists (select 1 from alliance_invites where aid = p_aid and pid = me) then return 'pas_invite'; end if;
  if exists (select 1 from players where id = me and alliance_id is not null) then return 'deja'; end if;
  select count(*) into n from players where alliance_id = p_aid; if n >= 10 then return 'plein'; end if;
  update players set alliance_id = p_aid where id = me;
  delete from alliance_invites where pid = me;
  return 'ok';
end $$;

create or replace function public.alliance_kick(p_id uuid) returns text language plpgsql security definer set search_path = public as $$
declare aid bigint;
begin
  select id into aid from alliances where ceo = auth.uid(); if aid is null then return 'pas_ceo'; end if;
  if p_id = auth.uid() then return 'toi'; end if;
  update players set alliance_id = null where id = p_id and alliance_id = aid;
  return 'ok';
end $$;

create or replace function public.alliance_leave() returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); aid bigint; nxt uuid;
begin
  select alliance_id into aid from players where id = me; if aid is null then return 'ok'; end if;
  update players set alliance_id = null where id = me;
  if exists (select 1 from alliances where id = aid and ceo = me) then
    select id into nxt from players where alliance_id = aid order by level desc nulls last limit 1;
    if nxt is null then delete from alliances where id = aid; else update alliances set ceo = nxt where id = aid; end if;
  end if;
  return 'ok';
end $$;

create or replace function public.alliance_info() returns json language sql stable security definer set search_path = public as $$
  select case when a.id is null then null else json_build_object('id', a.id, 'name', a.name, 'ceo', a.ceo,
    'members', (select json_agg(json_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'level', p.level, 'online', coalesce(p.last_seen > now() - interval '3 minutes', false)) order by p.level desc) from players p where p.alliance_id = a.id)) end
  from players me left join alliances a on a.id = me.alliance_id where me.id = auth.uid()
$$;

-- annonce : niveau multiple de 5 ou victoire en tournoi (verifie cote serveur)
create or replace function public.alliance_announce(p_kind text, p_val int) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); aid bigint; nm text; lv int;
begin
  select alliance_id, name, level into aid, nm, lv from players where id = me;
  if aid is null then return 'pas_alliance'; end if;
  if p_kind = 'level' then
    if p_val % 5 <> 0 or coalesce(lv, 0) < p_val then return 'refuse'; end if;
  elsif p_kind = 'tour' then
    if not exists (select 1 from tournament_players where tid = p_val and pid = me and final_rank = 1) then return 'refuse'; end if;
  else return 'refuse'; end if;
  insert into alliance_events(aid, pid, name, kind, val) values (aid, me, nm, p_kind, p_val) on conflict do nothing;
  return 'ok';
end $$;

create or replace function public.alliance_events_since(p_since bigint) returns table(id bigint, name text, kind text, val int) language sql stable security definer set search_path = public as $$
  select e.id, e.name, e.kind, e.val from alliance_events e join players me on me.id = auth.uid()
  where e.aid = me.alliance_id and e.pid <> me.id and e.id > p_since and e.created_at > now() - interval '7 days' order by e.id limit 20
$$;

create or replace function public.rate_player(p_target uuid, p_stars int, p_game text) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_target = auth.uid() or p_stars not between 1 and 5 then return; end if;
  insert into player_stars(rater, target, game, stars) values (auth.uid(), p_target, left(p_game, 40), p_stars) on conflict do nothing;
  if found then update players set stars_sum = stars_sum + p_stars, stars_n = stars_n + 1 where id = p_target; end if;
end $$;

create or replace function public.set_photos(p_photos jsonb) returns text language plpgsql security definer set search_path = public as $$
declare x jsonb;
begin
  if jsonb_typeof(p_photos) <> 'array' or jsonb_array_length(p_photos) > 5 then return 'refuse'; end if;
  for x in select * from jsonb_array_elements(p_photos) loop
    if jsonb_typeof(x) <> 'string' or (x #>> '{}') !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or length(x #>> '{}') > 70000 then return 'refuse'; end if;
  end loop;
  update players set photos = p_photos where id = auth.uid();
  return 'ok';
end $$;

-- fiche publique d'un joueur : 1 photo pour tous, les 5 pour les VIP
create or replace function public.player_card(p_id uuid) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'level', p.level, 'rating', p.rating,
    'stars', case when p.stars_n > 0 then round(p.stars_sum::numeric / p.stars_n, 1) else null end, 'stars_n', p.stars_n,
    'vip', coalesce(p.vip_until > now(), false), 'online', coalesce(p.last_seen > now() - interval '3 minutes', false),
    'alliance', (select name from alliances where id = p.alliance_id),
    'photos', case when public.ec_is_vip(auth.uid()) or p.id = auth.uid() then p.photos else coalesce(p.photos -> 0, 'null'::jsonb) end,
    'nphotos', jsonb_array_length(p.photos))
  from players p where p.id = p_id
$$;

create or replace function public.player_by_name(p_name text) returns uuid language sql stable security definer set search_path = public as $$
  select id from players where lower(name) = lower(trim(p_name)) limit 1
$$;

revoke all on function public.ec_is_vip(uuid) from anon;
grant execute on function public.heartbeat(), public.friend_request(text), public.friend_accept(uuid), public.friend_remove(uuid), public.friends_list(),
  public.send_message(uuid, text, text), public.inbox(uuid), public.report_player(uuid, text, text, text), public.forum_new_topic(text, text), public.forum_post(bigint, text),
  public.alliance_create(text), public.alliance_invite(text), public.alliance_join(bigint), public.alliance_kick(uuid), public.alliance_leave(), public.alliance_info(),
  public.alliance_announce(text, int), public.alliance_events_since(bigint), public.rate_player(uuid, int, text), public.set_photos(jsonb), public.player_card(uuid), public.player_by_name(text)
  to authenticated;
-- nettoyage : messages de plus de 60 jours
delete from public.messages where created_at < now() - interval '60 days';
-- lecture publique du forum et des alliances (le projet n'accorde pas les droits automatiquement)
grant select on public.forum_topics, public.forum_posts, public.alliances to anon, authenticated;
