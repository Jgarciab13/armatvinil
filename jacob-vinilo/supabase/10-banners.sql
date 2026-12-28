-- Public advertising images; only an already authorized administrator may upload.
-- No user, purchase, code, photo or existing advertisement is deleted or changed.
begin;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('jacob-ad-banners','jacob-ad-banners',true,2097152,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

do $migration$
begin
 if not exists(select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='jacob_ad_banner_insert') then
  create policy jacob_ad_banner_insert on storage.objects for insert to authenticated
  with check (bucket_id='jacob-ad-banners' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.jv_admin_is_authorized()));
 end if;
 if not exists(select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='jacob_ad_banner_admin_read') then
  create policy jacob_ad_banner_admin_read on storage.objects for select to authenticated
  using (bucket_id='jacob-ad-banners' and (select public.jv_admin_is_authorized()));
 end if;
end $migration$;
commit;
