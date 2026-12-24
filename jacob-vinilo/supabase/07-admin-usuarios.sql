-- Gestión de usuarios/compras desde el panel: borrar un registro o emitirle un código nuevo.
begin;

create or replace function public.jv_purchase_regenerate_code(p_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 select * into r from public.jv_purchases where id=p_id for update;
 if not found then raise exception 'Compra no encontrada';end if;
 if r.status<>'approved' then raise exception 'Solo se puede emitir un código nuevo a una compra aprobada';end if;
 update public.jv_purchases set activation_code='JV2-'||upper(replace(gen_random_uuid()::text,'-','')),activation_device=null,activated_at=null,updated_at=now() where id=p_id returning * into r;
 return to_jsonb(r)-'secret_hash'-'request_device';
end;$$;

create or replace function public.jv_purchase_delete(p_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.jv_purchases;
begin
 if not public.jv_admin_is_authorized() then raise exception 'Administrador no autorizado' using errcode='42501';end if;
 delete from public.jv_purchases where id=p_id returning * into r;
 if not found then raise exception 'Compra no encontrada';end if;
 return jsonb_build_object('ok',true,'id',r.id);
end;$$;

revoke all on function public.jv_purchase_regenerate_code(uuid),public.jv_purchase_delete(uuid) from public,anon;
grant execute on function public.jv_purchase_regenerate_code(uuid),public.jv_purchase_delete(uuid) to authenticated;
commit;
