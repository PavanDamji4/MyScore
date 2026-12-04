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

// Use the local API while the frontend is served from localhost; deployed builds
// continue to use the hosted backend.
const isLocalDevelopment = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const API_BASE_URL = isLocalDevelopment
  ? 'http://localhost:5000/api'
  : 'https://myscore-backend.onrender.com/api';

console.log('✅ Firebase initialized');
console.log('✅ API Base URL:', API_BASE_URL);
