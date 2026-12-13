-- EasyCards 13/12/2026 : statistiques quotidiennes pour le rapport du soir (inscriptions, joueurs actifs, parties, revenus)
-- A executer UNE fois dans Supabase > SQL Editor. Idempotent. Ne modifie AUCUNE fonction existante :
-- de simples declencheurs (triggers) sur la table players comptent l'activite, le reste est en lecture.

create extension if not exists pgcrypto with schema extensions;

-- Jour de Paris
create or replace function public.ec_day() returns date language sql stable as $$ select (now() at time zone 'Europe/Paris')::date $$;

create table if not exists public.ec_daily (day date primary key, signups int not null default 0, games int not null default 0);
create table if not exists public.ec_active (day date not null, pid uuid not null, primary key (day, pid));
create table if not exists public.ec_prices (product_id text primary key, price_eur numeric(8,2) not null);
create table if not exists public.ec_purchases (ref text primary key, pid uuid, platform text not null, product_id text not null, created_at timestamptz not null default now());
create table if not exists public.ec_report_key (id int primary key default 1 check (id = 1), key_hash text not null);

-- Tables internes : aucune lecture/ecriture possible depuis l'appli (RLS sans politique)
alter table public.ec_daily enable row level security;
alter table public.ec_active enable row level security;
alter table public.ec_prices enable row level security;
alter table public.ec_purchases enable row level security;
alter table public.ec_report_key enable row level security;

-- Prix TTC catalogue (a ajuster si les prix changent dans les stores)
insert into public.ec_prices values ('easycards_vip_monthly', 0.99), ('easycards_tokens_small', 1.99), ('easycards_tokens_medium', 4.99), ('easycards_tokens_large', 9.99)
  on conflict (product_id) do nothing;
-- Empreinte de la cle du rapport (la cle elle-meme n'est pas dans le depot)
insert into public.ec_report_key (id, key_hash) values (1, '126645d9e3718235abcdd22e46f8435589032debea7522b8ef0d669d4d04dcda') on conflict (id) do update set key_hash = excluded.key_hash;

-- Comptage automatique (ne bloque jamais l'appli : toute erreur est ignoree)
create or replace function public.ec_track() returns trigger language plpgsql security definer set search_path = public as $$
declare d date := ec_day(); g int;
begin
  begin
    if tg_op = 'INSERT' then
      insert into ec_daily (day, signups) values (d, 1) on conflict (day) do update set signups = ec_daily.signups + 1;
      g := coalesce(new.games, 0);
    else
      g := greatest(coalesce(new.games, 0) - coalesce(old.games, 0), 0);
    end if;
    if g > 0 then insert into ec_daily (day, games) values (d, g) on conflict (day) do update set games = ec_daily.games + g; end if;
    insert into ec_active (day, pid) values (d, new.id) on conflict do nothing;
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists ec_track_ins on public.players;
drop trigger if exists ec_track_upd on public.players;
create trigger ec_track_ins after insert on public.players for each row execute function public.ec_track();
create trigger ec_track_upd after update on public.players for each row execute function public.ec_track();

-- Rapport : chiffres des 8 derniers jours, protege par la cle du rapport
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
        (select count(*) from ec_purchases p where (p.created_at at time zone 'Europe/Paris')::date = s.day) as purchases,
        coalesce((select sum(pr.price_eur) from ec_purchases p join ec_prices pr using (product_id) where (p.created_at at time zone 'Europe/Paris')::date = s.day), 0) as revenue_ttc
      from generate_series(ec_day() - 7, ec_day(), interval '1 day') s(day)) x),
    'revenue_month_ttc', coalesce((select sum(pr.price_eur) from ec_purchases p join ec_prices pr using (product_id) where date_trunc('month', p.created_at at time zone 'Europe/Paris') = date_trunc('month', now() at time zone 'Europe/Paris')), 0)
  );
end $$;
revoke all on function public.ec_report(text) from public;
grant execute on function public.ec_report(text) to anon, authenticated;
-- Le journal des achats est alimente par la fonction verify-purchase (role service_role)
grant select, insert on public.ec_purchases to service_role;
