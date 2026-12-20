# QuickBite

QuickBite is an Expo food ordering app with customer, restaurant partner, and administrator modes. Supabase provides authentication and stores profiles, addresses, favourites, partner applications, restaurants, menus, and orders. PostgreSQL functions create orders and move them through the partner workflow; row-level security protects customer and partner data.

## Supabase setup

1. Run `npm install`.
2. In Supabase, open **Authentication → Providers → Email** and enable email confirmations. Sign-up requires a Gmail address. Configure the project site URL and allowed redirect URLs under **Authentication → URL Configuration**. Configure SMTP and the confirmation email template under **Authentication → Emails** before production use.
3. Add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` to `.env.local`. Use the project's public anon/publishable key. Never put a service role key in the app. `.env.local` is git-ignored.
4. Open the Supabase SQL Editor and run `supabase/schema.sql`.
5. On an existing project, also run `supabase/menu_image_storage.sql` to enable partner menu photo uploads.
6. On an existing project, run the latest `supabase/admin_users.sql` to enable the paginated users list, role badges, and admin account/restaurant suspension and deletion actions. This migration creates admin-only database functions; the app does not use a service role key.
7. Grant administrator access to a trusted **Supabase Auth user ID** in SQL Editor:

   ```sql
   insert into public.user_roles (user_id, role)
   values ('YOUR_SUPABASE_AUTH_USER_ID', 'admin')
   on conflict do nothing;
   ```

8. Restart Expo after changing `.env.local`: `npx expo start`.

The SQL schema is stored in this repository; it is not automatically applied to the hosted database. Partner applications can be approved in Admin mode. Checkout supports cash on delivery or pay at pickup; card payments, delivery integrations, and partner payouts are not connected.

## Existing accounts

Authentication now uses Supabase Auth. Accounts from the previous authentication setup and their data IDs are not automatically copied. Users need to create and verify a Supabase account. Existing admin and partner records must be associated with the new Supabase Auth user IDs before those users can access their prior roles or data.

## Web preview

Run `npx expo start --web` to serve the app locally. `npx expo export --platform web` creates a static web build in `dist/`.
