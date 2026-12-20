# QuickBite Food Delivery App

QuickBite is an Expo / React Native food ordering prototype focused on Attock. It includes Firebase Authentication, a server-priced delivery / pickup checkout flow, item notes, account-scoped favorites, and Attock restaurant listings.

## Implemented

- Email and password authentication, profile name editing, and logout
- Meal search and meal details through TheMealDB
- Restaurant cards with addresses, hours, and links to official business pages
- Account-scoped local favorites with detail navigation
- Account-scoped local cart, saved delivery addresses, checkout, and order history
- Cloud Functions create orders from catalog item IDs and quantities; prices and totals are computed by trusted server code
- Order status lifecycle: placed, accepted, preparing, ready, out for delivery, delivered, cancelled
- Firestore rules allow customers to read only their own orders and prevent client-side order writes

## Setup

1. Install the app dependencies: `npm install`.
2. Confirm the Firebase configuration in `src/services/firebase.js` points to your Firebase project.
3. Install Firebase CLI and sign in: `npm install -g firebase-tools`, then `firebase login`.
4. Select the intended Firebase project with `firebase use <project-id>`.
5. Install backend dependencies: `cd functions && npm install`.
6. Deploy security rules and callable functions: `firebase deploy --only firestore:rules,functions`.
7. Start Expo: `npx expo start`.

## Build and install the Android APK

The `preview` profile creates an APK that can be installed directly on an Android phone. EAS Build needs an Expo account and internet access.

1. Install EAS CLI: `npm install -g eas-cli`.
2. Sign in: `eas login` (or create an account at [expo.dev](https://expo.dev/)).
3. From the app directory, run: `npm run build:apk`.
4. When the cloud build finishes, open the build link from EAS on the Android phone and install the APK.

Keep `expo.android.package` unchanged after the first install so later APKs install as updates. For a release, update `expo.version` in `app.json`; EAS increments the Android version code for each build. The `production` profile creates an Android App Bundle for Google Play.

Cloud Functions deployment may require enabling billing for the Firebase project. Keep Firestore rules deployed before testing checkout; without the deployed functions, the client intentionally cannot create or edit orders.

## Catalog limitations

The app and Cloud Function currently contain a small **demo** menu with fixed PKR prices. The values are not verified prices from a participating restaurant. Replace the backend catalog with a restaurant-approved menu and update the display catalog in `src/data/menu.js` before real orders or payments. The server remains authoritative; client requests contain product IDs and quantities only.

The restaurant list is a small directory, not a delivery integration. Details link to official restaurant pages. Availability, delivery coverage, menu, and same-day opening hours must be confirmed with each restaurant.

## Order security

`firestore.rules` denies direct client writes to `orders`. The `createOrder`, `cancelOrder`, and `updateOrderStatus` callable functions use the authenticated user and server catalog. The status update function requires an `admin: true` Firebase Auth custom claim; assign that claim only to trusted staff using a trusted Admin SDK process.

Before production, also enable Firebase App Check, review rate limits and abuse monitoring, and configure payment processing through a trusted provider. Never put payment secrets in the mobile app.

## Project layout

- `src/screens/` - app screens
- `src/components/` - shared interface components
- `src/services/` - Firebase and API integration
- `src/context/` - local cart state
- `src/data/` - display catalog and curated restaurant records
- `functions/` - trusted order creation, cancellation, and status transitions
- `firestore.rules` - ownership and write-access policy
