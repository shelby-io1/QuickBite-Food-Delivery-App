const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const uid = process.argv[2];
if (!uid || uid.startsWith('-')) {
  console.error('Usage: node scripts/grant-admin.js <Firebase Auth user UID>');
  process.exit(1);
}

initializeApp({ credential: applicationDefault() });

async function grantAdmin() {
  const auth = getAuth();
  const user = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...(user.customClaims || {}), admin: true });
  console.log(`QuickBite admin access granted to ${user.uid} (${user.email || 'no email'})`);
  console.log('Ask this user to sign out and sign in again to refresh their ID token.');
}

grantAdmin().catch((error) => {
  console.error(`Could not grant admin access: ${error.message}`);
  process.exitCode = 1;
});
