# MyScore

**A simple academic score tracker for MSBTE Diploma and MIT-VPU B.Tech IT students.**

MyScore helps students enter marks, calculate semester results, understand their progress, and plan upcoming exams. It combines a lightweight web frontend with an Express API backed by Firebase Authentication, Firestore, and Firebase Admin.

## Features

- **MSBTE Diploma:** Semester 6 subject marks, totals, percentage, saved results, and marksheet export.
- **MIT-VPU B.Tech IT (Lateral Entry):** Semester 3 marks, live SGPA and CGPA, grade rules, scholarship progress, and score planning.
- **Student accounts:** Sign-up and sign-in through Firebase Authentication.
- **Admin tools:** Protected dashboard and account statistics.
- **Responsive interface:** Use the calculators on desktop and mobile.

## Project structure

```text
MyScore/
├── Backend/
│   ├── config/             # Firebase Admin setup
│   ├── middleware/         # Authentication and admin checks
│   ├── routes/             # Auth, calculator, and admin API routes
│   ├── .env.example        # Backend environment variable template
│   ├── package.json        # Backend scripts and dependencies
│   └── server.js           # Express API server (default port 5000)
├── Frontend/
│   ├── assets/             # CSS, browser JavaScript, and images
│   ├── index.html          # Public landing page
│   ├── programs.html       # Student program dashboard
│   ├── program-semesters.html
│   ├── calculator-sem6.html
│   ├── mitvpu-sem3.html
│   ├── server.js           # Static frontend server (default port 5500)
│   └── package.json        # Frontend server scripts
├── tests/
│   └── mitvpu-engine.test.js
├── dev.js                  # Starts the API and frontend together
├── package.json            # Root development and test scripts
└── README.md
```

`Frontend/dashboard.html` remains as a compatibility redirect for older bookmarks. The current student flow starts at `programs.html`.

## Requirements

- Node.js 20 or later
- npm
- A Firebase project with Authentication and Firestore enabled
- A Firebase service account for the backend

## Run locally

1. Install backend dependencies:

   ```bash
   cd Backend
   npm install
   ```

2. Create the backend environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use `Copy-Item .env.example .env` instead. Set the Firebase web API key, admin email, and a strong admin password in `Backend/.env`.

3. Configure Firebase Admin credentials using **one** of these methods:

   - Put your Firebase service-account JSON at `Backend/serviceAccountKey.json` (or set `FIREBASE_SERVICE_ACCOUNT_PATH` to another path relative to `Backend`).
   - Set `FIREBASE_SERVICE_ACCOUNT_BASE64` to the base64-encoded service-account JSON.

   Keep service-account credentials private. Do not commit them.

4. Start both services from the repository root:

   ```bash
   npm run dev
   ```

   The frontend is served at [http://localhost:5500](http://localhost:5500), and the API is at [http://localhost:5000](http://localhost:5000). If port 5500 is busy, the frontend server tries the next port. Set `PORT` or `FRONTEND_PORT` to choose ports; update `FRONTEND_URL` in the backend environment if needed.

The backend also expects a Firebase web configuration in `Frontend/assets/js/firebase-config.js`. Use the configuration for your Firebase project when running your own deployment.

## Tests

Run the existing test suite from the repository root:

```bash
npm test
```

The tests use Node's built-in test runner and check the MIT-VPU calculator engine, including course credits, mark scaling, grade boundaries, pass rules, SGPA/CGPA, scholarship thresholds, and target planning. They do not require a running server or Firebase credentials.

## Available scripts

| Location | Command | Purpose |
| --- | --- | --- |
| Repository root | `npm run dev` | Starts the backend and frontend together using `dev.js`. |
| Repository root | `npm start` | Alias for `npm run dev`. |
| Repository root | `npm test` | Runs tests with `node --test`. |
| `Backend/` | `npm start` | Starts the Express API. |
| `Backend/` | `npm run dev` | Starts the API with nodemon. |
| `Frontend/` | `npm start` or `npm run dev` | Starts the static frontend server. |

## Deployment notes

- Deploy the frontend and backend as separate services.
- Set backend environment variables in the hosting provider; do not upload `.env` or service-account JSON files.
- Set `FRONTEND_URL` to the deployed frontend origin and ensure the backend CORS allowlist matches it.
- Update the frontend Firebase web configuration for the Firebase project used by the deployment.

## Security

Never commit `.env` files, Firebase service-account credentials, private keys, or production admin passwords. The Firebase browser configuration is client-side configuration; protect data with Firebase Authentication and Firestore security rules, and keep Admin SDK credentials on the server only.
