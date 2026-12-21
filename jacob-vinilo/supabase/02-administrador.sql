-- 1. Crea tu usuario en Supabase → Authentication → Users.
-- 2. Copia su UUID (no el de un cliente de tu negocio).
-- 3. Reemplaza el UUID de abajo y ejecuta este archivo en el SQL Editor.
-- Nunca ejecutes esta operación desde el navegador con service_role.
insert into public.jv_admin_members(user_id)
values ('00000000-0000-0000-0000-000000000000'::uuid)
on conflict(user_id) do nothing;

-- Para retirar un administrador, hazlo desde el SQL Editor:
-- delete from public.jv_admin_members where user_id='UUID_DEL_ADMINISTRADOR';
