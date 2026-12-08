// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyBnwYYFy8KHprHosiyBsplo7TEFZKM0pGw",
  authDomain: "myscore-d4710.firebaseapp.com",
  projectId: "myscore-d4710",
  storageBucket: "myscore-d4710.firebasestorage.app",
  messagingSenderId: "998060664778",
  appId: "1:998060664778:web:889d4bbb85c1d374935133"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const auth = firebase.auth();
const db = firebase.firestore();

// Backend API URL:
// - Local dev uses http://<localhost|127.0.0.1>:5000/api
// - Production (Vercel) uses your Railway backend URL. Replace PRODUCTION_API_URL
//   below with your Railway service URL (e.g. https://myscore-api.up.railway.app/api).
const PRODUCTION_API_URL = 'https://myscore-backend-production.up.railway.app/api';

const isLocalDevelopment = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const metaApiUrl = document.querySelector('meta[name="myscore-api-url"]')?.getAttribute('content');
const API_BASE_URL = (
  window.MYSCORE_API_URL ||
  metaApiUrl ||
  (isLocalDevelopment ? `http://${window.location.hostname}:5000/api` : PRODUCTION_API_URL)
).replace(/\/+$/, '');

console.log('✅ Firebase initialized');
console.log('✅ API Base URL:', API_BASE_URL);
