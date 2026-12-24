-- Compras de acceso completo. La aprobación de Yape es manual y solo administrativa.
begin;
create table if not exists public.jv_purchases (
 id uuid primary key,
 secret_hash text not null check(secret_hash ~ '^[a-f0-9]{64}$'),
 request_device text not null check(request_device ~ '^[a-f0-9]{32}$'),
 buyer_name text not null check(length(buyer_name) between 1 and 120),
 phone text not null check(phone ~ '^[0-9]{9,15}$'),
 price_cents integer not null default 3000 check(price_cents=3000),
 status text not null default 'awaiting_payment' check(status in('awaiting_payment','review','approved','rejected')),
 reference text not null default '',
 verified_reference text,
 paid_cents integer,
 approval_method text check(approval_method in('yape','courtesy')),
 review_note text not null default '',
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 activation_code text unique,
 activation_device text check(activation_device ~ '^[a-f0-9]{32}$'),
 activated_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create unique index if not exists jv_purchases_paid_reference on public.jv_purchases(lower(verified_reference)) where status='approved' and approval_method='yape';
create index if not exists jv_purchases_created on public.jv_purchases(created_at desc);
alter table public.jv_purchases enable row level security;
revoke all on public.jv_purchases from public,anon,authenticated;

create or replace function public.jv_purchase_create(p_id uuid,p_secret_hash text,p_device text,p_name text,p_phone text)
returns uuid language plpgsql security definer set search_path='' as $$
begin
 if p_id is null or p_secret_hash is null or p_secret_hash !~ '^[a-f0-9]{64}$' or p_device is null or p_device !~ '^[a-f0-9]{32}$' or p_name is null or length(trim(p_name)) not between 1 and 120 or p_phone is null or p_phone !~ '^[0-9]{9,15}$' then raise exception 'Revisa tu nombre y WhatsApp' using errcode='22023';end if;
 if (select count(*) from public.jv_purchases where request_device=p_device and created_at>now()-interval '1 hour')>=5 then raise exception 'Ya tienes solicitudes recientes. Abre tu compra pendiente.';end if;
 if (select count(*) from public.jv_purchases where created_at>now()-interval '1 hour')>=1000 then raise exception 'Contacta al vendedor por WhatsApp para continuar';end if;
 insert into public.jv_purchases(id,secret_hash,request_device,buyer_name,phone) values(p_id,p_secret_hash,p_device,trim(p_name),p_phone);
 return p_id;
end;$$;

create or replace function public.jv_purchase_status(p_id uuid,p_token text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;
begin
 if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'Acceso de compra no válido' using errcode='42501';end if;
 select * into r from public.jv_purchases where id=p_id and secret_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex');
 if not found then raise exception 'No se pudo abrir esta compra' using errcode='42501';end if;
 return jsonb_build_object('id',r.id,'status',r.status,'name',r.buyer_name,'priceCents',r.price_cents,'reference',r.reference,'code',case when r.status='approved' then r.activation_code else null end,'activated',r.activated_at is not null,'note',case when r.status='rejected' then r.review_note else '' end);
end;$$;

create or replace function public.jv_purchase_submit(p_id uuid,p_token text,p_reference text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 result:=public.jv_purchase_status(p_id,p_token);
 if result->>'status'='approved' then return result;end if;
 if p_reference is null or length(trim(p_reference)) not between 3 and 100 then raise exception 'Escribe la referencia o detalle de tu yapeo';end if;
 update public.jv_purchases set status='review',reference=trim(p_reference),updated_at=now() where id=p_id;
 return public.jv_purchase_status(p_id,p_token);
end;$$;

create or replace function public.jv_purchases_admin()
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(r) - 'secret_hash' - 'request_device' order by r.created_at desc),'[]'::jsonb) into result from (select * from public.jv_purchases order by created_at desc limit 2000) r;
 return result;
end;$$;

create or replace function public.jv_purchase_review(p_id uuid,p_approve boolean,p_amount_cents integer,p_reference text,p_note text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 select * into r from public.jv_purchases where id=p_id for update;
 if not found then raise exception 'Compra no encontrada';end if;
 if r.status='approved' then return to_jsonb(r)-'secret_hash'-'request_device';end if;
 if p_approve is null then raise exception 'Elige aprobar o rechazar';end if;
 if length(coalesce(p_note,''))>500 then raise exception 'La nota es demasiado larga';end if;
 if p_approve then
  if p_amount_cents is null or p_amount_cents<r.price_cents or p_reference is null or length(trim(p_reference)) not between 3 and 100 then raise exception 'Verifica el ingreso de S/ 30 y escribe su referencia';end if;
  update public.jv_purchases set status='approved',paid_cents=p_amount_cents,verified_reference=trim(p_reference),approval_method='yape',activation_code='JV2-'||upper(replace(gen_random_uuid()::text,'-','')),review_note=coalesce(p_note,''),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now() where id=p_id returning * into r;
 else
  if length(trim(coalesce(p_note,'')))<3 then raise exception 'Escribe un motivo para la revisión';end if;
  update public.jv_purchases set status='rejected',review_note=trim(p_note),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now() where id=p_id returning * into r;
 end if;
 return to_jsonb(r)-'secret_hash'-'request_device';
end;$$;

create or replace function public.jv_purchase_courtesy(p_name text,p_phone text,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 if p_name is null or length(trim(p_name)) not between 1 and 120 or p_phone is null or p_phone !~ '^[0-9]{9,15}$' or length(trim(coalesce(p_reason,''))) not between 3 and 500 then raise exception 'Completa nombre, WhatsApp y motivo';end if;
 insert into public.jv_purchases(id,secret_hash,request_device,buyer_name,phone,status,paid_cents,approval_method,review_note,reviewed_by,reviewed_at,activation_code)
 values(gen_random_uuid(),encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex'),replace(gen_random_uuid()::text,'-',''),trim(p_name),p_phone,'approved',0,'courtesy',trim(p_reason),auth.uid(),now(),'JV2-'||upper(replace(gen_random_uuid()::text,'-',''))) returning * into r;
 return to_jsonb(r)-'secret_hash'-'request_device';
end;$$;

create or replace function public.jv_purchase_redeem(p_code text,p_device text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;
begin
 if p_device is null or p_device !~ '^[a-f0-9]{32}$' or p_code is null or upper(trim(p_code)) !~ '^JV2-[A-F0-9]{32}$' then raise exception 'Código no válido' using errcode='42501';end if;
 select * into r from public.jv_purchases where activation_code=upper(trim(p_code)) and status='approved' for update;
 if not found then raise exception 'El código no está habilitado. Revisa que tu pago haya sido aprobado.' using errcode='42501';end if;
 if r.activation_device is not null and r.activation_device<>p_device then raise exception 'Este código ya está activado en otro teléfono' using errcode='42501';end if;
 update public.jv_purchases set activation_device=p_device,activated_at=coalesce(activated_at,now()),updated_at=now() where id=r.id returning * into r;
 return jsonb_build_object('ok',true,'license',r.id,'device',r.activation_device);
end;$$;

revoke all on function public.jv_purchases_admin(),public.jv_purchase_review(uuid,boolean,integer,text,text),public.jv_purchase_courtesy(text,text,text) from public,anon;
grant execute on function public.jv_purchases_admin(),public.jv_purchase_review(uuid,boolean,integer,text,text),public.jv_purchase_courtesy(text,text,text) to authenticated;
revoke all on function public.jv_purchase_create(uuid,text,text,text,text),public.jv_purchase_status(uuid,text),public.jv_purchase_submit(uuid,text,text),public.jv_purchase_redeem(text,text) from public;
grant execute on function public.jv_purchase_create(uuid,text,text,text,text),public.jv_purchase_status(uuid,text),public.jv_purchase_submit(uuid,text,text),public.jv_purchase_redeem(text,text) to anon,authenticated;
commit;
