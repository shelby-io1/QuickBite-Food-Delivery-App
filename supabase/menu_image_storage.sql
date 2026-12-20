-- Public menu photos with uploads limited to each approved partner's own restaurant.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists menu_images_public_read on storage.objects;
create policy menu_images_public_read on storage.objects
for select to public
using (bucket_id = 'menu-images');

drop policy if exists menu_images_partner_upload on storage.objects;
create policy menu_images_partner_upload on storage.objects
for insert to authenticated
with check (
  bucket_id = 'menu-images'
  and (storage.foldername(name))[1] = auth.jwt() ->> 'sub'
  and exists (
    select 1 from public.restaurants r
    where r.id::text = (storage.foldername(name))[2]
      and r.owner_id = auth.jwt() ->> 'sub'
      and r.status = 'approved'
  )
);

drop policy if exists menu_images_partner_update on storage.objects;
create policy menu_images_partner_update on storage.objects
for update to authenticated
using (
  bucket_id = 'menu-images'
  and (storage.foldername(name))[1] = auth.jwt() ->> 'sub'
)
with check (
  bucket_id = 'menu-images'
  and (storage.foldername(name))[1] = auth.jwt() ->> 'sub'
);

drop policy if exists menu_images_partner_delete on storage.objects;
create policy menu_images_partner_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'menu-images'
  and (storage.foldername(name))[1] = auth.jwt() ->> 'sub'
);
