-- EasyCards : lot du 21/12/2026 (demandes d'Antoine)
-- 1. Donne du jour jouable 24 h (de 19h a 19h le lendemain, heure de Paris)
-- 2. Parrainage : 3 filleuls = 1 mois de VIP offert au parrain, 5 filleuls = 3 mois de plus
-- 3. « Offrir EasyCards » : codes cadeaux VIP (crees seulement par la fonction verify-purchase apres un achat verifie)

-- 1. Donne du jour : la donne du jour J court de J 19:00 a J+1 19:00 ; 30 minutes de grace pour une partie commencee avant 19h
create or replace function public.daily_submit(p_day date, p_game text, p_score int) returns json language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); t timestamp := now() at time zone 'Europe/Paris'; cur date; nm text;
begin
  if me is null then raise exception 'non connecte'; end if;
  cur := (t - interval '19 hours')::date;
  if not (p_day = cur or (p_day = cur - 1 and t::time >= time '19:00' and t::time < time '19:30')) then return json_build_object('err', 'ferme'); end if;
  if p_score < -3000 or p_score > 3000 or coalesce(p_game, '') !~ '^[a-z]{3,12}$' then return json_build_object('err', 'refuse'); end if;
  select name into nm from players where id = me;
  insert into daily_scores(day, pid, name, game, score) values (p_day, me, coalesce(nm, 'Joueur'), p_game, p_score) on conflict do nothing;
  return public.daily_top(p_day);
end $$;

-- 2. Parrainage : paliers VIP du parrain
create or replace function public.referral_claim(p_name text) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r uuid; g int; n int;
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
  select count(*) into n from referrals where referrer = r;
  if n = 3 then
    update players set vip_until = greatest(coalesce(vip_until, now()), now()) + interval '1 month' where id = r;
  elsif n = 5 then
    update players set vip_until = greatest(coalesce(vip_until, now()), now()) + interval '3 months' where id = r;
  end if;
  return 'ok';
end $$;

-- 3. Codes cadeaux VIP
create table if not exists public.vip_gifts (
  code text primary key,
  tx text unique not null,
  product text not null,
  months int not null check (months between 1 and 12),
  buyer uuid,
  created_at timestamptz not null default now(),
  redeemed_by uuid,
  redeemed_at timestamptz
);
alter table public.vip_gifts enable row level security; -- aucune policy : acces seulement par les fonctions ci-dessous

-- appelee par verify-purchase (cle service_role) apres verification de l'achat ; idempotente par transaction
create or replace function public.gift_create_srv(p_tx text, p_product text, p_buyer uuid) returns text language plpgsql security definer set search_path = public as $$
declare c text; m int;
begin
  m := case p_product when 'easycards_cadeau_vip_1m' then 1 when 'easycards_cadeau_vip_12m' then 12 else 0 end;
  if m = 0 or coalesce(p_tx, '') = '' then return null; end if;
  select code into c from vip_gifts where tx = p_tx;
  if c is not null then return c; end if;
  loop
    c := 'EC-' || upper(substr(md5(random()::text || clock_timestamp()::text || p_tx), 1, 6));
    exit when not exists (select 1 from vip_gifts where code = c);
  end loop;
  insert into vip_gifts (code, tx, product, months, buyer) values (c, p_tx, p_product, m, p_buyer);
  return c;
end $$;
revoke all on function public.gift_create_srv(text, text, uuid) from public, anon, authenticated;
grant execute on function public.gift_create_srv(text, text, uuid) to service_role;

-- utiliser un code cadeau : le VIP est ajoute au compte du joueur connecte
create or replace function public.gift_redeem(p_code text) returns json language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g vip_gifts%rowtype; nm text;
begin
  if me is null then return json_build_object('r', 'connexion'); end if;
  select * into g from vip_gifts where code = upper(trim(p_code)) for update;
  if not found then return json_build_object('r', 'inconnu'); end if;
  if g.redeemed_by is not null then return json_build_object('r', case when g.redeemed_by = me then 'deja_toi' else 'deja' end); end if;
  update vip_gifts set redeemed_by = me, redeemed_at = now() where code = g.code;
  update players set vip_until = greatest(coalesce(vip_until, now()), now()) + make_interval(months => g.months) where id = me;
  select name into nm from players where id = g.buyer;
  return json_build_object('r', 'ok', 'months', g.months, 'from', nm);
end $$;

-- mes cadeaux achetes (pour retrouver un code pas encore envoye)
create or replace function public.gift_mine() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('code', g.code, 'months', g.months, 'used', g.redeemed_by is not null, 'at', g.created_at) order by g.created_at desc), '[]'::json)
  from vip_gifts g where g.buyer = auth.uid()
$$;

grant execute on function public.gift_redeem(text), public.gift_mine() to authenticated;
grant execute on function public.daily_submit(date, text, int) to authenticated;
grant execute on function public.referral_claim(text) to anon, authenticated;
