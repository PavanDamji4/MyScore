const express = require('express');
const router = express.Router();
const { admin, db } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');

function timestampValue(value) {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value._seconds === 'number') return value._seconds * 1000;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function latestRecordId(userId, program, semester) {
  return `${userId}_${program}_${semester}`;
}

// Save calculation
router.post('/save', verifyToken, async (req, res) => {
  try {
    const {
      program = 'msbte-diploma',
      semester,
      subjects,
      totalObtained = null,
      totalMax = null,
      percentage = null,
      inputState = null,
      settings = null,
      results = null,
      sgpa = null,
      cgpa = null,
      credits = null,
      creditPoints = null
    } = req.body;
    const userId = req.user.uid;

    const validProgramSemester =
      (program === 'msbte-diploma' && [1, 3, 5, 6].includes(Number(semester)))
      || (program === 'mitvpu-btech-it-le' && Number(semester) === 3);
    if (!validProgramSemester) {
      return res.status(400).json({ success: false, message: 'Unsupported program or semester.' });
    }
    const normalizedSemester = Number(semester);

    const calculationData = {
      userId,
      program,
      semester: normalizedSemester,
      subjects,
      totalObtained,
      totalMax,
      percentage,
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    };

    if (inputState !== null) calculationData.inputState = inputState;
    if (settings !== null) calculationData.settings = settings;
    if (results !== null) calculationData.results = results;
    if (sgpa !== null) calculationData.sgpa = sgpa;
    if (cgpa !== null) calculationData.cgpa = cgpa;
    if (credits !== null) calculationData.credits = credits;
    if (creditPoints !== null) calculationData.creditPoints = creditPoints;

    const calculationId = latestRecordId(userId, program, normalizedSemester);
    await db.collection('calculations').doc(calculationId).set(calculationData);

    res.status(201).json({
      success: true,
      message: 'Calculation saved successfully',
      calculationId
    });

  } catch (error) {
    console.error('Save calculation error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error saving calculation',
      error: error.message 
    });
  }
});

// Get user's calculation history
router.get('/history/:userId', verifyToken, async (req, res) => {
  try {
    const userId = req.params.userId;

    // Verify user can only access their own history
    if (req.user.uid !== userId) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied' 
      });
    }

    const snapshot = await db.collection('calculations')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(25)
      .get();

    const calculations = [];
    snapshot.forEach((doc) => calculations.push({ id: doc.id, ...doc.data() }));
    calculations.sort((a, b) => timestampValue(b.timestamp) - timestampValue(a.timestamp));

    res.json({
      success: true,
      calculations: calculations.slice(0, 25)
    });

  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching history',
      error: error.message 
    });
  }
});

// Return the latest saved record directly. Legacy autosaves are migrated once on first load.
router.get('/latest/:program/:semester', verifyToken, async (req, res) => {
  try {
    const { program } = req.params;
    const semester = Number(req.params.semester);
    const validProgramSemester =
      (program === 'msbte-diploma' && [1, 3, 5, 6].includes(semester))
      || (program === 'mitvpu-btech-it-le' && semester === 3);
    if (!validProgramSemester) {
      return res.status(400).json({ success: false, message: 'Unsupported program or semester.' });
    }

    const collection = db.collection('calculations');
    const recordId = latestRecordId(req.user.uid, program, semester);
    const current = await collection.doc(recordId).get();
    if (current.exists) {
      return res.json({ success: true, calculation: { id: current.id, ...current.data() } });
    }

    const legacySnapshot = await collection
      .where('userId', '==', req.user.uid)
      .where('program', '==', program)
      .where('semester', '==', semester)
      .orderBy('timestamp', 'desc')
      .limit(1)
      .get();
    if (legacySnapshot.empty) {
      return res.status(404).json({ success: false, message: 'No saved marks were found for this semester.' });
    }

    const legacyDoc = legacySnapshot.docs[0];
    const latestRef = collection.doc(recordId);
    const calculation = await db.runTransaction(async (transaction) => {
      const latestSnapshot = await transaction.get(latestRef);
      if (latestSnapshot.exists) {
        return { id: latestSnapshot.id, ...latestSnapshot.data() };
      }

      const legacyData = legacyDoc.data();
      transaction.create(latestRef, legacyData);
      return { id: recordId, ...legacyData };
    });
    res.json({ success: true, calculation });
  } catch (error) {
    console.error('Get latest calculation error:', error);
    res.status(500).json({ success: false, message: 'Could not load your saved marks.' });
  }
});

module.exports = router;
