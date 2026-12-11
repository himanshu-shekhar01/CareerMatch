# CareerMatch — AI-Assisted Job Portal & Resume Analyzer (MERN Stack)

CareerMatch is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) job portal and resume analyzer built to connect candidates and recruiters through transparent, rule-based skill matching. Candidates upload PDF resumes, inspect and correct extracted details, discover matched roles with clear skill-gap breakdowns, and track applications. Recruiters post jobs, filter applicants by technical skills, and manage hiring pipelines.

---

## Table of Contents

1. [Implementation Status](#1-implementation-status)
2. [Main Features](#2-main-features)
3. [Technology Stack](#3-technology-stack)
4. [Project Architecture & Folder Structure](#4-project-architecture--folder-structure)
5. [MongoDB Configuration](#5-mongodb-configuration)
6. [Environment Variables](#6-environment-variables)
7. [Installation & Local Setup](#7-installation--local-setup)
8. [Admin Account Setup](#8-admin-account-setup)
9. [Running the Project Locally](#9-running-the-project-locally)
10. [API Overview](#10-api-overview)
11. [Testing Instructions](#11-testing-instructions)
12. [Deployment Instructions (Vercel & Render)](#12-deployment-instructions-vercel--render)
13. [Future Scope](#13-future-scope)

---

## 1. Implementation Status

CareerMatch is being built incrementally in 11 structured phases:

| Phase | Module | Status |
| --- | --- | --- |
| Phase 1 | Project Setup, Express Server, MongoDB Connection, Vite + Tailwind | Completed |
| Phase 2 | User Model, bcrypt, HTTP-only JWT Auth, Role Middleware, Auth Context | Completed |
| Phase 3 | 10-Section Landing Page, Live Public Stats, Role Dashboard Layouts | Completed |
| Phase 4 | Candidate Profile Model, Profile Editing UI, Change Password | Upcoming |
| Phase 5 | PDF Resume Upload, `pdf-parse` Extraction, Skill Dictionary, Manual Corrections | Upcoming |
| Phase 6 | Job Model, Job CRUD, Search, Filters, Pagination, Bookmarking | Upcoming |
| Phase 7 | Transparent Rule-Based Job Matching & Missing Skill Gap UI | Upcoming |
| Phase 8 | Job Application Workflow, Duplicate Prevention, Status Tracking | Upcoming |
| Phase 9 | Recruiter Company Profile, Applicant Filtering & Interview Scheduling | Upcoming |
| Phase 10 | Admin Management & Recharts Analytics Dashboards | Upcoming |
| Phase 11 | Full Integration Testing, Polish & Production Deployment | Upcoming |

---

## 2. Main Features

### For Candidates
- Secure registration and login with HTTP-only JWT cookies.
- Role-protected Candidate Dashboard with responsive sidebar navigation.
- *(Planned Phases 4–8)* Editable candidate profile with completion percentage, PDF resume upload & automated text/skill extraction, non-destructive manual corrections (`extractedData` stored separately from `correctedData`), transparent skill-match percentages, missing-skill insights, and end-to-end application tracking.

### For Recruiters
- Secure Recruiter registration, authentication, and role-protected dashboard.
- *(Planned Phases 6, 9, 10)* Company profile management, job posting & moderation, skill-based applicant filtering, authorized resume review, application status updates, interview scheduling, and hiring analytics.

### For Admins
- Secure CLI-seeded administrator accounts (public registration is strictly limited to `candidate` and `recruiter`).
- Role-protected Admin Dashboard with live MongoDB counts.
- *(Planned Phase 10)* User activation/deactivation, job moderation, extensible skill dictionary management, and platform-wide Recharts analytics.

---

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, JavaScript (ES6+), Tailwind CSS 4 (`@tailwindcss/vite`), React Router DOM 7, Axios, Lucide React, Recharts |
| **Backend** | Node.js, Express 4, REST API, `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `cors`, `helmet`, `express-rate-limit`, `express-validator`, `multer` 2.x |
| **Database** | MongoDB (Local or MongoDB Atlas) + Mongoose 8 ODM |
| **Resume Processing** | JavaScript-based PDF parsing (`pdf-parse`), regex contact extraction, rule-based normalized skill dictionary |
| **Tooling** | `dotenv`, `nodemon`, Git & GitHub |

---

## 4. Project Architecture & Folder Structure

CareerMatch separates client presentation from backend business logic, models, middleware, and services:

```text
CareerMatch/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js                      # Express app setup, security middleware, route mounting
│   ├── config/
│   │   └── db.js                      # Mongoose MongoDB connection helper
│   ├── controllers/
│   │   ├── authController.js          # Register, login, logout, getMe handlers
│   │   └── statsController.js         # Live public MongoDB counts for landing page
│   ├── middleware/
│   │   ├── authMiddleware.js          # JWT HTTP-only cookie verification (protect)
│   │   ├── errorMiddleware.js         # 404 handler & centralized error normalizer
│   │   ├── roleMiddleware.js          # Role-based access control (authorizeRoles)
│   │   └── validateMiddleware.js      # express-validator error formatter
│   ├── models/
│   │   └── User.js                    # User schema with bcrypt hashing & role enum
│   ├── routes/
│   │   ├── authRoutes.js              # /api/auth endpoints + rate limiting
│   │   └── statsRoutes.js             # /api/stats/public endpoint
│   ├── services/                      # Modular services (resumeParser, skillExtractor, jobMatching)
│   ├── uploads/                       # Local uploaded files (ignored by Git except .gitkeep)
│   │   └── resumes/
│   └── utils/
│       ├── ApiError.js                # Operational error class
│       ├── ApiResponse.js             # Consistent JSON success wrapper
│       └── seedAdmin.js               # CLI script to seed an Admin user securely
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js                 # Vite + Tailwind v4 + /api dev proxy to :5001
    ├── public/
    └── src/
        ├── App.jsx                    # BrowserRouter + AuthProvider wrapper
        ├── index.css                  # Tailwind CSS entry
        ├── main.jsx                   # React root mount
        ├── assets/
        ├── components/
        │   ├── common/                # ConfirmDialog, StatCard, StatusBadge, EmptyState, LoadingSpinner, PageHeader, ModuleNoticePage
        │   ├── layout/                # Navbar, Footer, DashboardLayout (responsive sidebar)
        │   ├── candidate/
        │   ├── jobs/
        │   ├── recruiter/
        │   └── resume/
        ├── context/
        │   └── AuthContext.jsx        # Session hydration, login, register, logout, role redirect helper
        ├── hooks/
        ├── pages/
        │   ├── Home.jsx               # 10-section SaaS landing page
        │   ├── JobsExplore.jsx        # Public job search route (/jobs)
        │   ├── Login.jsx              # Sign-in page
        │   ├── Register.jsx           # Candidate / Recruiter registration page
        │   ├── NotFound.jsx           # 404 fallback page
        │   ├── admin/
        │   │   └── AdminDashboard.jsx
        │   ├── candidate/
        │   │   └── CandidateDashboard.jsx
        │   └── recruiter/
        │       └── RecruiterDashboard.jsx
        ├── routes/
        │   ├── AppRoutes.jsx          # Public, protected, and role-guarded route tree
        │   ├── ProtectedRoute.jsx     # Authentication guard
        │   └── RoleRoute.jsx          # Role-based route guard
        ├── services/
        │   ├── api.js                 # Axios instance with withCredentials: true
        │   └── authService.js         # Auth API methods
        └── utils/
```

---

## 5. MongoDB Configuration

You can run CareerMatch with either **Local MongoDB** or **MongoDB Atlas**:

### Option A: Local MongoDB
1. Install and start MongoDB Community Server locally (default port `27017`).
2. Set `MONGO_URI=mongodb://127.0.0.1:27017/careermatch` in `backend/.env`.

### Option B: MongoDB Atlas (Cloud)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write access under **Database Access**.
3. Allow your IP (or `0.0.0.0/0` during development/Render hosting) under **Network Access**.
4. Copy the connection string and replace `<username>`, `<password>`, and database name (`careermatch`):
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/careermatch?retryWrites=true&w=majority
   ```
5. Paste it as `MONGO_URI` in `backend/.env`.

---

## 6. Environment Variables

Never commit `.env` files to version control. Template files are provided in both folders.

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Express server port | `5001` |
| `NODE_ENV` | `development` or `production` | `development` |
| `MONGO_URI` | MongoDB local or Atlas connection URI | `mongodb://127.0.0.1:27017/careermatch` |
| `JWT_SECRET` | Strong random secret used to sign JWT tokens | `64_char_random_hex_string` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_URL` | Comma-separated allowed CORS origin(s) for frontend | `http://localhost:5173` |
| `ADMIN_NAME` | Optional default name for `seedAdmin.js` | `CareerMatch Admin` |
| `ADMIN_EMAIL` | Admin email used by `seedAdmin.js` | `admin@careermatch.local` |
| `ADMIN_PASSWORD` | Admin password (min 8 chars) used by `seedAdmin.js` | `StrongAdminPass123!` |

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend base API URL (`/api` uses Vite dev proxy locally) | `/api` |

---

## 7. Installation & Local Setup

### Prerequisites
- **Node.js** v18+ (tested on Node v26.13.1)
- **npm** v9+
- **MongoDB** (Local MongoDB service or MongoDB Atlas account)

### 1. Backend Setup
```bash
cd CareerMatch/backend
npm install
cp .env.example .env
```
Edit `backend/.env` with your `MONGO_URI` and a secure `JWT_SECRET`.

### 2. Frontend Setup
```bash
cd CareerMatch/frontend
npm install
cp .env.example .env
```

---

## 8. Admin Account Setup

Public registration (`POST /api/auth/register`) intentionally blocks `role: "admin"` (`403 Forbidden`). Create an Admin user using the dedicated seed script from `CareerMatch/backend`:

```bash
cd CareerMatch/backend
ADMIN_NAME="CareerMatch Admin" \
ADMIN_EMAIL="admin@careermatch.local" \
ADMIN_PASSWORD="StrongPassword123!" \
node utils/seedAdmin.js
```

You can also set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `backend/.env` and run `node utils/seedAdmin.js`.

---

## 9. Running the Project Locally

Open two terminals:

**Terminal 1 — Start Backend (port 5001):**
```bash
cd CareerMatch/backend
npm run dev
```
Verify the backend is running by visiting `http://localhost:5001/api/health`.

**Terminal 2 — Start Frontend (port 5173):**
```bash
cd CareerMatch/frontend
npm run dev
```
Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:5001`.

---

## 10. API Overview

All responses follow a consistent JSON envelope (`{ success, statusCode, message, data }`).

### Implemented Endpoints (Phases 1–3)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & MongoDB connection health check |
| `GET` | `/api/stats/public` | Public | Live counts of candidates, recruiters, active jobs, applications |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Register `candidate` or `recruiter` & set HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate user & set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Private (`protect`) | Get currently authenticated user |

### Planned Endpoints (Phases 4–10)
- **Users (Phase 4)**: `/api/users/profile`, `/api/users/change-password`
- **Resumes (Phase 5)**: `/api/resumes/upload`, `/api/resumes/my-resume`, `/api/resumes/analyze`, `/api/resumes/correct`, `/api/resumes/:id`
- **Jobs & Matching (Phases 6–7)**: `/api/jobs`, `/api/jobs/:id`, `/api/jobs/recommended`
- **Applications (Phase 8)**: `/api/applications`, `/api/applications/my-applications`, `/api/applications/:id/withdraw`
- **Recruiter (Phase 9)**: `/api/recruiter/dashboard`, `/api/recruiter/jobs`, `/api/recruiter/jobs/:id/applicants`, `/api/recruiter/applications/:id/status`
- **Admin & Analytics (Phase 10)**: `/api/admin/dashboard`, `/api/admin/users`, `/api/admin/jobs`, `/api/admin/applications`, `/api/recruiter/analytics`

---

## 11. Testing Instructions

### Build Check (Frontend)
```bash
cd CareerMatch/frontend
npm run build
```

### Manual API Checks (Backend)
With the backend running on port `5001`:
```bash
# 1. Health check
curl http://localhost:5001/api/health

# 2. Public platform stats
curl http://localhost:5001/api/stats/public

# 3. Register a candidate (stores HTTP-only cookie in cookies.txt)
curl -i -c cookies.txt -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Student","email":"student@example.com","password":"password123","role":"candidate"}'

# 4. Verify authenticated session
curl -b cookies.txt http://localhost:5001/api/auth/me

# 5. Logout
curl -i -b cookies.txt -X POST http://localhost:5001/api/auth/logout
```

---

## 12. Deployment Instructions (Vercel & Render)

### Backend on Render
1. Push the `CareerMatch` repository to GitHub.
2. Create a new **Web Service** on Render pointing to `CareerMatch/backend` as the Root Directory.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Add Environment Variables:
   - `NODE_ENV=production`
   - `PORT=5001`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-vercel-domain>.vercel.app`

### Frontend on Vercel
1. Import the same repository into Vercel and set Root Directory to `CareerMatch/frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Add Environment Variable:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com/api`
4. Update `CLIENT_URL` in Render to match your exact Vercel deployment URL so cross-origin HTTP-only cookies (`SameSite=None; Secure`) work cleanly.

---

## 13. Future Scope

- OCR support (e.g., Tesseract.js) for scanned/image-based PDF resumes.
- Modular semantic/NLP embeddings layered onto `services/jobMatching.js`.
- Email notifications for interview scheduling and application status changes.
- Automated unit & end-to-end test suites (Jest / Supertest / Playwright).
