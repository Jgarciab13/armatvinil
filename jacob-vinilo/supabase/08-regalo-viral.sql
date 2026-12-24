-- Modelo viral: recibir un regalo deja la app completa para siempre (sin límite de tiempo),
-- pero crear un NUEVO regalo para otra persona requiere haber comprado (un pago = un regalo),
-- salvo las personas marcadas como "semilla" por el administrador, que pueden regalar gratis
-- hasta que esa semilla se revoque (lo ya activado en sus teléfonos sigue funcionando igual).
begin;

alter table public.jv_purchases drop constraint if exists jv_purchases_approval_method_check;
alter table public.jv_purchases add constraint jv_purchases_approval_method_check check(approval_method in('yape','courtesy','semilla'));

create table if not exists public.jv_gift_rights(
 device text primary key check(device ~ '^[a-f0-9]{32}$'),
 seed boolean not null default false,
 credits integer not null default 0 check(credits>=0),
 updated_at timestamptz not null default now()
);
alter table public.jv_gift_rights enable row level security;
revoke all on public.jv_gift_rights from public,anon,authenticated;

-- A quien ya compró y activó antes de este cambio, se le reconoce 1 crédito de regalo (no se pierde lo pagado).
insert into public.jv_gift_rights(device,credits)
select activation_device,1 from public.jv_purchases where status='approved' and activation_device is not null
on conflict(device) do nothing;

-- Autoriza (o no) crear un regalo nuevo desde este teléfono. Lo llama la app nativa antes de compartir.
create or replace function public.jv_gift_authorize(p_device text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_gift_rights;
begin
 if p_device is null or p_device !~ '^[a-f0-9]{32}$' then raise exception 'Dispositivo no válido' using errcode='42501';end if;
 select * into r from public.jv_gift_rights where device=p_device for update;
 if not found or (not r.seed and r.credits<=0) then
  return jsonb_build_object('ok',false,'message','Compra Jacob_Vinilo (pago único) para poder regalarlo a otra persona.');
 end if;
 if not r.seed then
  update public.jv_gift_rights set credits=credits-1,updated_at=now() where device=p_device returning * into r;
 end if;
 return jsonb_build_object('ok',true,'seed',r.seed,'credits',r.credits);
end;$$;

-- Al activar un código, además de la licencia, se registra el derecho a regalar: semilla (ilimitado,
-- mientras no se revoque) o un crédito (una compra = un regalo que podrá enviar a alguien más).
create or replace function public.jv_purchase_redeem(p_code text,p_device text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;
begin
 if p_device is null or p_device !~ '^[a-f0-9]{32}$' or p_code is null or upper(trim(p_code)) !~ '^JV2-[A-F0-9]{32}$' then raise exception 'Código no válido' using errcode='42501';end if;
 select * into r from public.jv_purchases where activation_code=upper(trim(p_code)) and status='approved' for update;
 if not found then raise exception 'El código no está habilitado. Revisa que tu pago haya sido aprobado.' using errcode='42501';end if;
 if r.activation_device is not null and r.activation_device<>p_device then raise exception 'Este código ya está activado en otro teléfono' using errcode='42501';end if;
 update public.jv_purchases set activation_device=p_device,activated_at=coalesce(activated_at,now()),updated_at=now() where id=r.id returning * into r;
 if r.approval_method='semilla' then
  insert into public.jv_gift_rights(device,seed) values(p_device,true) on conflict(device) do update set seed=true,updated_at=now();
 else
  insert into public.jv_gift_rights(device,credits) values(p_device,1) on conflict(device) do update set credits=public.jv_gift_rights.credits+1,updated_at=now();
 end if;
 return jsonb_build_object('ok',true,'license',r.id,'device',r.activation_device);
end;$$;

-- Permite marcar la cortesía como "semilla" (podrá regalar gratis hasta que se revoque).
-- Se reemplaza la firma anterior (3 argumentos) por esta (4, con p_seed opcional).
drop function if exists public.jv_purchase_courtesy(text,text,text);
create or replace function public.jv_purchase_courtesy(p_name text,p_phone text,p_reason text,p_seed boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 if p_name is null or length(trim(p_name)) not between 1 and 120 or p_phone is null or p_phone !~ '^[0-9]{9,15}$' or length(trim(coalesce(p_reason,''))) not between 3 and 500 then raise exception 'Completa nombre, WhatsApp y motivo';end if;
 insert into public.jv_purchases(id,secret_hash,request_device,buyer_name,phone,status,paid_cents,approval_method,review_note,reviewed_by,reviewed_at,activation_code)
 values(gen_random_uuid(),encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex'),replace(gen_random_uuid()::text,'-',''),trim(p_name),p_phone,'approved',0,case when p_seed then 'semilla' else 'courtesy' end,trim(p_reason),auth.uid(),now(),'JV2-'||upper(replace(gen_random_uuid()::text,'-',''))) returning * into r;
 return to_jsonb(r)-'secret_hash'-'request_device';
end;$$;

-- Quita el privilegio de semilla: deja de poder regalar gratis desde ahora, sin tocar lo ya activado.
create or replace function public.jv_gift_seed_revoke(p_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 select * into r from public.jv_purchases where id=p_id;
 if not found then raise exception 'Compra no encontrada';end if;
 if r.activation_device is null then raise exception 'Todavía no se activó en ningún teléfono';end if;
 update public.jv_gift_rights set seed=false,updated_at=now() where device=r.activation_device;
 return jsonb_build_object('ok',true);
end;$$;

-- El panel necesita ver si cada compra sigue siendo semilla y cuántos créditos de regalo le quedan.
create or replace function public.jv_purchases_admin()
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 select coalesce(jsonb_agg((to_jsonb(r)-'secret_hash'-'request_device')||jsonb_build_object('gift_seed',coalesce(g.seed,false),'gift_credits',coalesce(g.credits,0)) order by r.created_at desc),'[]'::jsonb) into result
 from (select * from public.jv_purchases order by created_at desc limit 2000) r
 left join public.jv_gift_rights g on g.device=r.activation_device;
 return result;
end;$$;

revoke all on function public.jv_gift_seed_revoke(uuid),public.jv_purchase_courtesy(text,text,text,boolean) from public,anon;
grant execute on function public.jv_gift_seed_revoke(uuid),public.jv_purchase_courtesy(text,text,text,boolean) to authenticated;
revoke all on function public.jv_gift_authorize(text) from public;
grant execute on function public.jv_gift_authorize(text) to anon,authenticated;
commit;
