<div align="center">
  <img src="./Frontend/assets/img/logo.png" alt="MyScore Logo" width="84" height="84" />
  <h1>MyScore</h1>
  <p><strong>Academic Percentage, SGPA &amp; CGPA Calculator for MSBTE Diploma &amp; MIT-VPU B.Tech IT Students</strong></p>

  <p>
    <a href="https://myscore-flame.vercel.app/"><img alt="Live App" src="https://img.shields.io/badge/Live_App-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" /></a>
    <a href="https://myscore-ban2.onrender.com/health"><img alt="Backend API" src="https://img.shields.io/badge/API-Render-46E3B7?style=flat-square&logo=render&logoColor=black" /></a>
    <img alt="Node.js" src="https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white" />
    <img alt="Express" src="https://img.shields.io/badge/Express-4.x-0F172A?style=flat-square&logo=express&logoColor=white" />
    <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black" />
    <img alt="Tests" src="https://img.shields.io/badge/Tests-11%20Passing-2563EB?style=flat-square" />
  </p>

  <p>
    <a href="https://myscore-flame.vercel.app/">Live Website</a> ·
    <a href="#features">Features</a> ·
    <a href="#mit-vpu-semester-3-rules">MIT-VPU Rules</a> ·
    <a href="#local-setup">Local Setup</a> ·
    <a href="#deployment-render--vercel">Deployment</a>
  </p>
</div>

---

## Overview

**MyScore** is a full-stack student academic calculator built for students transitioning from **MSBTE Diploma** to **MIT-VPU B.Tech IT (Lateral Entry)**. Students can sign in with Email/Password or Google, switch between university tracks, calculate percentages, SGPA, and CGPA live as they type, plan target final exam scores, and export formatted A4 PDF marksheets.


---

## Features

### MSBTE Diploma (Semesters 1, 3, 5 &amp; 6)
- **Semester 1 (K-Scheme, 20 credits):** 7 compulsory subjects (`BMS`, `ENG`, `BSC` Physics &amp; Chemistry, `ICT`, `WPC`, `YAM`, `EGP`) out of **850 marks**.
- **Semester 3 (K-Scheme, 20 credits):** 6 compulsory subjects (`DSU`, `DMS`, `DTE`, `OOP`, `CGR`, `EIC`) out of **850 marks**.
- **Semester 5 (K-Scheme, 20 credits):** 5 compulsory subjects (`OSY`, `STE`, `ENDS`, `SPI`, `ITR`) + Elective 1 (`ACN`, `CLC`, `DAN`) out of **850 marks**.
- **Semester 6:** 7-subject marksheet (`MAN`, `ETI`, `SFT`, `CSS`, `MAD`, `CPE`, and Elective) totaling **850 marks**.
- Instant live subject totals and overall percentage updates.
- Cloud auto-save, one-click restore (`Load Saved`), print layout, and **A4 PDF marksheet export**.

### MIT-VPU B.Tech IT · Lateral Entry (Semester 3)
- All **9 official courses (23 credits)** across `50/50` theory and `80/20` CIA/ESA assessments.
- **Official Scaling Rules:**
  - `EM`, `DM`, `DBMS`: Minors out of `40` automatically scaled to `15 + 15` with Project out of `20`.
  - `DLCA (SE2191)`: Selectable `15` / `20` minor scaling dropdowns with dynamic Project max (`50 - scale1 - scale2`).
  - `Python for Data Science`, `DLCA Lab`, `DBMS Lab`, `Design Thinking`, `Health & Well Being`: Direct CIA `/ 80` and ESA `/ 20`.
- **Live SGPA & CGPA:** Instant recalculation on every keystroke (`CGPA = SGPA` for Lateral Entry Semester 3).
- **Scholarship Guard (`> 8.25`):** Tracks the strict `CGPA > 8.25` rule (`>= 190` credit-points out of `230` in Semester 3).
- **Target & Sem 4 Planner:** Minimum-effort target SGPA optimizer, per-course required Final/ESA marks table, and credit-weighted **Required Sem 4 SGPA** calculator.
- **Rules & Math Tabs + PDF Export:** Dedicated university rules & formula reference tabs, editable unverified grade bands, and A4 PDF report generation.

