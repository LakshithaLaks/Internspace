# InternSpace – Secure Internship Management Platform (Task 4)

## Project Overview

**InternSpace** is an end-to-end internship discovery and management platform built with a multi-page **HTML5/CSS3/JavaScript** frontend, a **Node.js + Express.js** REST API backend, and a **Supabase PostgreSQL** database.

It supports the complete internship lifecycle:
**Internship Search & Filtering → Student Registration/Login → Validated Application → Automatic PDF Offer Letter → Five Domain-Based Sequential Tasks (Remote) / Office Attendance (Offline) → Administrator Review & Approval → Automatic PDF Completion Certificate.**

---

## Technologies Used

- **Frontend:** HTML5, CSS3 (CSS Variables, Light/Dark Mode), Vanilla JavaScript (deployed on **Vercel**)
- **Backend:** Node.js, Express.js (deployed on **Render**)
- **Database:** Supabase PostgreSQL (`pg` connection pool)
- **Authentication & Security:** `bcryptjs`, `jsonwebtoken`, `helmet`, `express-rate-limit`, parameterized SQL queries
- **PDF Generation:** `pdfkit` (free, local server-side PDF generation for Offer Letters & Certificates)
- **Testing:** Node.js built-in test runner (`node --test`), Postman

---

## Project Structure

```text
InternSpace/
├── frontend/
│   ├── index.html                  # Homepage (Hero, featured live internships, 12 domains)
│   ├── internships.html            # Explore Internships (search, filters, sorting)
│   ├── internship-details.html     # Internship specifications & 5 domain tasks
│   ├── apply.html                  # Protected application form & Offer Letter download
│   ├── signup.html                 # Student registration (8 mandatory fields + preferences)
│   ├── signin.html                 # Sign In & session preservation
│   ├── dashboard.html              # Student dashboard (8 dynamic stats, tasks, PDFs)
│   ├── profile.html                # Edit profile & independent duration preferences
│   ├── admin.html                  # Role-protected Administrator Control Panel
│   ├── about.html                  # About InternSpace
│   ├── contact.html                # Contact inquiry form (persisted to PostgreSQL)
│   ├── css/style.css               # Responsive Light/Dark theme system
│   ├── js/
│   │   ├── theme-init.js           # Synchronous theme restoration
│   │   ├── data-catalog.js         # API client, auth session, PDF downloader, domain catalog
│   │   ├── ui.js                   # Navbar auth state, theme toggle, modals, reusable cards
│   │   ├── script.js               # Page controllers
│   │   └── admin.js                # Administrator panel controller
│   └── assets/                     # SVG brand & hero illustrations
├── backend/
│   ├── server.js                   # Express app (Helmet, CORS, rate limiters, routes)
│   ├── database/
│   │   ├── db.js                   # PostgreSQL pool, SSL config, DATE parser
│   │   ├── schema.sql              # Complete Task 4 PostgreSQL schema + RLS
│   │   ├── domainTasks.js          # 5 unique tasks per supported domain
│   │   ├── migrate-task4.js        # Non-destructive Task 4 schema & task migration
│   │   ├── setup-admin.js          # Secure CLI script to create initial admin
│   │   ├── seed.sql                # Sample internship seed SQL
│   │   └── internspace.db          # Preserved SQLite backup
│   ├── middleware/
│   │   ├── auth.js                 # JWT verification, token_version check, requireAdmin
│   │   ├── rateLimiters.js         # Proxy-aware rate limits (general, auth, submissions)
│   │   ├── validators.js           # Client/server validation helpers
│   │   ├── validateInternship.js   # Internship & pagination validators
│   │   └── errorHandler.js         # Safe JSON error handling
│   ├── routes/
│   │   ├── auth.js                 # Register, Login, Logout, Me, Profile
│   │   ├── internships.js          # Search/Filter/CRUD & task listing
│   │   ├── applications.js         # Applications, sequential tasks, PDF downloads
│   │   ├── dashboard.js            # Dynamic student dashboard summary
│   │   ├── admin.js                # Role-protected admin review, attendance, completion
│   │   └── contact.js              # Contact form persistence
│   └── services/
│       └── pdfService.js           # PDFKit Offer Letter & Completion Certificate generator
├── tests/
│   ├── api.test.js                 # Full Task 4 E2E API, PDF & DB tests
│   └── rate-limit.test.js          # HTTP 429 rate-limit verification
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Installation Steps

1. **Clone the repository and open the folder:**
   ```bash
   git clone https://github.com/LakshithaLaks/Internspace.git
   cd Internspace
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```

---

## Environment Variables Required

Create `backend/.env` (never commit `.env` to Git):

```env
DATABASE_URL=your_supabase_postgresql_connection_string
PORT=3000
JWT_SECRET=your_random_secret_at_least_32_characters
CLIENT_URL=https://your-vercel-frontend.vercel.app
ALLOW_VERCEL_PREVIEWS=false
ADMIN_EMAIL=admin@internspace.in
ADMIN_PASSWORD=your_strong_admin_password
ADMIN_NAME=InternSpace Administrator
```

---

## Database Setup & Migrations

1. **Run the non-destructive Task 4 migration:**
   ```bash
   npm run migrate:task4
   ```
   This applies `backend/database/schema.sql`, extends `internships` safely without deleting existing records, enables Row Level Security (RLS) on sensitive tables, and provisions **5 domain-based tasks** for every internship.
2. **Create the initial administrator account securely:**
   Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` (or your shell) and run:
   ```bash
   npm run setup-admin
   ```

