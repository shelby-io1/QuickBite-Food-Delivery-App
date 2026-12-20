-- QuickBite MVP schema for Supabase Auth and the Supabase Postgres database.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id text primary key,
  email text not null default '',
  display_name text not null default '',
  mobile text not null default '',
  address text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id text not null,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null unique,
  owner_name text not null default '',
  owner_email text not null default '',
  restaurant_name text not null,
  cuisine text not null,
  phone text not null,
  address text not null,
  description text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.partner_applications(id),
  owner_id text not null unique,
  restaurant_name text not null,
  cuisine text not null,
  phone text not null,
  address text not null,
  description text not null default '',
  status text not null default 'approved' check (status in ('approved', 'suspended')),
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  image text not null default '' check (char_length(image) <= 1000),
  price_minor integer not null check (price_minor between 1 and 100000000),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  line1 text not null,
  line2 text not null default '',
  city text not null default 'Attock',
  postal_code text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id text not null,
  meal_id text not null,
  name text not null,
  image text not null default '',
  category text not null default '',
  added_at timestamptz not null default now(),
  primary key (user_id, meal_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  restaurant_id uuid references public.restaurants(id),
  fulfillment_type text not null check (fulfillment_type in ('delivery', 'pickup')),
  requested_time text not null default 'ASAP (30–45 min)',
  payment_method text not null check (payment_method in ('cash_on_delivery', 'pay_at_pickup')),
  address_id uuid references public.addresses(id),
  address_snapshot jsonb,
  pickup_address text not null default '',
  subtotal_minor integer not null check (subtotal_minor >= 0),
  delivery_fee_minor integer not null default 0 check (delivery_fee_minor >= 0),
  total_minor integer not null check (total_minor >= 0),
  currency text not null default 'PKR',
  status text not null default 'placed' check (status in ('placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'picked_up', 'delivered', 'cancelled')),
  status_history jsonb not null default '[{"status":"placed"}]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((fulfillment_type = 'delivery' and address_id is not null and payment_method = 'cash_on_delivery')
    or (fulfillment_type = 'pickup' and char_length(trim(pickup_address)) > 0 and payment_method = 'pay_at_pickup'))
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id),
  meal_id text not null,
  name text not null,
  image text not null default '',
  quantity integer not null check (quantity between 1 and 20),
  unit_price_minor integer not null check (unit_price_minor > 0),
  line_total_minor integer not null check (line_total_minor > 0),
  special_instructions text not null default '' check (char_length(special_instructions) <= 240)
);

create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);
create index if not exists orders_restaurant_created_idx on public.orders (restaurant_id, created_at desc);
create index if not exists menu_items_restaurant_available_idx on public.menu_items (restaurant_id, is_available);

create or replace function public.is_quickbite_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = auth.jwt() ->> 'sub' and role = 'admin'); $$;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.partner_applications enable row level security;
alter table public.restaurants enable row level security;
alter table public.menu_items enable row level security;
alter table public.addresses enable row level security;
alter table public.favorites enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists profiles_owner_select on public.profiles;
create policy profiles_owner_select on public.profiles for select using (user_id = auth.jwt() ->> 'sub' or public.is_quickbite_admin());
drop policy if exists profiles_owner_insert on public.profiles;
create policy profiles_owner_insert on public.profiles for insert with check (user_id = auth.jwt() ->> 'sub');
drop policy if exists profiles_owner_update on public.profiles;
create policy profiles_owner_update on public.profiles for update using (user_id = auth.jwt() ->> 'sub') with check (user_id = auth.jwt() ->> 'sub');

drop policy if exists roles_owner_select on public.user_roles;
create policy roles_owner_select on public.user_roles for select using (user_id = auth.jwt() ->> 'sub' or public.is_quickbite_admin());

drop policy if exists application_owner_select on public.partner_applications;
create policy application_owner_select on public.partner_applications for select using (owner_id = auth.jwt() ->> 'sub' or public.is_quickbite_admin());
drop policy if exists application_owner_insert on public.partner_applications;
create policy application_owner_insert on public.partner_applications for insert with check (owner_id = auth.jwt() ->> 'sub' and status = 'pending');
drop policy if exists application_owner_update on public.partner_applications;
create policy application_owner_update on public.partner_applications for update using (public.is_quickbite_admin() or (owner_id = auth.jwt() ->> 'sub' and status = 'pending')) with check (public.is_quickbite_admin() or (owner_id = auth.jwt() ->> 'sub' and status = 'pending'));

