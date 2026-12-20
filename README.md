# QuickBite

QuickBite is a food discovery and ordering app for Attock, Pakistan. It is built with Expo and React Native and uses Supabase for authentication, PostgreSQL data, and menu photo storage. The Android application version is **2.1**.

## Download QuickBite 2.1

Download the **QuickBite 2.1 Android APK** from the [direct APK link](https://github.com/shelby-io1/QuickBite-Food-Delivery-App/releases/download/v2.1/QuickBite-v2.1.apk), or open the [v2.1 GitHub release](https://github.com/shelby-io1/QuickBite-Food-Delivery-App/releases/tag/v2.1) for release details. Android build number is incremented by EAS for this build.

## App modes and features

QuickBite uses the signed-in user's account and approved partner application to present the appropriate navigation and screens. Admins have a dedicated workspace; partners enter the partner experience after their application is approved. There is no in-app mode switcher.

### Customer

- Home screen for discovering published food and restaurants.
- Search restaurants, cuisines, and menu items.
- View restaurant menus and add items to the cart.
- Save and remove favourites with the heart control on a food item.
- Check out with cash on delivery for delivery orders or pay at pickup for pickup orders.
- Automatically use the selected restaurant address for pickup, with the option to edit it.
- Manage profile details and saved delivery addresses.
- Review orders and favourites from the account area.
- Access help, terms and policies, invite-a-friend, and account options.

### Restaurant partner

- Apply to list a restaurant. Admin review is required before the partner can manage a published restaurant.
- Add and manage menu items, including selecting menu photos from the device.
- Set menu item availability and pause or resume accepting orders.
- View and update restaurant order workflow from the partner navigation.

### QuickBite admin

- Review and approve or reject partner applications.
- View, suspend, restore, and delete restaurants.
- Review orders with customer and partner names; open an order for customer contact, fulfillment, items, and total details.
- Browse users 50 at a time, with admin, partner, and customer role badges.
- Suspend, restore, or delete user accounts. Destructive actions require confirmation, and the database blocks deleting or suspending the current or last administrator.
- Manage the admin account and sign out.

## Technology

- Expo SDK 54, React Native 0.81, and React Navigation.
- Supabase Auth for sign-up, sign-in, and email verification.
- Supabase PostgreSQL for profiles, partner applications, restaurants, menus, addresses, favourites, and orders.
- Supabase Storage for partner menu photos.
- PostgreSQL row-level security and admin-only database functions for protected operations.

The app expects a Gmail address during sign-up and Supabase email confirmation to be enabled. The email provider must be configured in Supabase for production delivery.

## Local development

### Requirements

- Node.js and npm.
- An Expo-compatible Android device or emulator for native development.
- A Supabase project for sign-in and database-backed features.

### Install and configure

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create `.env.local` in the project root:

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
   ```

   Use only the public anon or publishable key in the mobile app. Never put a Supabase service role or secret key in the app or commit it to Git.

3. In Supabase, enable email confirmations under **Authentication → Providers → Email**. Set the site URL and allowed redirect URLs under **Authentication → URL Configuration**. Configure SMTP and the verification email template under **Authentication → Emails** before production use.

4. In the Supabase SQL Editor, run `supabase/schema.sql` for a new project. On an existing project, run `supabase/menu_image_storage.sql` and the latest `supabase/admin_users.sql` to add or update the menu photo bucket, admin user listing, role data, and account/restaurant administration functions.

5. Grant admin access to a trusted Supabase Auth user ID in the SQL Editor:

   ```sql
   insert into public.user_roles (user_id, role)
   values ('YOUR_SUPABASE_AUTH_USER_ID', 'admin')
   on conflict do nothing;
   ```

6. Start Expo:

   ```sh
   npx expo start
   ```

The SQL files are stored in this repository; they are not automatically applied to the hosted Supabase project. The mobile app uses the public Supabase key and database policies; admin operations are checked in database functions.

## Web preview

Run the Expo web preview locally:

```sh
npx expo start --web
```

Export a static web build to `dist/`:

```sh
npx expo export --platform web
```

`index.html` is the separate QuickBite landing page. Its Android download buttons link directly to the v2.1 APK asset on GitHub.

## Build an Android APK

The EAS preview profile is configured to create an installable APK:

```sh
npx eas-cli build --platform android --profile preview
```

The production profile creates an Android App Bundle for store distribution:

```sh
npx eas-cli build --platform android --profile production
```

EAS uses the project ID in `app.json` and remote Android build-number management configured in `eas.json`.

## Current service limits

- Online ordering uses Supabase and the supported cash-on-delivery or pay-at-pickup flows.
- Card payments, delivery dispatch integrations, and partner payouts are not connected.
- The Supabase schema must be applied to the target project before database-backed screens and admin tools can use it.
- Existing accounts from a previous auth provider are not migrated automatically. Users need Supabase accounts, and existing role records must be associated with the corresponding Supabase Auth user IDs.
