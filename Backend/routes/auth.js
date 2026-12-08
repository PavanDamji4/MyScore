const express = require('express');
const router = express.Router();
const { admin, db, auth } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');
const https = require('https');

// Helper: verify password via Firebase Auth REST API
function verifyPassword(email, password, apiKey) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      email,
      password,
      returnSecureToken: true
    });

    const options = {
      hostname: 'identitytoolkit.googleapis.com',
      path: `/v1/accounts:signInWithPassword?key=${apiKey}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    };

    const req = https.request(options, (response) => {
      let data = '';
      response.on('data', chunk => data += chunk);
      response.on('end', () => {
        const parsed = JSON.parse(data);
        if (parsed.error) return reject(parsed.error);
        resolve(parsed);
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// Signup Route
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const normalizedName = typeof name === 'string' ? name.trim() : '';

    // Validation
    if (!normalizedName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required'
      });
    }

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters' });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email: email,
      password: password,
      displayName: normalizedName
    });

    // Store user data in Firestore
    console.log(`📝 Attempting to store user ${userRecord.uid} in Firestore...`);
    try {
      await db.collection('users').doc(userRecord.uid).set({
        name: normalizedName,
        displayName: normalizedName,
        email: email,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        lastLogin: null
      });
      console.log(`✅ User ${userRecord.uid} stored in Firestore successfully.`);
    } catch (firestoreError) {
      console.error(`❌ Firestore Sync Error for ${userRecord.uid}:`, firestoreError);
      try {
        await auth.deleteUser(userRecord.uid);
      } catch (cleanupError) {
        console.error(`❌ Could not roll back Firebase Auth user ${userRecord.uid}:`, cleanupError);
        return res.status(500).json({
          success: false,
          message: 'The Firebase Authentication account was created, but its Firestore profile could not be saved. Contact support before retrying.'
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Firebase could not save the account profile. Please try again.'
      });
    }

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      userId: userRecord.uid
    });

  } catch (error) {
    console.error('Signup error:', error);

    if (error.code === 'auth/email-already-exists') {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating user',
      error: error.message
    });
  }
});

// Login Route - verifies password via Firebase REST API
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Verify password using Firebase Auth REST API
    const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY;
    if (!FIREBASE_API_KEY) {
      console.error('❌ FIREBASE_API_KEY not set in environment variables');
      return res.status(500).json({
        success: false,
        message: 'Server configuration error'
      });
    }

    let firebaseUser;
    try {
      firebaseUser = await verifyPassword(email, password, FIREBASE_API_KEY);
    } catch (authError) {
      const code = authError.message || '';
      if (code.includes('EMAIL_NOT_FOUND') || code.includes('INVALID_EMAIL')) {
        return res.status(400).json({ success: false, message: 'No account found with this email' });
      }
      if (code.includes('INVALID_PASSWORD') || code.includes('INVALID_LOGIN_CREDENTIALS')) {
        return res.status(400).json({ success: false, message: 'Incorrect password' });
      }
      if (code.includes('USER_DISABLED')) {
        return res.status(403).json({ success: false, message: 'Account has been disabled' });
      }
      return res.status(400).json({ success: false, message: 'Invalid email or password' });
    }

    // Get full user record
    const userRecord = await auth.getUserByEmail(email);
    const profile = await db.collection('users').doc(userRecord.uid).get();
    const name = profile.data()?.name || userRecord.displayName || '';

    // Create custom token for Firebase client SDK
    const customToken = await auth.createCustomToken(userRecord.uid);

    // Update last login in Firestore
    try {
      await db.collection('users').doc(userRecord.uid).update({
        lastLogin: admin.firestore.FieldValue.serverTimestamp()
      });
    } catch (e) {
      console.warn('Could not update lastLogin:', e.message);
    }

    res.json({
      success: true,
      message: 'Login successful',
      token: customToken,
      userId: userRecord.uid,
      email: userRecord.email,
      name
    });

  } catch (error) {
    console.error('Login error:', error);

    if (error.code === 'auth/user-not-found') {
      return res.status(400).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error logging in',
      error: error.message
    });
  }
});

// Establish a server-side profile for users authenticated with Firebase providers.
router.post('/google-session', verifyToken, async (req, res) => {
  try {
    const userRef = db.collection('users').doc(req.user.uid);
    const snapshot = await userRef.get();
    const existing = snapshot.exists ? snapshot.data() || {} : {};
    const googleName = String(req.user.name || req.body.name || '').trim().slice(0, 80);
    const resolvedName = existing.name || googleName;
    const profile = {
      email: req.user.email || existing.email || '',
      lastLogin: admin.firestore.FieldValue.serverTimestamp()
    };

    if (!existing.name && resolvedName) {
      profile.name = resolvedName;
      profile.displayName = resolvedName;
    }
    if (!snapshot.exists) {
      profile.createdAt = admin.firestore.FieldValue.serverTimestamp();
    }

    await userRef.set(profile, { merge: true });
    res.json({ success: true, userId: req.user.uid, email: profile.email, name: resolvedName });
  } catch (error) {
    console.error('Google profile sync error:', error);
    res.status(500).json({ success: false, message: 'Could not prepare your account. Please try again.' });
  }
});

router.get('/profile', verifyToken, async (req, res) => {
  try {
    const [userRecord, snapshot] = await Promise.all([
      auth.getUser(req.user.uid),
      db.collection('users').doc(req.user.uid).get()
    ]);
    const profile = snapshot.data() || {};
    res.json({
      success: true,
      profile: {
        name: profile.name || userRecord.displayName || req.user.name || '',
        email: userRecord.email || req.user.email || ''
      }
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ success: false, message: 'Could not load your profile.' });
  }
});

router.put('/profile', verifyToken, async (req, res) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters' });
    }

    await Promise.all([
      auth.updateUser(req.user.uid, { displayName: name }),
      db.collection('users').doc(req.user.uid).set({
        name,
        displayName: name,
        email: req.user.email || '',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true })
    ]);

    res.json({ success: true, profile: { name, email: req.user.email || '' } });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ success: false, message: 'Could not update your name. Please try again.' });
  }
});

// Admin Login Route
router.post('/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    // DEBUG: Log received and expected credentials (masked)
    console.log('--- Admin Login Attempt ---');
    console.log('Email received:', email);
    console.log('Email expected:', adminEmail);
    // Do NOT log passwords in production, but for local debugging of this issue, checking length or partial match
    console.log('Password match:', (password === adminPassword));
    console.log('Environment:', process.env.NODE_ENV);

    if (email !== adminEmail || password !== adminPassword) {
      console.log('❌ Login failed: Invalid credentials');
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials'
      });
    }

    // Get or create admin user
    let adminUser;
    try {
      adminUser = await auth.getUserByEmail(adminEmail);
    } catch (error) {
      // Create admin user if doesn't exist
      adminUser = await auth.createUser({
        email: adminEmail,
        password: adminPassword
      });

      await db.collection('admins').doc(adminUser.uid).set({
        email: adminEmail,
        role: 'admin',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    const adminToken = await auth.createCustomToken(adminUser.uid);

    res.json({
      success: true,
      message: 'Admin login successful',
      adminToken: adminToken,
      adminId: adminUser.uid
    });

  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error logging in as admin',
      error: error.message
    });
  }
});

module.exports = router;
