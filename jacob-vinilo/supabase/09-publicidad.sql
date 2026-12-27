-- Publicidad de la versión libre: la versión Pro (comprada, de cortesía o semilla) nunca ve anuncios.
-- Un solo registro con el anuncio activo; el panel de administración lo cambia cuando quiera.
begin;

create table if not exists public.jv_ads(
 id text primary key default 'default',
 image_url text not null default '',
 link_url text not null default '',
 caption text not null default '',
 active boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.jv_ads enable row level security;
revoke all on public.jv_ads from public,anon,authenticated;
insert into public.jv_ads(id) values('default') on conflict(id) do nothing;

-- La app (libre o Pro) consulta este anuncio sin necesitar sesión. Nunca expone nada administrativo.
create or replace function public.jv_ad_current()
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_ads;
begin
 select * into r from public.jv_ads where id='default';
 if not found or not r.active or r.image_url='' then return jsonb_build_object('active',false);end if;
 return jsonb_build_object('active',true,'imageUrl',r.image_url,'linkUrl',r.link_url,'caption',r.caption);
end;$$;

-- Solo el administrador cambia el anuncio desde el panel.
create or replace function public.jv_ad_set(p_image_url text,p_link_url text,p_caption text,p_active boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_ads;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 if length(coalesce(p_image_url,''))>2000 or length(coalesce(p_link_url,''))>2000 or length(coalesce(p_caption,''))>300 then raise exception 'Revisa el largo de los campos';end if;
 if p_link_url is not null and p_link_url<>'' and p_link_url !~ '^https://' then raise exception 'El enlace debe empezar con https://';end if;
 if p_image_url is not null and p_image_url<>'' and p_image_url !~ '^https://' then raise exception 'La imagen debe ser una URL https://';end if;
 update public.jv_ads set image_url=coalesce(trim(p_image_url),''),link_url=coalesce(trim(p_link_url),''),caption=coalesce(trim(p_caption),''),active=coalesce(p_active,false),updated_at=now() where id='default' returning * into r;
 return jsonb_build_object('ok',true,'active',r.active,'imageUrl',r.image_url,'linkUrl',r.link_url,'caption',r.caption);
end;$$;

-- El panel también necesita leer el estado actual aunque esté inactivo, para editarlo.
create or replace function public.jv_ad_admin()
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_ads;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 select * into r from public.jv_ads where id='default';
 if not found then return jsonb_build_object('active',false,'imageUrl','','linkUrl','','caption','');end if;
 return jsonb_build_object('active',r.active,'imageUrl',r.image_url,'linkUrl',r.link_url,'caption',r.caption);
end;$$;

revoke all on function public.jv_ad_current() from public;
grant execute on function public.jv_ad_current() to anon,authenticated;
revoke all on function public.jv_ad_set(text,text,text,boolean),public.jv_ad_admin() from public,anon;
grant execute on function public.jv_ad_set(text,text,text,boolean),public.jv_ad_admin() to authenticated;
commit;
