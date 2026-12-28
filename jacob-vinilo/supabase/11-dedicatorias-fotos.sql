-- Keeps existing permissions and links. New media is encrypted on the device;
-- the key stays in the link fragment and is never sent to this function.
begin;
create or replace function public.jv_dedication_create(p_device text,p_payload jsonb)
returns text language plpgsql security definer set search_path='' as $$
declare slug text; encrypted boolean;
begin
 if p_device is null or p_device !~ '^[a-f0-9]{32}$' or p_payload is null or jsonb_typeof(p_payload)<>'object' then raise exception 'Dedicatoria no compatible';end if;
 encrypted:=coalesce(p_payload->>'format','')='jacob-dedication-encrypted-v2';
 if encrypted then
  if octet_length(p_payload::text)>1650000 or (p_payload-array['format','iv','body'])<>'{}'::jsonb
   or coalesce(p_payload->>'iv','') !~ '^[A-Za-z0-9_-]{16}$'
   or jsonb_typeof(p_payload->'body') is distinct from 'string' or length(p_payload->>'body') not between 24 and 1600000 or coalesce(p_payload->>'body','') !~ '^[A-Za-z0-9_-]+$' then raise exception 'Dedicatoria demasiado grande o no compatible';end if;
 else
  if octet_length(p_payload::text)>24000 or jsonb_typeof(p_payload->'d') is distinct from 'array' then raise exception 'Dedicatoria no compatible';end if;
  if jsonb_array_length(p_payload->'d')<>3 or length(p_payload->'d'->>0)>200 or length(p_payload->'d'->>1)>5000
   or coalesce(p_payload->'d'->>2,'') !~ '^[A-Za-z0-9_-]{11}$' or p_payload ?| array['chat','photos','voice'] then raise exception 'Dedicatoria no compatible';end if;
 end if;
 if (select count(*) from public.jv_dedications d where d.device=p_device and d.created_at>now()-interval '1 minute')>=30 then raise exception 'Espera un momento para crear otro enlace';end if;
 slug:=rtrim(translate(encode(uuid_send(gen_random_uuid()),'base64'),'+/','-_'),'=');
 insert into public.jv_dedications(slug,device,payload) values(slug,p_device,p_payload);
 return slug;
end;$$;
commit;
