<div align="center">
  <img src="./Frontend/assets/img/logo.png" alt="MyScore Logo" width="76" height="76" />
  <h1>MyScore</h1>
  <p><strong>Academic Percentage, SGPA &amp; CGPA Calculator for MSBTE Diploma &amp; MIT-VPU B.Tech IT Students</strong></p>

  <p>
    <img alt="Node.js" src="https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white" />
    <img alt="Express" src="https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express&logoColor=white" />
    <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black" />
    <img alt="Tests" src="https://img.shields.io/badge/Tests-11%20Passing-2563EB?style=flat-square" />
  </p>
</div>

---

## Overview

**MyScore** is a full-stack academic score calculator designed for students transitioning from **MSBTE Diploma** to **MIT-VPU B.Tech IT (Lateral Entry)**. Students sign in with Email/Password or Google, pick their university track, enter marks with instant live calculation, plan target exam scores, and export formatted PDF marksheets.

---

## Key Features

### MSBTE Diploma (Semester 6)
- Complete 7-subject marksheet (`MAN`, `ETI`, `SFT`, `CSS`, `MAD`, `CPE`, and Elective) out of **850 marks**.
- Live subject totals and overall percentage updates.
- Cloud auto-save, restore latest saved marks, print view, and **A4 PDF marksheet export**.

### MIT-VPU B.Tech IT · Lateral Entry (Semester 3)
- All **9 official courses (23 credits)** across `50/50` theory and `80/20` CIA/ESA assessments.
- **Official Scaling Rules:**
  - `EM`, `DM`, `DBMS`: Minors out of `40` automatically scaled to `15 + 15` with Project out of `20`.
  - `DLCA (SE2191)`: Selectable `15` / `20` minor scaling dropdowns with dynamic Project max (`50 - scale1 - scale2`).
  - `Python for Data Science`, `DLCA Lab`, `DBMS Lab`, `Design Thinking`, `Health & Well Being`: Direct CIA `/ 80` and ESA `/ 20`.
- **Live SGPA & CGPA:** Instant recalculation on every keystroke (`CGPA = SGPA` for Lateral Entry Semester 3).
- **Scholarship Guard (`> 8.25`):** Tracks the strict `CGPA > 8.25` rule (`>= 190` credit-points in Sem 3).
- **Target & Sem 4 Planner:** Minimum-effort target SGPA optimizer, per-course required Final/ESA marks table, and credit-weighted **Required Sem 4 SGPA** calculator.
- **Rules & Math Tabs + PDF Export:** Dedicated university rules & formula breakdown tabs, editable unverified grade bands, and A4 PDF report generation.

### Accounts, Profiles & Admin
- Email/Password and **Google Sign-In / Sign-Up** (with mobile redirect fallback) via Firebase Authentication.
- Dedicated student **Profile page** (`profile.html`) synced to Firestore and reflected on exported PDFs.
- Protected **Admin Dashboard** (`admin-login.html`, `admin-dashboard.html`) with user metrics and charts.

---

## Project Structure

```text
MyScore/
├── Backend/                        # Express API + Firebase Admin (deploy root for Railway)
│   ├── config/firebase.js          # Firebase Admin init (JSON file or base64 env var)
│   ├── middleware/                 # JWT & admin verification middleware
│   ├── routes/                     # /api/auth, /api/calculator, /api/admin
│   ├── .env.example                # Backend environment variable template
│   ├── create_admin.js             # One-time script to seed admin user
│   ├── package.json
│   └── server.js
├── Frontend/                       # Static web app (deploy root for Vercel)
│   ├── assets/
│   │   ├── css/                    # Page stylesheets (responsive mobile-first)
│   │   ├── img/logo.png            # MyScore brand logo & favicon
│   │   └── js/                     # Auth, profile, MSBTE, and MIT-VPU engine/UI
│   ├── index.html                  # Landing page
│   ├── login.html & signup.html    # Email + Google authentication
│   ├── programs.html               # MSBTE vs MIT-VPU selector
│   ├── program-semesters.html      # Semester grid
│   ├── calculator-sem6.html        # MSBTE Semester 6 calculator
│   ├── mitvpu-sem3.html            # MIT-VPU Semester 3 calculator
│   ├── profile.html                # Student profile editor
│   ├── admin-login.html & admin-dashboard.html
│   ├── server.js                   # Local static server (default port 5500)
│   └── vercel.json                 # Vercel clean URL config
├── tests/
│   └── mitvpu-engine.test.js       # Unit tests for MIT-VPU calculation engine
├── dev.js                          # Local dev launcher (starts Backend + Frontend)
├── firebase.json                   # Firebase CLI config (links firestore.indexes.json)
├── firestore.indexes.json          # Firestore composite indexes for saved marks queries
├── package.json                    # Root convenience scripts (`npm run dev`, `npm test`)
└── README.md
```