drop policy if exists restaurants_read on public.restaurants;
create policy restaurants_read on public.restaurants for select using (public.is_quickbite_admin() or (status = 'approved' and (is_open or owner_id = auth.jwt() ->> 'sub')) or owner_id = auth.jwt() ->> 'sub');
drop policy if exists restaurants_admin_manage on public.restaurants;
create policy restaurants_admin_manage on public.restaurants for all using (public.is_quickbite_admin()) with check (public.is_quickbite_admin());
drop policy if exists restaurants_owner_update on public.restaurants;
create policy restaurants_owner_update on public.restaurants for update using (owner_id = auth.jwt() ->> 'sub' and status = 'approved') with check (owner_id = auth.jwt() ->> 'sub' and status = 'approved');

drop policy if exists menu_read on public.menu_items;
create policy menu_read on public.menu_items for select using (exists (select 1 from public.restaurants r where r.id = restaurant_id and (public.is_quickbite_admin() or (r.status = 'approved' and (r.is_open or r.owner_id = auth.jwt() ->> 'sub')))));
drop policy if exists menu_owner_insert on public.menu_items;
create policy menu_owner_insert on public.menu_items for insert with check (exists (select 1 from public.restaurants r where r.id = restaurant_id and r.owner_id = auth.jwt() ->> 'sub' and r.status = 'approved'));
drop policy if exists menu_owner_update on public.menu_items;
create policy menu_owner_update on public.menu_items for update using (public.is_quickbite_admin() or exists (select 1 from public.restaurants r where r.id = restaurant_id and r.owner_id = auth.jwt() ->> 'sub' and r.status = 'approved')) with check (public.is_quickbite_admin() or exists (select 1 from public.restaurants r where r.id = restaurant_id and r.owner_id = auth.jwt() ->> 'sub' and r.status = 'approved'));
drop policy if exists menu_owner_delete on public.menu_items;
create policy menu_owner_delete on public.menu_items for delete using (public.is_quickbite_admin() or exists (select 1 from public.restaurants r where r.id = restaurant_id and r.owner_id = auth.jwt() ->> 'sub'));

drop policy if exists addresses_owner_all on public.addresses;
create policy addresses_owner_all on public.addresses for all using (user_id = auth.jwt() ->> 'sub') with check (user_id = auth.jwt() ->> 'sub');
drop policy if exists favorites_owner_all on public.favorites;
create policy favorites_owner_all on public.favorites for all using (user_id = auth.jwt() ->> 'sub') with check (user_id = auth.jwt() ->> 'sub');
drop policy if exists orders_read on public.orders;
create policy orders_read on public.orders for select using (user_id = auth.jwt() ->> 'sub' or public.is_quickbite_admin() or exists (select 1 from public.restaurants r where r.id = restaurant_id and r.owner_id = auth.jwt() ->> 'sub'));
drop policy if exists order_items_read on public.order_items;
create policy order_items_read on public.order_items for select using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.jwt() ->> 'sub' or public.is_quickbite_admin() or exists (select 1 from public.restaurants r where r.id = o.restaurant_id and r.owner_id = auth.jwt() ->> 'sub'))));

