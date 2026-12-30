-- Skins dinámicas (Vertical / Horizontal / Web) y precio configurable desde el panel de administración.
-- Migración segura y no destructiva: conserva compras, códigos, anuncios, fotos y salas de chat existentes.
begin;

-- 1. Configuración pública del costo de acceso Pro
create table if not exists public.jv_app_config (
  id text primary key default 'default',
  price_cents integer not null default 3000 check (price_cents between 100 and 1000000),
  currency_symbol text not null default 'S/' check (length(trim(currency_symbol)) between 1 and 8),
  updated_at timestamptz not null default now()
);
alter table public.jv_app_config enable row level security;
revoke all on public.jv_app_config from public, anon, authenticated;
insert into public.jv_app_config (id, price_cents, currency_symbol)
values ('default', 3000, 'S/')
on conflict (id) do nothing;

-- Permitir que jv_purchases registre cualquier precio configurado (>= S/ 1.00)
do $drop_check$
declare cname text;
begin
  for cname in
    select conname from pg_constraint
    where conrelid = 'public.jv_purchases'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%price_cents%=%3000%'
  loop
    execute format('alter table public.jv_purchases drop constraint %I', cname);
  end loop;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.jv_purchases'::regclass and conname = 'jv_purchases_price_cents_positive'
  ) then
    alter table public.jv_purchases add constraint jv_purchases_price_cents_positive check (price_cents >= 100);
  end if;
end $drop_check$;

create or replace function public.jv_config_public()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.jv_app_config;
begin
  select * into r from public.jv_app_config where id = 'default';
  if not found then
    return jsonb_build_object('priceCents', 3000, 'currencySymbol', 'S/');
  end if;
  return jsonb_build_object('priceCents', r.price_cents, 'currencySymbol', r.currency_symbol, 'updatedAt', r.updated_at);
end;$$;

create or replace function public.jv_config_set(p_price_cents integer, p_currency_symbol text default 'S/')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.jv_app_config;
declare sym text;
begin
  if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode = '42501'; end if;
  if p_price_cents is null or p_price_cents < 100 or p_price_cents > 1000000 then
    raise exception 'El costo debe estar entre 1.00 y 10000.00';
  end if;
  sym := coalesce(nullif(trim(p_currency_symbol), ''), 'S/');
  if length(sym) > 8 then raise exception 'Símbolo de moneda demasiado largo'; end if;
  insert into public.jv_app_config (id, price_cents, currency_symbol, updated_at)
  values ('default', p_price_cents, sym, now())
  on conflict (id) do update
    set price_cents = excluded.price_cents,
        currency_symbol = excluded.currency_symbol,
        updated_at = now()
  returning * into r;
  return jsonb_build_object('ok', true, 'priceCents', r.price_cents, 'currencySymbol', r.currency_symbol, 'updatedAt', r.updated_at);
end;$$;

-- 2. Catálogo de skins dinámicas publicadas para todos los dispositivos (Android + Web)
create table if not exists public.jv_skins (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,47}$'),
  name text not null check (length(trim(name)) between 1 and 80),
  badge_text text not null default '' check (length(badge_text) <= 80),
  bg_vertical text not null default '' check (bg_vertical = '' or bg_vertical ~ '^https://'),
  bg_horizontal text not null default '' check (bg_horizontal = '' or bg_horizontal ~ '^https://'),
  bg_web text not null default '' check (bg_web = '' or bg_web ~ '^https://'),
  logo_url text not null default '' check (logo_url = '' or logo_url ~ '^https://'),
  preview_url text not null default '' check (preview_url = '' or preview_url ~ '^https://'),
  palette jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  sort_order integer not null default 100,
  updated_at timestamptz not null default now()
);
alter table public.jv_skins enable row level security;
revoke all on public.jv_skins from public, anon, authenticated;

create or replace function public.jv_skins_public()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id,
    'slug', s.slug,
    'name', s.name,
    'badgeText', s.badge_text,
    'bgVertical', s.bg_vertical,
    'bgHorizontal', s.bg_horizontal,
    'bgWeb', s.bg_web,
    'logoUrl', s.logo_url,
    'previewUrl', s.preview_url,
    'palette', s.palette,
    'active', s.active,
    'updatedAt', s.updated_at
  ) order by s.sort_order asc, s.updated_at desc), '[]'::jsonb)
  into result
  from public.jv_skins s
  where s.active = true;
  return result;
end;$$;