### Accounts, Profiles & Admin
- **Email/Password + Google Sign-In/Sign-Up** via Firebase Authentication (with automatic mobile redirect fallback).
- **Per-Account Local & Cloud Isolation:** Browser drafts are isolated per user ID and synced to Firestore via the Express API.
- **Student Profile (`profile.html`):** Update display name (automatically included on exported PDFs).
- **Admin Dashboard (`admin-login.html`, `admin-dashboard.html`):** Protected analytics overview with registration growth and user tables.
- **Mobile-First Responsive UI:** Optimized card layouts and `16px` touch inputs across all pages.

---



## Tech Stack

- **Frontend:** Vanilla HTML5, CSS3, JavaScript (ES6+), `jsPDF` + `jsPDF-AutoTable`, Chart.js (Admin), Firebase Web Auth SDK — hosted statically on **Vercel**
- **Backend:** Node.js 20+, Express 4, `cors`, `dotenv`, Firebase Admin SDK — hosted on **Render**
- **Database & Auth:** Firebase Authentication + Cloud Firestore
- **Testing:** Node built-in test runner (`node --test`)

---

## Project Structure

```text
MyScore/
├── Backend/                        # Express API + Firebase Admin (Render root)
│   ├── config/firebase.js          # Firebase Admin init (JSON file or base64 env var)
│   ├── middleware/                 # Firebase ID token & admin role verification
│   ├── routes/                     # Auth, calculator, and admin API routes
│   ├── .env.example                # Backend environment variable template
│   ├── create_admin.js             # One-time CLI script to seed admin user
│   ├── package.json
│   └── server.js                   # Express server + CORS + /health check
├── Frontend/                       # Pure static web app (Vercel root)
│   ├── assets/
│   │   ├── css/                    # Page stylesheets (responsive mobile-first)
│   │   ├── img/logo.png            # MyScore monogram logo & favicon
│   │   └── js/                     # Auth, profile, MSBTE, and MIT-VPU engine/UI
│   │       └── mitvpu/             # rules.js, engine.js, ui.js
│   ├── index.html                  # Landing page
│   ├── login.html & signup.html    # Email/Password + Google Sign-In
│   ├── programs.html               # MSBTE Diploma vs MIT-VPU selector
│   ├── program-semesters.html      # Semester card selector
│   ├── msbte/                      # MSBTE Diploma semester calculators
│   │   ├── sem1.html               # MSBTE Semester 1 calculator
│   │   ├── sem3.html               # MSBTE Semester 3 calculator
│   │   ├── sem5.html               # MSBTE Semester 5 calculator
│   │   └── sem6.html               # MSBTE Semester 6 calculator
│   ├── mitvpu/                     # MIT-VPU B.Tech IT semester calculators
│   │   └── sem3.html               # MIT-VPU Semester 3 calculator & planners
│   ├── profile.html                # Student profile editor
│   ├── admin-login.html & admin-dashboard.html
│   └── vercel.json                 # Vercel static config (`framework: null`, `cleanUrls`)
├── tests/
│   └── mitvpu-engine.test.js       # Unit tests for MIT-VPU calculation engine
├── dev.js                          # Local dev launcher (Frontend :5500 + Backend :5000)
├── firebase.json                   # Firebase CLI config for Firestore indexes
├── firestore.indexes.json          # Composite indexes for saved marks queries
├── package.json                    # Root scripts (`npm run dev`, `npm test`)
└── README.md
```

