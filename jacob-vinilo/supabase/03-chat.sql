-- Chat por pareja. Las tablas no se exponen: los mensajes se cifran en los dispositivos.
begin;
create table if not exists public.jv_chat_rooms (
 id uuid primary key,
 created_by uuid not null references auth.users(id),
 title text not null check(length(title) between 1 and 120),
 sender_hash text not null check(sender_hash ~ '^[a-f0-9]{64}$'),
 recipient_hash text not null check(recipient_hash ~ '^[a-f0-9]{64}$'),
 sender_device text,
 recipient_device text,
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.jv_chat_messages (
 seq bigint generated always as identity primary key,
 room_id uuid not null references public.jv_chat_rooms(id),
 message_id uuid not null,
 sender smallint not null check(sender in(1,2)),
 iv text not null,
 payload text not null,
 created_at timestamptz not null default now(),
 unique(room_id,message_id)
);
create index if not exists jv_chat_room_sequence on public.jv_chat_messages(room_id,seq);
alter table public.jv_chat_rooms enable row level security;
alter table public.jv_chat_messages enable row level security;
revoke all on public.jv_chat_rooms,public.jv_chat_messages from public,anon,authenticated;

create or replace function public.jv_chat_create(p_id uuid,p_title text,p_sender_hash text,p_recipient_hash text)
returns uuid language plpgsql security definer set search_path='' as $$
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501'; end if;
 if p_sender_hash !~ '^[a-f0-9]{64}$' or p_recipient_hash !~ '^[a-f0-9]{64}$' or p_sender_hash=p_recipient_hash or length(p_title) not between 1 and 120 then raise exception 'Datos de chat no válidos' using errcode='22023'; end if;
 if (select count(*) from public.jv_chat_rooms where created_by=auth.uid() and created_at>now()-interval '1 day')>=100 then raise exception 'Límite diario de salas alcanzado'; end if;
 insert into public.jv_chat_rooms(id,created_by,title,sender_hash,recipient_hash) values(p_id,auth.uid(),p_title,p_sender_hash,p_recipient_hash);
 return p_id;
end;$$;

create or replace function public.jv_chat_role(p_room uuid,p_token text,p_device text)
returns smallint language plpgsql security definer set search_path='' as $$
declare r public.jv_chat_rooms; h text; role_number smallint; bound_device text;
begin
 if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43}$' or p_device is null or p_device !~ '^[a-f0-9]{32}$' then raise exception 'Invitación de chat no válida' using errcode='42501'; end if;
 select * into r from public.jv_chat_rooms where id=p_room and active for update;
 if not found then raise exception 'Chat no disponible' using errcode='42501'; end if;
 h:=encode(sha256(convert_to(p_token,'UTF8')),'hex');
 if h=r.sender_hash then role_number:=1;bound_device:=r.sender_device;
 elsif h=r.recipient_hash then role_number:=2;bound_device:=r.recipient_device;
 else raise exception 'Invitación de chat no válida' using errcode='42501';end if;
 if bound_device is not null and bound_device<>p_device then raise exception 'Este acceso de chat ya está vinculado a otro dispositivo' using errcode='42501';end if;
 if bound_device is null then
  if role_number=1 then update public.jv_chat_rooms set sender_device=p_device where id=p_room;
  else update public.jv_chat_rooms set recipient_device=p_device where id=p_room;end if;
 end if;
 return role_number;
end;$$;

create or replace function public.jv_chat_join(p_room uuid,p_token text,p_device text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare role_number smallint;result jsonb;
begin
 role_number:=public.jv_chat_role(p_room,p_token,p_device);
 select jsonb_build_object('role',role_number,'title',title,'paired',sender_device is not null and recipient_device is not null) into result from public.jv_chat_rooms where id=p_room;
 return result;
end;$$;

create or replace function public.jv_chat_read(p_room uuid,p_token text,p_device text,p_after bigint default 0)
returns table(seq bigint,message_id uuid,sender smallint,iv text,payload text,created_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 perform public.jv_chat_role(p_room,p_token,p_device);
 if p_after is null or p_after<0 then raise exception 'Secuencia no válida';end if;
 return query select m.seq,m.message_id,m.sender,m.iv,m.payload,m.created_at from public.jv_chat_messages m where m.room_id=p_room and m.seq>p_after order by m.seq limit 100;
end;$$;

create or replace function public.jv_chat_send(p_room uuid,p_token text,p_device text,p_message uuid,p_iv text,p_payload text)
returns table(seq bigint,message_id uuid,sender smallint,iv text,payload text,created_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare role_number smallint;
begin
 role_number:=public.jv_chat_role(p_room,p_token,p_device);
 if p_iv is null or p_iv !~ '^[A-Za-z0-9+/]{16}$' or p_payload is null or length(p_payload) not between 24 and 12000 or p_payload !~ '^[A-Za-z0-9+/]+={0,2}$' then raise exception 'Mensaje no compatible';end if;
 if (select count(*) from public.jv_chat_messages m where m.room_id=p_room and m.sender=role_number and m.created_at>now()-interval '1 minute')>=30 then raise exception 'Espera un momento antes de enviar otro mensaje';end if;
 insert into public.jv_chat_messages(room_id,message_id,sender,iv,payload) values(p_room,p_message,role_number,p_iv,p_payload) on conflict do nothing;
 return query select m.seq,m.message_id,m.sender,m.iv,m.payload,m.created_at from public.jv_chat_messages m where m.room_id=p_room and m.message_id=p_message;
end;$$;

create or replace function public.jv_chat_status(p_room uuid,p_active boolean default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 if not exists(select 1 from public.jv_chat_rooms where id=p_room and created_by=auth.uid()) then raise exception 'Sala no disponible' using errcode='42501';end if;
 if p_active is not null then update public.jv_chat_rooms set active=p_active where id=p_room;end if;
 select jsonb_build_object('active',active,'senderLinked',sender_device is not null,'recipientLinked',recipient_device is not null) into result from public.jv_chat_rooms where id=p_room;
 return result;
end;$$;

revoke all on function public.jv_chat_role(uuid,text,text) from public,anon,authenticated;
revoke all on function public.jv_chat_create(uuid,text,text,text),public.jv_chat_status(uuid,boolean) from public,anon;
grant execute on function public.jv_chat_create(uuid,text,text,text),public.jv_chat_status(uuid,boolean) to authenticated;
revoke all on function public.jv_chat_join(uuid,text,text),public.jv_chat_read(uuid,text,text,bigint),public.jv_chat_send(uuid,text,text,uuid,text,text) from public;
grant execute on function public.jv_chat_join(uuid,text,text),public.jv_chat_read(uuid,text,text,bigint),public.jv_chat_send(uuid,text,text,uuid,text,text) to anon,authenticated;
commit;
