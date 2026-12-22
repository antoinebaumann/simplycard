-- EasyCards 22/12/2026 : meilleur et pire score par jeu, avec le pseudo du joueur.
-- A executer UNE fois dans Supabase > SQL Editor. Idempotent.
-- Meilleur score : tous les joueurs. Pire score : visible seulement entre amis (et soi-meme).
create table if not exists public.game_records (
  pid uuid not null references public.players(id) on delete cascade, -- suppression du profil = records effaces
  game text not null, lo int not null, hi int not null, updated_at timestamptz not null default now(),
  primary key (pid, game)
);
create index if not exists game_records_game on public.game_records (game);
alter table public.game_records enable row level security;
-- aucune policy : acces uniquement par les fonctions ci-dessous

create or replace function public.record_submit(p_game text, p_score int) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or p_score is null or p_score not between -5000 and 20000 then return; end if;
  if coalesce(p_game, '') !~ '^(belote:(501|1000)|contree|manille|(whist|barbu):[34]|tarot:[345]|president|cinqrois|huit|solitaire)$' then return; end if;
  if not exists (select 1 from players where id = me) then return; end if;
  -- anti-triche simple : temps de solitaire et penalites ne peuvent pas etre negatifs
  if p_game in ('huit', 'cinqrois') and p_score < 0 or p_game = 'solitaire' and p_score < 40 then return; end if;
  insert into game_records (pid, game, lo, hi) values (me, p_game, p_score, p_score)
  on conflict (pid, game) do update set lo = least(game_records.lo, excluded.lo), hi = greatest(game_records.hi, excluded.hi), updated_at = now();
end $$;

-- { "barbu:3": { "b": {"n": pseudo, "s": score}, "w": {...} }, ... } ; rami, 8 americain et solitaire : le plus petit est le meilleur
create or replace function public.record_all() returns json language sql stable security definer set search_path = public as $$
  with r as (
    select g.pid, p.name, g.game,
      case when g.game in ('cinqrois', 'huit', 'solitaire') then g.lo else g.hi end as best,
      case when g.game in ('cinqrois', 'huit', 'solitaire') then g.hi else g.lo end as worst,
      case when g.game in ('cinqrois', 'huit', 'solitaire') then -1 else 1 end as sg, g.updated_at
    from game_records g join players p on p.id = g.pid
  ), b as (select distinct on (game) game, json_build_object('n', name, 's', best) j from r order by game, best * sg desc, updated_at),
  w as (select distinct on (game) game, json_build_object('n', name, 's', worst) j from r
    where pid = auth.uid() or exists (select 1 from friends f where f.status = 'ok' and ((f.a = auth.uid() and f.b = r.pid) or (f.b = auth.uid() and f.a = r.pid)))
    order by game, worst * sg asc, updated_at)
  select coalesce(json_object_agg(b.game, json_build_object('b', b.j, 'w', w.j)), '{}'::json) from b left join w using (game)
$$;

revoke all on function public.record_submit(text, int), public.record_all() from public, anon;
grant execute on function public.record_submit(text, int), public.record_all() to authenticated;