---

## API Endpoints

| Group | Method & Path | Access | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET /api/health` | Public | API health check |
| Auth | `POST /api/auth/register` | Public (Rate-limited) | Register student account (`bcrypt` + JWT) |
| Auth | `POST /api/auth/login` | Public (Rate-limited) | Login and receive signed JWT |
| Auth | `POST /api/auth/logout` | Authenticated | Increment `token_version` to revoke JWT |
| Auth | `GET /api/auth/me` | Authenticated | Get current user profile |
| Auth | `PUT /api/auth/profile` | Authenticated | Update student profile & preferences |
| Internships | `GET /api/internships` | Public | Search, filter, sort, and paginate internships |
| Internships | `GET /api/internships/:id` | Public | Get internship details + 5 domain tasks |
| Internships | `POST / PUT / DELETE /api/internships` | Admin Only | Create/update/remove internship listings |
| Applications | `POST /api/applications` | Student (Rate-limited) | Submit application & generate Offer Letter |
| Applications | `GET /api/applications/my` | Authenticated | List user's applications |
| Applications | `GET /api/applications/:id` | Owner / Admin | Get full application, tasks, attendance, docs |
| Applications | `DELETE /api/applications/:id` | Owner / Admin | Soft-withdraw eligible active application |
| Tasks | `POST /api/applications/:id/tasks/:taskNumber/submit` | Owner (Rate-limited) | Submit GitHub and/or deployed URL for unlocked task |
| PDFs | `GET /api/applications/:id/offer-letter/pdf` | Owner / Admin | Download Offer Letter PDF |
| PDFs | `GET /api/applications/:id/certificate/pdf` | Owner / Admin | Download Completion Certificate PDF (only when earned) |
| Dashboard | `GET /api/dashboard/summary` | Authenticated | Real-time stats, profile, tasks, and documents |
| Admin | `GET /api/admin/overview`, `/users`, `/applications`, `/submissions`, `/offer-letters`, `/certificates` | Admin Only | Platform oversight & review queues |
| Admin | `PUT /api/admin/internships/:id/config` | Admin Only | Configure Remote/Offline, dates, availability, office info |
| Admin | `POST /api/admin/submissions/:submissionId/review` | Admin Only | Approve/Reject task, unlock next task, auto-issue certificate |
| Admin | `POST /api/admin/applications/:id/attendance` | Admin Only | Mark Offline attendance |
| Admin | `POST /api/admin/applications/:id/complete-offline` | Admin Only | Confirm Offline completion & auto-issue certificate |
| Contact | `POST /api/contact` | Public (Rate-limited) | Save contact inquiry to PostgreSQL |

---

## Authentication & Security Implementation

- **Password Hashing:** `bcryptjs` with 12 salt rounds; plain-text passwords are never stored or logged.
- **JWT Sessions & Logout:** Signed JWTs (`jsonwebtoken`) carry `sub`, `role`, and `tv` (`token_version`). Calling `POST /api/auth/logout` increments `token_version` in PostgreSQL, immediately invalidating old tokens.
- **Security Headers & Proxy:** `helmet` configured with CSP, `X-Content-Type-Options`, and `app.set("trust proxy", 1)` for Render.
- **Rate Limiting:** `express-rate-limit` protects `/api`, `/api/auth/login`, `/api/auth/register`, `/api/applications`, and `/api/contact` (returning HTTP `429`).
- **CORS:** Restricted to configured local origins and `CLIENT_URL` (your Vercel frontend URL).
- **Database Security:** Strictly parameterized PostgreSQL queries (`$1, $2, ...`) and RLS enabled on sensitive Supabase tables.

---

## Local Execution & Testing Instructions

1. **Start the server locally:**
   ```bash
   npm start
   ```
   Open `http://localhost:3000/index.html`.
2. **Run automated backend, security, PDF, and workflow tests:**
   ```bash
   npm test
   ```

---

## Deployment Instructions (Vercel + Render + Supabase)

1. **Supabase:** Run `npm run migrate:task4` and `npm run setup-admin` against your Supabase `DATABASE_URL`.
2. **Render (Backend):**
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment Variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL=https://<your-app>.vercel.app`.
3. **Vercel (Frontend):**
   - Set Root Directory to `frontend`.
   - Ensure `frontend/js/data-catalog.js` points production requests to your Render backend URL (`https://internspace-pf2l.onrender.com`).
