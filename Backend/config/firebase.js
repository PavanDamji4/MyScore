const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

let serviceAccount;
const encodedCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
const credentialPath = path.resolve(
  __dirname,
  '..',
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH || 'serviceAccountKey.json'
);

try {
  if (encodedCredentials && !encodedCredentials.includes('your_base64_encoded')) {
    serviceAccount = JSON.parse(Buffer.from(encodedCredentials, 'base64').toString('utf8'));
  } else if (fs.existsSync(credentialPath)) {
    serviceAccount = JSON.parse(fs.readFileSync(credentialPath, 'utf8'));
  } else {
    throw new Error(
      'Firebase credentials are missing. Set FIREBASE_SERVICE_ACCOUNT_BASE64 or provide Backend/serviceAccountKey.json.'
    );
  }
} catch (err) {
  console.error('❌ Firebase service account could not be loaded:', err.message);
  process.exit(1);
}

if (serviceAccount.type !== 'service_account' || !serviceAccount.client_email || !serviceAccount.private_key) {
  console.error('❌ Firebase service account is missing required fields (type, client_email, private_key).');
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const auth = admin.auth();

module.exports = { admin, db, auth };





