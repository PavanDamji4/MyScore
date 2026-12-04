require('dotenv').config();
const admin = require('firebase-admin');

// 1. Initialize Firebase Admin SDK
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const auth = admin.auth();
const db = admin.firestore();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@myscore.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123456';

async function createAdmin() {
  console.log(`🚀 Starting Admin Creation for: ${ADMIN_EMAIL}`);

  try {
    // 1. Check if user exists
    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(ADMIN_EMAIL);
      console.log('✅ User already exists in Authentication');
      // Update password just in case
      await auth.updateUser(userRecord.uid, {
        password: ADMIN_PASSWORD
      });
      console.log('✅ Password updated to match .env');
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        // Create user
        console.log('User not found. Creating new user...');
        userRecord = await auth.createUser({
          email: ADMIN_EMAIL,
          password: ADMIN_PASSWORD,
          emailVerified: true
        });
        console.log(`✅ Created new user with UID: ${userRecord.uid}`);
      } else {
        throw error;
      }
    }

    // 2. Add to Firestore 'admins' collection
    console.log('📝 Updating Firestore admins collection...');
    await db.collection('admins').doc(userRecord.uid).set({
      email: ADMIN_EMAIL,
      role: 'admin',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log('✅ Firestore admin document set.');

    // 3. Add Custom Claims (Optional but good for security)
    await auth.setCustomUserClaims(userRecord.uid, { admin: true });
    console.log('✅ Custom "admin" claim set on Auth User.');

    console.log('\n🎉 Admin Setup Complete! You can now login.');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error creating admin:', error);
    process.exit(1);
  }
}

createAdmin();
