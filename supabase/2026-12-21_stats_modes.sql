-- EasyCards 21/12/2026 : parties par mode (contre l'IA / en ligne) et par jeu, pour le rapport du soir.
-- Idempotent. Compteur anonyme : jour, jeu, mode, nombre. Aucune donnee personnelle stockee.
create table if not exists public.ec_games (day date not null, game text not null, mode text not null, n int not null default 0, primary key (day, game, mode));
create table if not exists public.ec_games_last (pid uuid primary key, at timestamptz not null);
alter table public.ec_games enable row level security;
alter table public.ec_games_last enable row level security;

create or replace function public.ec_count_game(p_game text, p_mode text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g text := lower(coalesce(p_game, '?'));
begin
  if me is null or p_mode not in ('ia', 'online') then return; end if;
  if g !~ '^[a-z0-9_?-]{1,20}$' then g := 'autre'; end if;
  -- anti-abus : au plus une partie comptee toutes les 15 s par joueur
  if exists (select 1 from ec_games_last where pid = me and at > now() - interval '15 seconds') then return; end if;
  insert into ec_games_last (pid, at) values (me, now()) on conflict (pid) do update set at = excluded.at;
  insert into ec_games (day, game, mode, n) values (ec_day(), g, p_mode, 1)
    on conflict (day, game, mode) do update set n = ec_games.n + 1;
end $$;
revoke all on function public.ec_count_game(text, text) from public;
grant execute on function public.ec_count_game(text, text) to authenticated;

create or replace function public.ec_report(p_key text) returns json language plpgsql security definer set search_path = public, extensions as $$
begin
  if encode(extensions.digest(coalesce(p_key, ''), 'sha256'), 'hex') <> (select key_hash from ec_report_key where id = 1) then raise exception 'cle'; end if;
  return json_build_object(
    'today', ec_day(),
    'total_players', (select count(*) from players),
    'vip_actifs', (select count(*) from players where vip_until > now()),
    'days', (select coalesce(json_agg(x order by x.day desc), '[]'::json) from (
      select s.day::date as day,
        coalesce((select signups from ec_daily where day = s.day), 0) as signups,
        (select count(*) from ec_active a where a.day = s.day) as active,
        coalesce((select games from ec_daily where day = s.day), 0) as games,
        coalesce((select sum(n) from ec_games where day = s.day and mode = 'ia'), 0) as games_ia,
        coalesce((select sum(n) from ec_games where day = s.day and mode = 'online'), 0) as games_online,
        (select count(*) from ec_purchases p where (p.created_at at time zone 'Europe/Paris')::date = s.day) as purchases,
        coalesce((select sum(pr.price_eur) from ec_purchases p join ec_prices pr using (product_id) where (p.created_at at time zone 'Europe/Paris')::date = s.day), 0) as revenue_ttc
      from generate_series(ec_day() - 7, ec_day(), interval '1 day') s(day)) x),
    'games_today', (select coalesce(json_agg(json_build_object('game', game, 'mode', mode, 'n', n) order by n desc), '[]'::json) from ec_games where day = ec_day()),
    'revenue_month_ttc', coalesce((select sum(pr.price_eur) from ec_purchases p join ec_prices pr using (product_id) where date_trunc('month', p.created_at at time zone 'Europe/Paris') = date_trunc('month', now() at time zone 'Europe/Paris')), 0)
  );
end $$;
revoke all on function public.ec_report(text) from public;
grant execute on function public.ec_report(text) to anon, authenticated;
