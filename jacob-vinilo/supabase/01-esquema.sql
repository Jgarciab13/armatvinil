-- Ejecutar en el SQL Editor del proyecto de Supabase.
-- El servidor solo almacena la bóveda cifrada. La contraseña no se envía.
begin;
create table if not exists public.jv_admin_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.jv_admin_members enable row level security;
revoke all on public.jv_admin_members from anon, authenticated;
grant select on public.jv_admin_members to authenticated;
drop policy if exists jv_admin_read_self on public.jv_admin_members;
create policy jv_admin_read_self on public.jv_admin_members for select to authenticated using (user_id=(select auth.uid()));

create or replace function public.jv_admin_is_authorized() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.jv_admin_members where user_id=(select auth.uid()));
$$;
revoke all on function public.jv_admin_is_authorized() from public, anon;
grant execute on function public.jv_admin_is_authorized() to authenticated;

create table if not exists public.jv_admin_vaults (
 id text primary key check(id='main'),
 envelope jsonb not null,
 revision bigint not null check(revision>0),
 updated_at timestamptz not null default now()
);
alter table public.jv_admin_vaults enable row level security;
revoke all on public.jv_admin_vaults from anon, authenticated;
grant select on public.jv_admin_vaults to authenticated;
drop policy if exists jv_admin_read_vault on public.jv_admin_vaults;
create policy jv_admin_read_vault on public.jv_admin_vaults for select to authenticated using ((select public.jv_admin_is_authorized()));

create or replace function public.jv_admin_save_vault(p_expected_revision bigint,p_envelope jsonb)
returns table(envelope jsonb,revision bigint,updated_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501'; end if;
 if p_expected_revision is null or p_expected_revision<0 or p_expected_revision>9007199254740990 then raise exception 'Revisión no válida' using errcode='22023'; end if;
 if p_envelope is null or jsonb_typeof(p_envelope)<>'object' or
    p_envelope->>'format' is distinct from 'jacob-admin-vault' or
    p_envelope->>'version' is distinct from '1' or
    p_envelope->>'cipher' is distinct from 'AES-GCM-256' or
    p_envelope->>'kdf' is distinct from 'PBKDF2-SHA256' or
    p_envelope->>'iterations' is distinct from '600000' or
    coalesce(p_envelope->>'salt','') !~ '^[A-Za-z0-9+/]{22}==$' or
    coalesce(p_envelope->>'iv','') !~ '^[A-Za-z0-9+/]{16}$' or
    coalesce(p_envelope->>'data','') !~ '^[A-Za-z0-9+/]{22,}={0,2}$' or
    octet_length(p_envelope::text)>12582912 then
  raise exception 'Bóveda no compatible' using errcode='22023';
 end if;
 if p_expected_revision=0 then
  return query insert into public.jv_admin_vaults as v(id,envelope,revision) values('main',p_envelope,1)
   on conflict(id) do nothing returning v.envelope,v.revision,v.updated_at;
 else
  return query update public.jv_admin_vaults as v set envelope=p_envelope,revision=v.revision+1,updated_at=now()
   where v.id='main' and v.revision=p_expected_revision returning v.envelope,v.revision,v.updated_at;
 end if;
 if not found then raise exception 'Los datos cambiaron en otra sesión' using errcode='40001'; end if;
end;
$$;
revoke all on function public.jv_admin_save_vault(bigint,jsonb) from public, anon;
grant execute on function public.jv_admin_save_vault(bigint,jsonb) to authenticated;
commit;