create or replace function public.jv_skins_admin()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id,
    'slug', s.slug,
    'name', s.name,
    'badgeText', s.badge_text,
    'bgVertical', s.bg_vertical,
    'bgHorizontal', s.bg_horizontal,
    'bgWeb', s.bg_web,
    'logoUrl', s.logo_url,
    'previewUrl', s.preview_url,
    'palette', s.palette,
    'active', s.active,
    'sortOrder', s.sort_order,
    'updatedAt', s.updated_at
  ) order by s.sort_order asc, s.updated_at desc), '[]'::jsonb)
  into result
  from public.jv_skins s;
  return result;
end;$$;

create or replace function public.jv_skin_save(
  p_slug text,
  p_name text,
  p_badge_text text,
  p_bg_vertical text,
  p_bg_horizontal text,
  p_bg_web text,
  p_logo_url text,
  p_preview_url text,
  p_palette jsonb,
  p_active boolean default true
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.jv_skins;
declare clean_slug text;
begin
  if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode = '42501'; end if;
  clean_slug := lower(regexp_replace(trim(coalesce(p_slug, '')), '[^a-z0-9-]+', '-', 'g'));
  clean_slug := trim(both '-' from clean_slug);
  if clean_slug !~ '^[a-z0-9][a-z0-9-]{1,47}$' then raise exception 'Identificador de skin no válido'; end if;
  if length(trim(coalesce(p_name, ''))) not between 1 and 80 then raise exception 'Escribe un nombre válido para la skin'; end if;
  insert into public.jv_skins (slug, name, badge_text, bg_vertical, bg_horizontal, bg_web, logo_url, preview_url, palette, active, updated_at)
  values (
    clean_slug,
    trim(p_name),
    left(coalesce(trim(p_badge_text), ''), 80),
    coalesce(trim(p_bg_vertical), ''),
    coalesce(trim(p_bg_horizontal), ''),
    coalesce(trim(p_bg_web), ''),
    coalesce(trim(p_logo_url), ''),
    coalesce(trim(p_preview_url), ''),
    coalesce(p_palette, '{}'::jsonb),
    coalesce(p_active, true),
    now()
  )
  on conflict (slug) do update set
    name = excluded.name,
    badge_text = excluded.badge_text,
    bg_vertical = excluded.bg_vertical,
    bg_horizontal = excluded.bg_horizontal,
    bg_web = excluded.bg_web,
    logo_url = excluded.logo_url,
    preview_url = excluded.preview_url,
    palette = excluded.palette,
    active = excluded.active,
    updated_at = now()
  returning * into r;
  return jsonb_build_object(
    'ok', true, 'id', r.id, 'slug', r.slug, 'name', r.name, 'badgeText', r.badge_text,
    'bgVertical', r.bg_vertical, 'bgHorizontal', r.bg_horizontal, 'bgWeb', r.bg_web,
    'logoUrl', r.logo_url, 'previewUrl', r.preview_url, 'palette', r.palette, 'active', r.active
  );
end;$$;

create or replace function public.jv_skin_delete(p_slug text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode = '42501'; end if;
  delete from public.jv_skins where slug = lower(trim(coalesce(p_slug, '')));
  return jsonb_build_object('ok', true);
end;$$;

-- 3. Bucket público para recursos de skins (subida restringida solo a administradores)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('jacob-skins', 'jacob-skins', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

do $skins_storage$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'jacob_skins_admin_insert') then
    create policy jacob_skins_admin_insert on storage.objects for insert to authenticated
    with check (bucket_id = 'jacob-skins' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.jv_admin_is_authorized()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'jacob_skins_admin_read') then
    create policy jacob_skins_admin_read on storage.objects for select to authenticated
    using (bucket_id = 'jacob-skins' and (select public.jv_admin_is_authorized()));
  end if;
end $skins_storage$;

revoke all on function public.jv_config_public(), public.jv_skins_public() from public;
grant execute on function public.jv_config_public(), public.jv_skins_public() to anon, authenticated;

revoke all on function public.jv_config_set(integer, text), public.jv_skins_admin(),
  public.jv_skin_save(text, text, text, text, text, text, text, text, jsonb, boolean),
  public.jv_skin_delete(text) from public, anon;
grant execute on function public.jv_config_set(integer, text), public.jv_skins_admin(),
  public.jv_skin_save(text, text, text, text, text, text, text, text, jsonb, boolean),
  public.jv_skin_delete(text) to authenticated;

commit;
