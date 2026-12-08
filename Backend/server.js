require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

// Validate required environment variables before starting
const requiredEnvVars = ['FIREBASE_API_KEY', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];
const missingVars = requiredEnvVars.filter(v => !process.env[v]);
if (missingVars.length > 0) {
  console.error('❌ Missing required environment variables:', missingVars.join(', '));
  process.exit(1);
}


const app = express();
const PORT = process.env.PORT || 5000;

// CORS Configuration - Allow local dev, Vercel frontend, and configured FRONTEND_URL(s)
const configuredOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = [
  'http://localhost:5500',
  'http://127.0.0.1:5500',
  'https://myscore-sandy.vercel.app',
  ...configuredOrigins
];

app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (mobile apps, Postman, Railway healthchecks, etc.)
    if (!origin) return callback(null, true);

    const normalizedOrigin = origin.replace(/\/+$/, '');
    const isLocalFrontend = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(normalizedOrigin);
    const isVercelPreview = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalizedOrigin);
    if (allowedOrigins.includes(normalizedOrigin) || isLocalFrontend || isVercelPreview) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy violation'), false);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Health check routes (Railway / uptime monitors)
app.get('/', (req, res) => {
  res.json({
    message: '✅ MyScore API is running!',
    status: 'success',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, status: 'healthy' });
});

// API status route
app.get('/api', (req, res) => {
  res.json({ 
    message: '✅ MyScore API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      calculator: '/api/calculator',
      admin: '/api/admin'
    }
  });
});

// Import routes
const authRoutes = require('./routes/auth');
const calculatorRoutes = require('./routes/calculator');
const adminRoutes = require('./routes/admin');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/calculator', calculatorRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Route not found',
    path: req.path
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    success: false, 
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(` Server running on port http://localhost:${PORT}`);
  console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
});
