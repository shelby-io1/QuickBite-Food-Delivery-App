-- Admin-only, 50-user pages from Supabase Auth.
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