> **Why are `tests/`, `firebase.json`, `firestore.indexes.json`, `dev.js`, and `package.json` at the root?**
> - `tests/` keeps unit tests outside `Backend/` and `Frontend/` production deployments.
> - `dev.js` and root `package.json` let you start both local servers with one command (`npm run dev`).
> - `firebase.json` and `firestore.indexes.json` follow Firebase CLI convention at the repository root because Firestore indexes serve the whole Firebase project.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` & `/health` | Public | Service info and health check |
| `POST` | `/api/auth/signup` | Public | Create Email/Password user + Firestore profile |
| `POST` | `/api/auth/login` | Public | Verify credentials and issue Firebase custom token |
| `POST` | `/api/auth/google-session` | Bearer Token | Sync Google sign-in profile to Firestore |
| `GET` / `PUT` | `/api/auth/profile` | Bearer Token | Fetch or update student display name |
| `POST` | `/api/auth/admin-login` | Public | Verify admin credentials and issue admin token |
| `POST` | `/api/calculator/save` | Bearer Token | Save latest semester calculation to Firestore |
| `GET` | `/api/calculator/latest/:program/:semester` | Bearer Token | Fetch latest saved calculation (with legacy migration) |
| `GET` | `/api/calculator/history/:userId` | Bearer Token | Fetch user's recent saved records |
| `GET` | `/api/admin/stats` & `/api/admin/users` | Admin Token | Admin dashboard metrics and recent user list |

---

## Local Setup

### Prerequisites
- **Node.js 20+** and **npm**
- A **Firebase project** with **Authentication** (Email/Password + Google enabled) and **Firestore** enabled

### 1. Install Backend Dependencies
```bash
cd Backend
npm install
```

### 2. Configure Backend Environment
```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```
Fill in `Backend/.env` (`FIREBASE_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) and place your Firebase Admin SDK JSON at `Backend/serviceAccountKey.json` (both files are gitignored).

### 3. Run Locally
From the repository root:
```bash
npm run dev
```
- **Frontend:** `http://localhost:5500`
- **Backend API:** `http://localhost:5000`

### 4. Run Tests
```bash
npm test
```
Runs 11 unit tests in [tests/mitvpu-engine.test.js](tests/mitvpu-engine.test.js) covering curriculum credits, 15/15 and DLCA 15/20 minor scaling, grade rounding, ESA pass rules, live SGPA, strict `> 8.25` scholarship thresholds, and Sem 4 target planning without needing a running server or Firebase credentials.

---

## Deployment (Render + Vercel)

### 1. Backend on Render
1. Create a Web Service connected to this GitHub repository with **Root Directory** set to `Backend`.
2. **Build Command:** `npm install` · **Start Command:** `npm start` · **Health Check Path:** `/health`.
3. Set Environment Variables on Render:
   - `NODE_ENV=production`
   - `FIREBASE_API_KEY=<Firebase Web API Key>`
   - `FIREBASE_SERVICE_ACCOUNT_BASE64=<base64 of serviceAccountKey.json>`
   - `FRONTEND_URL=https://myscore-flame.vercel.app`
   - `ADMIN_EMAIL=<admin email>`
   - `ADMIN_PASSWORD=<strong admin password>`

### 2. Frontend on Vercel
1. Set `PRODUCTION_API_URL` in [Frontend/assets/js/firebase-config.js](Frontend/assets/js/firebase-config.js) to your Render API base URL (`https://myscore-ban2.onrender.com/api`).
2. Import the repository in Vercel with **Root Directory** set to `Frontend` and **Framework Preset** set to `Other` (no Vercel environment variables required).

### 3. Firebase Console Setup
1. **Enable Google Sign-In:** **Authentication → Sign-in method → Google → Enable**.
2. **Authorized Domains:** **Authentication → Settings → Authorized domains** → add `localhost` and `myscore-flame.vercel.app`.
3. **Deploy Firestore Indexes:**
   ```bash
   firebase deploy --only firestore:indexes --project myscore-d4710
   ```

---

## Security

- `Backend/.env` and `Backend/serviceAccountKey.json` are excluded via `.gitignore` and never committed.
- All Firestore reads and writes go through the Express Backend using Firebase Admin SDK; client-side browser access to Firestore should be locked down via Firestore Security Rules (`allow read, write: if false;`), and the public Firebase Web API key in `firebase-config.js` should be restricted by HTTP referrer in Google Cloud Console.