create or replace function public.create_order(
  p_restaurant_id uuid,
  p_fulfillment_type text,
  p_requested_time text,
  p_payment_method text,
  p_address_id uuid,
  p_pickup_address text,
  p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_user_id text := auth.jwt() ->> 'sub';
  v_restaurant public.restaurants%rowtype;
  v_address public.addresses%rowtype;
  v_item jsonb;
  v_menu public.menu_items%rowtype;
  v_order_id uuid;
  v_quantity integer;
  v_subtotal integer := 0;
  v_count integer := 0;
begin
  if v_user_id is null then raise exception 'Sign in to place an order.' using errcode = '28000'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 20 then
    raise exception 'Choose between 1 and 20 menu items.' using errcode = '22023';
  end if;
  select * into v_restaurant from public.restaurants where id = p_restaurant_id and status = 'approved' and is_open;
  if not found then raise exception 'This restaurant is not accepting orders.' using errcode = 'P0001'; end if;
  if p_fulfillment_type = 'delivery' then
    if p_payment_method <> 'cash_on_delivery' or p_address_id is null then raise exception 'Choose a delivery address and pay on delivery.' using errcode = '22023'; end if;
    select * into v_address from public.addresses where id = p_address_id and user_id = v_user_id;
    if not found then raise exception 'Delivery address was not found.' using errcode = 'P0002'; end if;
  elsif p_fulfillment_type = 'pickup' then
    if p_payment_method <> 'pay_at_pickup' or length(trim(coalesce(p_pickup_address, ''))) = 0 then raise exception 'Enter the pickup address and choose pay at pickup.' using errcode = '22023'; end if;
  else raise exception 'Choose delivery or pickup.' using errcode = '22023';
  end if;

  insert into public.orders (user_id, restaurant_id, fulfillment_type, requested_time, payment_method, address_id, address_snapshot, pickup_address, subtotal_minor, total_minor)
  values (v_user_id, p_restaurant_id, p_fulfillment_type, left(coalesce(p_requested_time, 'ASAP'), 60), p_payment_method, p_address_id,
    case when p_fulfillment_type = 'delivery' then to_jsonb(v_address) else null end,
    left(coalesce(p_pickup_address, ''), 300), 0, 0)
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_quantity := (v_item ->> 'quantity')::integer;
    if v_quantity < 1 or v_quantity > 20 then raise exception 'Each quantity must be from 1 to 20.' using errcode = '22023'; end if;
    v_count := v_count + v_quantity;
    if v_count > 20 then raise exception 'An order can contain at most 20 items.' using errcode = '22023'; end if;
    select * into v_menu from public.menu_items where id = (v_item ->> 'menu_item_id')::uuid and restaurant_id = p_restaurant_id and is_available;
    if not found then raise exception 'A menu item is no longer available.' using errcode = 'P0001'; end if;
    v_subtotal := v_subtotal + v_menu.price_minor * v_quantity;
    insert into public.order_items (order_id, menu_item_id, meal_id, name, image, quantity, unit_price_minor, line_total_minor, special_instructions)
    values (v_order_id, v_menu.id, v_menu.id::text, v_menu.name, v_menu.image, v_quantity, v_menu.price_minor, v_menu.price_minor * v_quantity, left(coalesce(v_item ->> 'special_instructions', ''), 240));
  end loop;
  update public.orders set subtotal_minor = v_subtotal, total_minor = v_subtotal where id = v_order_id;
  return jsonb_build_object('order_id', v_order_id, 'total_minor', v_subtotal, 'currency', 'PKR');
end;
$$;

create or replace function public.update_partner_order_status(p_order_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public, auth
as $$
declare
  v_order public.orders%rowtype;
  v_owner text := auth.jwt() ->> 'sub';
  v_allowed boolean := false;
begin
  select o.* into v_order from public.orders o join public.restaurants r on r.id = o.restaurant_id
  where o.id = p_order_id and r.owner_id = v_owner and r.status = 'approved';
  if not found then raise exception 'Order was not found.' using errcode = 'P0002'; end if;
  v_allowed := (v_order.status = 'placed' and p_status = 'accepted')
    or (v_order.status = 'accepted' and p_status = 'preparing')
    or (v_order.status = 'preparing' and p_status = 'ready')
    or (v_order.status = 'ready' and p_status = case when v_order.fulfillment_type = 'pickup' then 'picked_up' else 'out_for_delivery' end)
    or (v_order.status = 'out_for_delivery' and p_status = 'delivered');
  if not v_allowed then raise exception 'That order status change is not allowed.' using errcode = '22023'; end if;
  update public.orders set status = p_status, status_history = status_history || jsonb_build_array(jsonb_build_object('status', p_status, 'at', now())), updated_at = now() where id = p_order_id;
end;
$$;

create or replace function public.cancel_order(p_order_id uuid)
returns void language plpgsql security definer set search_path = public, auth
as $$
declare
  v_order public.orders%rowtype;
  v_user_id text := auth.jwt() ->> 'sub';
begin
  select * into v_order from public.orders where id = p_order_id and user_id = v_user_id for update;
  if not found then raise exception 'Order was not found.' using errcode = 'P0002'; end if;
  if v_order.status not in ('placed', 'accepted') then raise exception 'This order can no longer be cancelled.' using errcode = '22023'; end if;
  update public.orders set status = 'cancelled', status_history = status_history || jsonb_build_array(jsonb_build_object('status', 'cancelled', 'at', now())), updated_at = now() where id = p_order_id;
end;
$$;

revoke all on function public.create_order(uuid, text, text, text, uuid, text, jsonb) from public;
grant execute on function public.create_order(uuid, text, text, text, uuid, text, jsonb) to authenticated;
revoke all on function public.update_partner_order_status(uuid, text) from public;
grant execute on function public.update_partner_order_status(uuid, text) to authenticated;
revoke all on function public.cancel_order(uuid) from public;
grant execute on function public.cancel_order(uuid) to authenticated;

grant select, insert, update, delete on public.profiles, public.partner_applications, public.restaurants, public.menu_items, public.addresses, public.favorites to authenticated;
grant select on public.user_roles, public.orders, public.order_items to authenticated;

-- Menu image storage policies and bucket.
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

drop function if exists public.admin_list_users(integer);
create or replace function public.admin_list_users(p_offset integer default 0)
returns table (
  user_id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  email_confirmed_at timestamptz,
  app_role text,
  is_suspended boolean,
  has_more boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
begin
  if not public.is_quickbite_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  return query
  with ranked_users as (
    select u.id, coalesce(u.email, '')::text as email,
           coalesce(u.raw_user_meta_data ->> 'full_name', '') as full_name,
           u.created_at, u.last_sign_in_at, u.email_confirmed_at,
           case
             when exists (select 1 from public.user_roles ur where ur.user_id = u.id::text and ur.role = 'admin') then 'admin'
             when exists (select 1 from public.partner_applications pa where pa.owner_id = u.id::text and pa.status in ('pending', 'approved')) then 'partner'
             else 'customer'
           end as app_role,
           coalesce(u.banned_until > now(), false) as is_suspended,
           row_number() over (order by u.created_at desc, u.id desc) as row_num,
           count(*) over () as total_count
    from auth.users u
  )
  select u.id, u.email, u.full_name, u.created_at, u.last_sign_in_at,
         u.email_confirmed_at, u.app_role, u.is_suspended, u.total_count > v_offset + 50
  from ranked_users u
  where u.row_num > v_offset and u.row_num <= v_offset + 50
  order by u.row_num;
end;
$$;

revoke all on function public.admin_list_users(integer) from public;
grant execute on function public.admin_list_users(integer) to authenticated;

create or replace function public.admin_set_user_suspended(p_user_id uuid, p_suspended boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_quickbite_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_user_id::text = auth.jwt() ->> 'sub' then
    raise exception 'You cannot suspend your own admin account.' using errcode = '22023';
  end if;
  if exists (select 1 from public.user_roles where user_id = p_user_id::text and role = 'admin')
     and (select count(*) from public.user_roles where role = 'admin') <= 1 then
    raise exception 'The last admin account cannot be suspended.' using errcode = '22023';
  end if;
  update auth.users
  set banned_until = case when p_suspended then now() + interval '100 years' else null end,
      updated_at = now()
  where id = p_user_id;
  if not found then raise exception 'User not found.' using errcode = 'P0002'; end if;
end;
$$;
revoke all on function public.admin_set_user_suspended(uuid, boolean) from public;
grant execute on function public.admin_set_user_suspended(uuid, boolean) to authenticated;

create or replace function public.admin_delete_restaurant(p_restaurant_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id text;
  v_application_id uuid;
begin
  if not public.is_quickbite_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  select owner_id, application_id into v_owner_id, v_application_id
  from public.restaurants where id = p_restaurant_id;
  if not found then raise exception 'Restaurant not found.' using errcode = 'P0002'; end if;

  update public.partner_applications
  set status = 'rejected', reviewed_at = now(), reviewed_by = auth.jwt() ->> 'sub', updated_at = now()
  where id = v_application_id;
  update public.order_items oi set menu_item_id = null
  from public.menu_items mi
  where mi.restaurant_id = p_restaurant_id and oi.menu_item_id = mi.id;
  update public.orders set restaurant_id = null where restaurant_id = p_restaurant_id;
  delete from storage.objects
  where bucket_id = 'menu-images'
    and name like v_owner_id || '/' || p_restaurant_id::text || '/%';
  delete from public.restaurants where id = p_restaurant_id;
end;
$$;
revoke all on function public.admin_delete_restaurant(uuid) from public;
grant execute on function public.admin_delete_restaurant(uuid) to authenticated;

create or replace function public.admin_delete_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_restaurant_id uuid;
begin
  if not public.is_quickbite_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_user_id::text = auth.jwt() ->> 'sub' then
    raise exception 'You cannot delete your own admin account.' using errcode = '22023';
  end if;
  if exists (select 1 from public.user_roles where user_id = p_user_id::text and role = 'admin')
     and (select count(*) from public.user_roles where role = 'admin') <= 1 then
    raise exception 'The last admin account cannot be deleted.' using errcode = '22023';
  end if;

  for v_restaurant_id in select id from public.restaurants where owner_id = p_user_id::text loop
    perform public.admin_delete_restaurant(v_restaurant_id);
  end loop;
  delete from public.partner_applications where owner_id = p_user_id::text;
  delete from public.orders where user_id = p_user_id::text;
  delete from public.addresses where user_id = p_user_id::text;
  delete from public.favorites where user_id = p_user_id::text;
  delete from public.profiles where user_id = p_user_id::text;
  delete from public.user_roles where user_id = p_user_id::text;
  delete from auth.users where id = p_user_id;
  if not found then raise exception 'User not found.' using errcode = 'P0002'; end if;
end;
$$;
revoke all on function public.admin_delete_user(uuid) from public;
grant execute on function public.admin_delete_user(uuid) to authenticated;
