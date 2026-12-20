# QuickBite

QuickBite is an Expo app with customer, restaurant partner, and administrator modes. Firebase Authentication handles sign-in and email verification. Supabase stores profiles, addresses, favourites, partner applications, restaurants, menus, and orders. Order creation and status changes run through PostgreSQL functions protected by row-level security.

## Local setup

1. Run `npm install`.
2. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` (the file is git-ignored). Use the Supabase project's public anon/publishable key only; never put a service role key in the app.
3. Configure the Supabase project's third-party authentication to trust the Firebase project used by `src/services/firebase.js`. The app sends the signed-in Firebase ID token to Supabase.
4. In the Supabase SQL Editor, run `supabase/schema.sql`.
5. In Supabase SQL Editor, grant the initial QuickBite admin role to a trusted Firebase Auth UID:

   ```sql
   insert into public.user_roles (user_id, role)
   values ('YOUR_FIREBASE_AUTH_UID', 'admin')
   on conflict do nothing;
   ```

6. Restart Expo after changing `.env.local`: `npx expo start`.

The SQL schema is local in this repository and is not automatically applied to the hosted Supabase project. Partner applications can then be approved from Admin mode. Online payment providers, delivery integrations, and payouts are not configured; checkout currently supports cash on delivery or pay at pickup.

## Web preview

Run `npx expo start --web` to serve the app locally. `npx expo export --platform web` creates a static web build in `dist/`.