const express = require('express');
const router = express.Router();
const { admin, db } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

// Get admin statistics
router.get('/stats', verifyToken, verifyAdmin, async (req, res) => {
  try {
    // Get ALL users (no complex queries)
    const usersSnapshot = await db.collection('users').get();
    
    // Initialize counts
    let totalUsers = 0;
    let newThisMonth = 0;
    let newThisWeek = 0;
    
    // Get current date
    const now = new Date();
    
    // Calculate boundaries
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    firstDayOfMonth.setHours(0, 0, 0, 0);
    
    const firstDayOfWeek = new Date(now);
    firstDayOfWeek.setDate(now.getDate() - now.getDay()); // Go back to Sunday
    firstDayOfWeek.setHours(0, 0, 0, 0);
    
    // Manually count users
    usersSnapshot.forEach(doc => {
      totalUsers++;
      
      const data = doc.data();
      
      // Check if user was created this month
      if (data.createdAt) {
        let userCreatedDate;
        
        // Handle both Firestore Timestamp and regular date
        if (data.createdAt.toDate) {
          userCreatedDate = data.createdAt.toDate();
        } else if (data.createdAt._seconds) {
          userCreatedDate = new Date(data.createdAt._seconds * 1000);
        } else {
          userCreatedDate = new Date(data.createdAt);
        }
        
        // Count this month
        if (userCreatedDate >= firstDayOfMonth) {
          newThisMonth++;
        }
        
        // Count this week
        if (userCreatedDate >= firstDayOfWeek) {
          newThisWeek++;
        }
      }
    });
    
    // Log for debugging
    console.log('=== ADMIN STATS DEBUG ===');
    console.log('Current Date:', now.toISOString());
    console.log('First Day of Month:', firstDayOfMonth.toISOString());
    console.log('First Day of Week:', firstDayOfWeek.toISOString());
    console.log('Total Users:', totalUsers);
    console.log('New This Month:', newThisMonth);
    console.log('New This Week:', newThisWeek);
    console.log('========================');

    res.json({
      success: true,
      stats: {
        totalUsers: totalUsers,
        newThisMonth: newThisMonth,
        newThisWeek: newThisWeek
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching statistics',
      error: error.message 
    });
  }
});

// Get all users
router.get('/users', verifyToken, verifyAdmin, async (req, res) => {
  try {
    // Get all users
    const snapshot = await db.collection('users').get();

    const users = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      
      // Handle different date formats
      let createdAt = null;
      let lastLogin = null;
      
      if (data.createdAt) {
        if (data.createdAt.toDate) {
          createdAt = data.createdAt.toDate();
        } else if (data.createdAt._seconds) {
          createdAt = new Date(data.createdAt._seconds * 1000);
        } else {
          createdAt = new Date(data.createdAt);
        }
      }
      
      if (data.lastLogin) {
        if (data.lastLogin.toDate) {
          lastLogin = data.lastLogin.toDate();
        } else if (data.lastLogin._seconds) {
          lastLogin = new Date(data.lastLogin._seconds * 1000);
        } else {
          lastLogin = new Date(data.lastLogin);
        }
      }
      
      users.push({
        id: doc.id,
        email: data.email,
        createdAt: createdAt,
        lastLogin: lastLogin
      });
    });

    // Sort by createdAt descending (newest first)
    users.sort((a, b) => {
      if (!a.createdAt) return 1;
      if (!b.createdAt) return -1;
      return b.createdAt - a.createdAt;
    });

    // Limit to 50 users
    const limitedUsers = users.slice(0, 50);

    res.json({
      success: true,
      users: limitedUsers,
      total: limitedUsers.length
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching users',
      error: error.message 
    });
  }
});

module.exports = router;