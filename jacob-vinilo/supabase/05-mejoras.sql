-- Enlaces de dedicatoria, país declarado, uso voluntario y balance administrativo.
begin;
alter table public.jv_purchases add column if not exists country text not null default '';
alter table public.jv_purchases add column if not exists region text not null default '';
create or replace function public.jv_purchase_profile(p_id uuid,p_token text,p_country text,p_region text)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.jv_purchase_status(p_id,p_token);
 if p_country is null or p_country !~ '^[A-Z]{2}$' or p_region is null or length(p_region)>100 then raise exception 'Revisa el país y la región';end if;
 update public.jv_purchases set country=p_country,region=trim(p_region) where id=p_id;
end;$$;

create table if not exists public.jv_dedications (
 slug text primary key, device text not null, payload jsonb not null,created_at timestamptz not null default now()
);
create index if not exists jv_dedications_rate on public.jv_dedications(device,created_at);
alter table public.jv_dedications enable row level security;
revoke all on public.jv_dedications from public,anon,authenticated;
create or replace function public.jv_dedication_create(p_device text,p_payload jsonb)
returns text language plpgsql security definer set search_path='' as $$
declare slug text;
begin
 if p_device is null or p_device !~ '^[a-f0-9]{32}$' or p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>24000 or jsonb_typeof(p_payload->'d')<>'array' or jsonb_array_length(p_payload->'d')<>3 or length(p_payload->'d'->>0)>200 or length(p_payload->'d'->>1)>5000 or (p_payload->'d'->>2) is null or (p_payload->'d'->>2) !~ '^[A-Za-z0-9_-]{11}$' or p_payload ?| array['chat','photos','voice'] then raise exception 'Dedicatoria no compatible';end if;
 if (select count(*) from public.jv_dedications d where d.device=p_device and d.created_at>now()-interval '1 minute')>=30 then raise exception 'Espera un momento para crear otro enlace';end if;
 slug:=rtrim(translate(encode(uuid_send(gen_random_uuid()),'base64'),'+/','-_'),'=');
 insert into public.jv_dedications(slug,device,payload) values(slug,p_device,p_payload);
 return slug;
end;$$;
create or replace function public.jv_dedication_read(p_slug text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if p_slug is null or p_slug !~ '^[A-Za-z0-9_-]{22}$' then raise exception 'Enlace no válido';end if;
 select payload into result from public.jv_dedications where slug=p_slug;
 if not found then raise exception 'Dedicatoria no encontrada';end if;
 return result;
end;$$;

create table if not exists public.jv_usage_sessions (
 purchase_id uuid not null references public.jv_purchases(id),day date not null,session_id uuid not null,
 seconds integer not null check(seconds between 0 and 86400),opens smallint not null check(opens in(0,1)),last_seen timestamptz not null default now(),primary key(purchase_id,day,session_id)
);
alter table public.jv_usage_sessions enable row level security;
revoke all on public.jv_usage_sessions from public,anon,authenticated;
create or replace function public.jv_usage_report(p_license uuid,p_device text,p_session uuid,p_seconds integer,p_opens integer)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_device is null or p_device !~ '^[a-f0-9]{32}$' or p_session is null or p_seconds is null or p_seconds not between 0 and 86400 or p_opens is null or p_opens not in(0,1) then raise exception 'Uso no compatible';end if;
 if not exists(select 1 from public.jv_purchases where id=p_license and status='approved' and activation_device=p_device) then raise exception 'Dispositivo no autorizado' using errcode='42501';end if;
 if not exists(select 1 from public.jv_usage_sessions where purchase_id=p_license and day=current_date and session_id=p_session) and (select count(*) from public.jv_usage_sessions where purchase_id=p_license and day=current_date)>=200 then raise exception 'Demasiadas sesiones';end if;
 insert into public.jv_usage_sessions(purchase_id,day,session_id,seconds,opens) values(p_license,current_date,p_session,p_seconds,p_opens)
 on conflict(purchase_id,day,session_id) do update set seconds=greatest(jv_usage_sessions.seconds,excluded.seconds),opens=greatest(jv_usage_sessions.opens,excluded.opens),last_seen=now();
end;$$;

create table if not exists public.jv_finance_entries (
 id uuid primary key,kind text not null check(kind in('expense','refund')),cents integer not null check(cents between 1 and 100000000),day date not null,note text not null check(length(note) between 3 and 300),created_by uuid not null references auth.users(id),created_at timestamptz not null default now()
);
alter table public.jv_finance_entries enable row level security;
revoke all on public.jv_finance_entries from public,anon,authenticated;
create or replace function public.jv_finance_add(p_id uuid,p_kind text,p_cents integer,p_day date,p_note text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 insert into public.jv_finance_entries(id,kind,cents,day,note,created_by) values(p_id,p_kind,p_cents,p_day,trim(p_note),auth.uid()) on conflict(id) do nothing;
end;$$;
create or replace function public.jv_business_stats()
returns jsonb language plpgsql security definer set search_path='' as $$
declare income bigint;expenses bigint;refunds bigint;countries jsonb;users jsonb;months jsonb;entries jsonb;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 select coalesce(sum(paid_cents),0) into income from public.jv_purchases where status='approved' and approval_method='yape';
 select coalesce(sum(cents) filter(where kind='expense'),0),coalesce(sum(cents) filter(where kind='refund'),0) into expenses,refunds from public.jv_finance_entries;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.buyers desc),'[]') into countries from (select country,region,count(*) buyers from public.jv_purchases where status='approved' group by country,region) q;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.seconds desc),'[]') into users from (select p.id,p.buyer_name,p.country,p.region,sum(u.seconds) seconds,sum(u.opens) opens,max(u.last_seen) last_seen from public.jv_usage_sessions u join public.jv_purchases p on p.id=u.purchase_id where u.day>=current_date-29 group by p.id order by sum(u.seconds) desc limit 20) q;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.period desc),'[]') into months from (select period,sum(revenue) revenue,sum(outgoing) outgoing from (select to_char(reviewed_at,'YYYY-MM') as period,sum(paid_cents) revenue,0::bigint outgoing from public.jv_purchases where status='approved' and approval_method='yape' group by 1 union all select to_char(day,'YYYY-MM'),0::bigint,sum(cents) from public.jv_finance_entries group by 1) a group by period order by period desc limit 12) q;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.day desc),'[]') into entries from (select id,kind,cents,day,note from public.jv_finance_entries order by day desc,created_at desc limit 100) q;
 return jsonb_build_object('income',income,'expenses',expenses,'refunds',refunds,'net',income-expenses-refunds,'countries',countries,'users',users,'months',months,'entries',entries);
end;$$;
revoke all on function public.jv_purchase_profile(uuid,text,text,text),public.jv_dedication_create(text,jsonb),public.jv_dedication_read(text),public.jv_usage_report(uuid,text,uuid,integer,integer) from public;
grant execute on function public.jv_purchase_profile(uuid,text,text,text),public.jv_dedication_create(text,jsonb),public.jv_dedication_read(text),public.jv_usage_report(uuid,text,uuid,integer,integer) to anon,authenticated;
revoke all on function public.jv_finance_add(uuid,text,integer,date,text),public.jv_business_stats() from public,anon;
grant execute on function public.jv_finance_add(uuid,text,integer,date,text),public.jv_business_stats() to authenticated;
commit;
