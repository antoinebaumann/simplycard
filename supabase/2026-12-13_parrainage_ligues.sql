-- EasyCards 13/12/2026 soir : parrainage. Le parrain et le filleul gagnent chacun 5 parties en ligne (contre des humains).
-- A executer UNE fois dans Supabase > SQL Editor. Idempotent (peut etre relance sans casse).
-- Code de parrainage = pseudo du parrain (unique). Un compte ne peut etre parraine qu'une fois, seulement s'il est nouveau
-- (20 parties maximum jouees), jamais par lui-meme ni par son propre filleul. 50 filleuls recompenses au maximum par parrain.

create table if not exists public.referrals (
  referee uuid primary key,
  referrer uuid not null,
  created_at timestamptz not null default now(),
  referrer_claimed boolean not null default false
);
create index if not exists referrals_referrer on public.referrals (referrer, referrer_claimed);
alter table public.referrals enable row level security;
-- aucune policy : acces uniquement par les fonctions ci-dessous

create or replace function public.referral_claim(p_name text) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r uuid; g int;
begin
  if me is null then return 'non connecte'; end if;
  if exists (select 1 from referrals where referee = me) then return 'deja'; end if;
  select id into r from players where lower(name) = lower(trim(p_name)) limit 1;
  if r is null then return 'inconnu'; end if;
  if r = me then return 'soi'; end if;
  if exists (select 1 from referrals where referee = r and referrer = me) then return 'boucle'; end if;
  select coalesce(games, 0) into g from players where id = me;
  if g > 20 then return 'ancien'; end if;
  if (select count(*) from referrals where referrer = r) >= 50 then return 'plein'; end if;
  insert into referrals (referee, referrer) values (me, r);
  return 'ok';
end $$;

-- recompenses en attente du parrain : renvoie le nombre de nouveaux filleuls et les marque comme recompenses
create or replace function public.referral_rewards() returns int language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n int;
begin
  if me is null then return 0; end if;
  with x as (update referrals set referrer_claimed = true where referrer = me and not referrer_claimed returning 1)
  select count(*) into n from x;
  return n;
end $$;

create or replace function public.referral_stats() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('filleuls', (select count(*) from referrals where referrer = auth.uid()),
                           'parrain', (select p.name from referrals f join players p on p.id = f.referrer where f.referee = auth.uid()))
$$;

grant execute on function public.referral_claim(text) to anon, authenticated;
grant execute on function public.referral_rewards() to anon, authenticated;
grant execute on function public.referral_stats() to anon, authenticated;

-- Ligues par jeu (Newbie, Bronze, Argent, Or, Diamant = 10 points chacune, puis classement mondial a partir de 50 points)
create table if not exists public.league_points (
  pid uuid not null, game text not null, pts int not null default 0, updated_at timestamptz not null default now(),
  primary key (pid, game)
);
create index if not exists league_points_game on public.league_points (game, pts desc);
alter table public.league_points enable row level security;

create or replace function public.league_set(p_game text, p_pts int) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); old int;
begin
  if me is null or p_game !~ '^(belote|contree|whist|barbu|tarot|president|cinqrois|huit|echecs)$' then return; end if;
  select pts into old from league_points where pid = me and game = p_game;
  -- au plus +8 points par envoi (2 parties) pour limiter la triche
  insert into league_points (pid, game, pts) values (me, p_game, least(greatest(p_pts, 0), coalesce(old, 0) + 8))
  on conflict (pid, game) do update set pts = excluded.pts, updated_at = now();
end $$;

-- classement mondial d'un jeu : mon rang parmi les joueurs du classement mondial (50 points et plus) et les 20 premiers
create or replace function public.league_world(p_game text) returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'rank', (select case when lp.pts >= 50 then 1 + (select count(*) from league_points x where x.game = p_game and x.pts > lp.pts) end from league_points lp where lp.pid = auth.uid() and lp.game = p_game),
    'total', (select count(*) from league_points where game = p_game and pts >= 50),
    'top', coalesce((select json_agg(t) from (select p.name, l.pts - 50 as pts from league_points l join players p on p.id = l.pid where l.game = p_game and l.pts >= 50 order by l.pts desc limit 20) t), '[]'::json))
$$;

grant execute on function public.league_set(text, int) to anon, authenticated;
grant execute on function public.league_world(text) to anon, authenticated;
