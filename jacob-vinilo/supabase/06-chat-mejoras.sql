-- Chat sin WhatsApp (identificado por el celular de cada lado), fotos cifradas dentro del chat,
-- comprobante de Yape adjunto y prueba gratuita administrable desde el panel.
-- Aplica después de 05-mejoras.sql.
begin;

-- 1) El chat sigue naciendo de una conversación que tú autorizas (jv_chat_create), pero ahora
--    guarda el celular de cada lado solo para mostrarlo como identidad en el chat. La seguridad
--    para unirse sigue siendo el token secreto de cada enlace, no el número (el número no es
--    secreto y no debe usarse para probar quién eres).
alter table public.jv_chat_rooms add column if not exists sender_phone text not null default '';
alter table public.jv_chat_rooms add column if not exists recipient_phone text not null default '';

drop function if exists public.jv_chat_create(uuid,text,text,text);
create or replace function public.jv_chat_create(p_id uuid,p_title text,p_sender_hash text,p_recipient_hash text,p_sender_phone text default '',p_recipient_phone text default '')
returns uuid language plpgsql security definer set search_path='' as $$
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501'; end if;
 if p_sender_hash !~ '^[a-f0-9]{64}$' or p_recipient_hash !~ '^[a-f0-9]{64}$' or p_sender_hash=p_recipient_hash or length(p_title) not between 1 and 120 then raise exception 'Datos de chat no válidos' using errcode='22023'; end if;
 if coalesce(p_sender_phone,'') !~ '^[0-9]{0,15}$' or coalesce(p_recipient_phone,'') !~ '^[0-9]{0,15}$' then raise exception 'Revisa los números de celular' using errcode='22023'; end if;
 if (select count(*) from public.jv_chat_rooms where created_by=auth.uid() and created_at>now()-interval '1 day')>=100 then raise exception 'Límite diario de salas alcanzado'; end if;
 insert into public.jv_chat_rooms(id,created_by,title,sender_hash,recipient_hash,sender_phone,recipient_phone) values(p_id,auth.uid(),p_title,p_sender_hash,p_recipient_hash,coalesce(p_sender_phone,''),coalesce(p_recipient_phone,''));
 return p_id;
end;$$;
revoke all on function public.jv_chat_create(uuid,text,text,text,text,text) from public,anon;
grant execute on function public.jv_chat_create(uuid,text,text,text,text,text) to authenticated;

-- 2) Fotos dentro del chat: mismas reglas que los mensajes de texto. El servidor solo guarda
--    bytes cifrados en el teléfono; no puede verlas. Cada quien puede borrar únicamente las
--    fotos que él mismo envió.
create table if not exists public.jv_chat_photos (
 seq bigint generated always as identity primary key,
 room_id uuid not null references public.jv_chat_rooms(id),
 photo_id uuid not null,
 sender smallint not null check(sender in(1,2)),
 iv text not null,
 payload text not null check(length(payload) between 24 and 1800000),
 created_at timestamptz not null default now(),
 unique(room_id,photo_id)
);
create index if not exists jv_chat_photos_room_sequence on public.jv_chat_photos(room_id,seq);
alter table public.jv_chat_photos enable row level security;
revoke all on public.jv_chat_photos from public,anon,authenticated;

