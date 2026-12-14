const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate();
  if (typeof value._seconds === 'number') return new Date(value._seconds * 1000);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function programLabel(calc) {
  const prog = calc.program || 'msbte-diploma';
  const sem = Number(calc.semester || 6);
  if (prog === 'mitvpu-btech-it-le') return `MIT-VPU Sem ${sem}`;
  if (prog === 'msbte-diploma') return `MSBTE Sem ${sem}`;
  return `${prog} Sem ${sem}`;
}

// Get admin statistics & real behavioral breakdown
router.get('/stats', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [usersSnapshot, calcsSnapshot] = await Promise.all([
      db.collection('users').get(),
      db.collection('calculations').get()
    ]);

    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const firstDayOfWeek = new Date(now);
    firstDayOfWeek.setDate(now.getDate() - now.getDay());
    firstDayOfWeek.setHours(0, 0, 0, 0);

    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Build last 6 months buckets
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthBuckets = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      monthBuckets.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        label: monthNames[d.getMonth()],
        count: 0
      });
    }

    let totalUsers = 0;
    let newThisMonth = 0;
    let newThisWeek = 0;
    let activeToday = 0;
    let activeLast7Days = 0;
    let neverLoggedIn = 0;

    usersSnapshot.forEach((doc) => {
      totalUsers++;
      const data = doc.data();
      const createdAt = toDate(data.createdAt);
      const lastLogin = toDate(data.lastLogin);

      if (createdAt) {
        if (createdAt >= firstDayOfMonth) newThisMonth++;
        if (createdAt >= firstDayOfWeek) newThisWeek++;
        const bucket = monthBuckets.find(
          (b) => b.year === createdAt.getFullYear() && b.month === createdAt.getMonth()
        );
        if (bucket) bucket.count++;
      }

      if (lastLogin) {
        if (lastLogin >= last24h) activeToday++;
        if (lastLogin >= last7d) activeLast7Days++;
      } else {
        neverLoggedIn++;
      }
    });

    const programUsage = { mitvpuSem3: 0, msbteSem6: 0, other: 0 };
    calcsSnapshot.forEach((doc) => {
      const data = doc.data();
      const prog = data.program || 'msbte-diploma';
      const sem = Number(data.semester || 6);
      if (prog === 'mitvpu-btech-it-le' && sem === 3) programUsage.mitvpuSem3++;
      else if (prog === 'msbte-diploma' && sem === 6) programUsage.msbteSem6++;
      else programUsage.other++;
    });

    res.json({
      success: true,
      stats: {
        totalUsers,
        newThisMonth,
        newThisWeek,
        activeToday,
        activeLast7Days,
        neverLoggedIn,
        totalCalculations: calcsSnapshot.size,
        monthlySignups: monthBuckets.map(({ label, count }) => ({ label, count })),
        programUsage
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

// Get users with activity metrics and flexible sorting
router.get('/users', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [usersSnapshot, calcsSnapshot] = await Promise.all([
      db.collection('users').get(),
      db.collection('calculations').get()
    ]);

    const activityByUser = new Map();
    calcsSnapshot.forEach((doc) => {
      const data = doc.data();
      const uid = data.userId;
      if (!uid) return;
      const entry = activityByUser.get(uid) || {
        savedCount: 0,
        programs: new Set(),
        lastActivity: null
      };
      entry.savedCount++;
      entry.programs.add(programLabel(data));
      const ts = toDate(data.timestamp);
      if (ts && (!entry.lastActivity || ts > entry.lastActivity)) {
        entry.lastActivity = ts;
      }
      activityByUser.set(uid, entry);
    });

    const users = [];
    usersSnapshot.forEach((doc) => {
      const data = doc.data();
      const activity = activityByUser.get(doc.id);
      users.push({
        id: doc.id,
        name: data.name || data.displayName || '',
        email: data.email || '',
        createdAt: toDate(data.createdAt),
        lastLogin: toDate(data.lastLogin),
        savedCount: activity ? activity.savedCount : 0,
        programs: activity ? Array.from(activity.programs) : [],
        lastActivity: activity ? activity.lastActivity : null
      });
    });

    const sortBy = String(req.query.sort || 'lastLogin_desc');
    const dateVal = (d, fallback) => (d ? d.getTime() : fallback);

    users.sort((a, b) => {
      switch (sortBy) {
        case 'lastLogin_asc':
          return dateVal(a.lastLogin, Infinity) - dateVal(b.lastLogin, Infinity);
        case 'createdAt_desc':
          return dateVal(b.createdAt, -Infinity) - dateVal(a.createdAt, -Infinity);
        case 'createdAt_asc':
          return dateVal(a.createdAt, Infinity) - dateVal(b.createdAt, Infinity);
        case 'activity_desc':
          if (b.savedCount !== a.savedCount) return b.savedCount - a.savedCount;
          return dateVal(b.lastLogin, -Infinity) - dateVal(a.lastLogin, -Infinity);
        case 'email_asc':
          return a.email.localeCompare(b.email);
        case 'name_asc':
          return (a.name || a.email).localeCompare(b.name || b.email);
        case 'lastLogin_desc':
        default: {
          const diff = dateVal(b.lastLogin, -Infinity) - dateVal(a.lastLogin, -Infinity);
          if (diff !== 0) return diff;
          return dateVal(b.createdAt, -Infinity) - dateVal(a.createdAt, -Infinity);
        }
      }
    });

    const limitedUsers = users.slice(0, 200);

    res.json({
      success: true,
      users: limitedUsers,
      total: users.length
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
