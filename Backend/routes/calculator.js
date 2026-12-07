const express = require('express');
const router = express.Router();
const { admin, db } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');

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

    const calculationData = {
      userId,
      program,
      semester,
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

    const docRef = await db.collection('calculations').add(calculationData);

    res.status(201).json({
      success: true,
      message: 'Calculation saved successfully',
      calculationId: docRef.id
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
    snapshot.forEach(doc => {
      calculations.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      calculations: calculations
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

module.exports = router;