create or replace function public.jv_chat_photo_send(p_room uuid,p_token text,p_device text,p_photo uuid,p_iv text,p_payload text)
returns table(seq bigint,photo_id uuid,sender smallint,iv text,payload text,created_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare role_number smallint;
begin
 role_number:=public.jv_chat_role(p_room,p_token,p_device);
 if p_iv is null or p_iv !~ '^[A-Za-z0-9+/]{16}$' or p_payload is null or length(p_payload) not between 24 and 1800000 or p_payload !~ '^[A-Za-z0-9+/]+={0,2}$' then raise exception 'Foto no compatible';end if;
 if (select count(*) from public.jv_chat_photos p where p.room_id=p_room and p.sender=role_number and p.created_at>now()-interval '10 minutes')>=20 then raise exception 'Espera un momento antes de enviar más fotos';end if;
 insert into public.jv_chat_photos(room_id,photo_id,sender,iv,payload) values(p_room,p_photo,role_number,p_iv,p_payload) on conflict do nothing;
 return query select p.seq,p.photo_id,p.sender,p.iv,p.payload,p.created_at from public.jv_chat_photos p where p.room_id=p_room and p.photo_id=p_photo;
end;$$;

create or replace function public.jv_chat_photo_read(p_room uuid,p_token text,p_device text,p_after bigint default 0)
returns table(seq bigint,photo_id uuid,sender smallint,iv text,payload text,created_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 perform public.jv_chat_role(p_room,p_token,p_device);
 if p_after is null or p_after<0 then raise exception 'Secuencia no válida';end if;
 return query select p.seq,p.photo_id,p.sender,p.iv,p.payload,p.created_at from public.jv_chat_photos p where p.room_id=p_room and p.seq>p_after order by p.seq limit 40;
end;$$;

create or replace function public.jv_chat_photo_delete(p_room uuid,p_token text,p_device text,p_photo uuid)
returns void language plpgsql security definer set search_path='' as $$
declare role_number smallint;
begin
 role_number:=public.jv_chat_role(p_room,p_token,p_device);
 delete from public.jv_chat_photos where room_id=p_room and photo_id=p_photo and sender=role_number;
end;$$;

revoke all on function public.jv_chat_photo_send(uuid,text,text,uuid,text,text),public.jv_chat_photo_read(uuid,text,text,bigint),public.jv_chat_photo_delete(uuid,text,text,uuid) from public;
grant execute on function public.jv_chat_photo_send(uuid,text,text,uuid,text,text),public.jv_chat_photo_read(uuid,text,text,bigint),public.jv_chat_photo_delete(uuid,text,text,uuid) to anon,authenticated;

-- 3) El comprador adjunta su captura de Yape (queda guardada para que tú la revises). Al aprobar,
--    el código único se genera incorporando la referencia de operación que confirmaste, además de
--    un componente aleatorio (para que siga siendo único e imposible de adivinar).
alter table public.jv_purchases add column if not exists receipt_image text not null default '';

create or replace function public.jv_purchase_submit(p_id uuid,p_token text,p_reference text,p_receipt text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 result:=public.jv_purchase_status(p_id,p_token);
 if result->>'status'='approved' then return result;end if;
 if p_reference is null or length(trim(p_reference)) not between 3 and 100 then raise exception 'Escribe la referencia o detalle de tu yapeo';end if;
 if coalesce(p_receipt,'')<>'' and (length(p_receipt)>500000 or p_receipt !~ '^data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$') then raise exception 'Adjunta tu captura de Yape como una imagen (máx. 350 KB)';end if;
 update public.jv_purchases set status='review',reference=trim(p_reference),receipt_image=coalesce(p_receipt,''),updated_at=now() where id=p_id;
 return public.jv_purchase_status(p_id,p_token);
end;$$;
drop function if exists public.jv_purchase_submit(uuid,text,text);
revoke all on function public.jv_purchase_submit(uuid,text,text,text) from public;
grant execute on function public.jv_purchase_submit(uuid,text,text,text) to anon,authenticated;

create or replace function public.jv_purchase_review(p_id uuid,p_approve boolean,p_amount_cents integer,p_reference text,p_note text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;code_source text;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 select * into r from public.jv_purchases where id=p_id for update;
 if not found then raise exception 'Compra no encontrada';end if;
 if r.status='approved' then return to_jsonb(r)-'secret_hash'-'request_device'-'receipt_image';end if;
 if p_approve is null then raise exception 'Elige aprobar o rechazar';end if;
 if length(coalesce(p_note,''))>500 then raise exception 'La nota es demasiado larga';end if;
 if p_approve then
  if p_amount_cents is null or p_amount_cents<r.price_cents or p_reference is null or length(trim(p_reference)) not between 3 and 100 then raise exception 'Verifica el ingreso de S/ 30 y escribe su referencia';end if;
  code_source:=encode(sha256(convert_to(trim(p_reference)||'/'||p_id::text||'/'||gen_random_uuid()::text,'UTF8')),'hex');
  update public.jv_purchases set status='approved',paid_cents=p_amount_cents,verified_reference=trim(p_reference),approval_method='yape',activation_code='JV2-'||upper(left(code_source,32)),review_note=coalesce(p_note,''),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now() where id=p_id returning * into r;
 else
  if length(trim(coalesce(p_note,'')))<3 then raise exception 'Escribe un motivo para la revisión';end if;
  update public.jv_purchases set status='rejected',review_note=trim(p_note),reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now() where id=p_id returning * into r;
 end if;
 return to_jsonb(r)-'secret_hash'-'request_device'-'receipt_image';
end;$$;

-- 4) Prueba gratuita de la app pública, con duración administrable desde el panel (jv_config_set).
create table if not exists public.jv_app_config(key text primary key,value text not null,updated_at timestamptz not null default now());
alter table public.jv_app_config enable row level security;
revoke all on public.jv_app_config from public,anon,authenticated;
insert into public.jv_app_config(key,value) values('trial_minutes','30') on conflict(key) do nothing;

create or replace function public.jv_config_get(p_key text)
returns text language sql security definer set search_path='' as $$ select value from public.jv_app_config where key=p_key; $$;

create or replace function public.jv_config_set(p_key text,p_value text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 if p_key is null or p_key !~ '^[a-z_]{1,60}$' or p_value is null or length(p_value)>200 then raise exception 'Configuración no válida';end if;
 insert into public.jv_app_config(key,value,updated_at) values(p_key,p_value,now()) on conflict(key) do update set value=excluded.value,updated_at=now();
end;$$;
revoke all on function public.jv_config_get(text) from public;
grant execute on function public.jv_config_get(text) to anon,authenticated;
revoke all on function public.jv_config_set(text,text) from public,anon;
grant execute on function public.jv_config_set(text,text) to authenticated;

commit;