> **Why are `tests/`, `firebase.json`, `firestore.indexes.json`, `dev.js`, and `package.json` at the root?**
> - `tests/` holds unit tests run from the root (`npm test`) so test files aren't deployed inside `Backend/` or `Frontend/`.
> - `dev.js` and root `package.json` let you start both local servers with one command (`npm run dev`).
> - `firebase.json` and `firestore.indexes.json` are placed at the repo root by Firebase CLI convention because Firestore indexes serve both `Backend/` and `Frontend/`. Neither Railway (`Backend/`) nor Vercel (`Frontend/`) includes them when deploying their respective subdirectories.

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
Edit `Backend/.env` with your Firebase Web API key, admin credentials, and place your Firebase service account JSON at `Backend/serviceAccountKey.json` (never commit `.env` or `serviceAccountKey.json`).

### 3. Start Local Development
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

---

## Deployment (Railway + Vercel)

### 1. Deploy Backend on Railway
1. Create a new Railway project from this GitHub repository and set **Root Directory** to `Backend`.
2. Add the following **Environment Variables** in Railway:
   - `NODE_ENV=production`
   - `FIREBASE_API_KEY=<your Firebase Web API key>`
   - `FIREBASE_SERVICE_ACCOUNT_BASE64=<base64 of serviceAccountKey.json>`
   - `FRONTEND_URL=https://<your-vercel-domain>.vercel.app`
   - `ADMIN_EMAIL=<your admin email>`
   - `ADMIN_PASSWORD=<strong admin password>`
   > Generate `FIREBASE_SERVICE_ACCOUNT_BASE64` on Windows PowerShell:
   > `[Convert]::ToBase64String([IO.File]::ReadAllBytes("Backend/serviceAccountKey.json"))`
3. Deploy and copy your generated Railway URL (e.g. `https://myscore-backend.up.railway.app`). Health endpoint is `/health`.

### 2. Deploy Frontend on Vercel
1. Update `PRODUCTION_API_URL` in [firebase-config.js](Frontend/assets/js/firebase-config.js) to your Railway URL + `/api` (e.g. `https://myscore-backend.up.railway.app/api`) and push to GitHub.
2. Import the repository in Vercel and set **Root Directory** to `Frontend` (Framework Preset: **Other**).
3. Deploy and copy your Vercel URL (e.g. `https://myscore.vercel.app`).
4. Add your Vercel URL to `FRONTEND_URL` in Railway variables if it differs.

### 3. Firebase Console Checklist (Required for Google Sign-In & History)
1. **Enable Google Provider:** Firebase Console → **Authentication → Sign-in method → Google → Enable** (set a project support email and save).
2. **Authorized Domains:** Firebase Console → **Authentication → Settings → Authorized domains** → add `localhost` and your Vercel domain (e.g. `myscore.vercel.app`).
3. **Deploy Firestore Indexes:**
   ```bash
   firebase deploy --only firestore:indexes --project <your-firebase-project-id>
   ```

---

## Security Notes
- Never commit `Backend/.env`, `Backend/serviceAccountKey.json`, or production admin credentials (`.gitignore` excludes them).
- `Frontend/assets/js/firebase-config.js` contains public Firebase Web SDK configuration protected by Firebase Auth and Firestore security rules.
