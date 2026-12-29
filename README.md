# LeaveDesk — HRMS Leave Management System

A full-stack, production-ready HRMS Leave Request Management web application built for **TRANSFORM Solutions (P) Limited** (Full Stack Product & Automation Engineer technical assignment).

LeaveDesk replaces fragmented email threads and spreadsheets with a centralized, role-based platform where employees submit leave requests, track real-time balances, and managers/HR administrators review, approve, or reject requests with transactional PostgreSQL integrity.

### Live Deployment & Links
- **Live Application (Vercel):** https://leavedesk-zjjx.vercel.app
- **API Health Check:** https://leavedesk-zjjx.vercel.app/api/health
- **GitHub Repository:** https://github.com/MaitriJoshi1805/leavedesk
- **Demo Screen Recording:** https://drive.google.com/file/d/1nnH7NqdLA7ctFLHSj5c7MT0gd8s62L_q/view?usp=sharing

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript, Tailwind CSS, React Router v6, Axios, React Hook Form, Lucide Icons, Recharts |
| **Backend** | Node.js, Express.js, REST API, JWT Authentication (HttpOnly cookie + Bearer header), bcryptjs, Zod, Helmet, express-rate-limit |
| **Database** | PostgreSQL, Prisma ORM v6 (Neon PostgreSQL compatible) |
| **Deployment** | Vercel (Frontend SPA + Serverless Express API), Neon PostgreSQL |

---

## Project Structure

```text
leavedesk/
├── frontend/                  # React + Vite + Tailwind CSS client
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── components/ui/     # Reusable UI kit (Modal, ConfirmDialog, StatCard, StatusBadge, Pagination, etc.)
│   │   ├── context/           # AuthContext, ToastContext
│   │   ├── layouts/           # AppLayout (dark navy sidebar + responsive topbar)
│   │   ├── pages/             # Role-specific pages & dashboards
│   │   ├── services/          # Axios API client
│   │   └── utils/             # Formatters, business day calc, CSV export
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
├── backend/                   # Express.js REST API + Prisma ORM
│   ├── api/index.js           # Vercel serverless entrypoint
│   ├── prisma/
│   │   ├── schema.prisma      # Normalized 7-table PostgreSQL schema
│   │   ├── migrations/        # Prisma migration SQL (with CHECK constraints)
│   │   └── seed.js            # Idempotent realistic seed script
│   ├── src/
│   │   ├── controllers/       # Auth, Employees, Departments, Categories, Balances, Requests, Dashboard, Notifications
│   │   ├── middleware/        # Auth, RBAC, Zod validation, Rate limiting, Error handler
│   │   ├── routes/            # Express route definitions
│   │   ├── utils/             # Prisma client, JWT, dateUtils, helpers, unit tests
│   │   ├── validators/        # Zod input schemas
│   │   ├── app.js             # Express app export
│   │   └── server.js          # Local server starter
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
├── docs/
│   ├── Database_Schema_Explanation.pdf
│   ├── Software_Requirements_Specification.pdf
│   ├── Local_Setup_Guide.pdf
│   ├── API_Documentation.md
│   ├── AI_Usage_Note.md
│   └── leavedesk_schema_and_seed.sql
├── docker-compose.yml         # Optional one-command local PostgreSQL 16
├── vercel.json                # Monorepo Vercel routing config
├── .env.example
├── .gitignore
└── README.md
```

---

## Sample Local Testing Credentials

After running the database seed (`npm run prisma:seed` inside `backend/`), the following accounts are available for local evaluation. **Never use default demo passwords in production.**

| Role | Name | Department | Email | Password |
| --- | --- | --- | --- | --- |
| **HR Admin** | Maitri Joshi | Human Resources | `maitri.joshi@leavedesk.com` | `Maitri@1805` |
| **Manager** | Rohan Mehta | Engineering | `rohan.mehta@leavedesk.com` | `LeaveDesk@2026` |
| **Manager** | Priya Nair | Operations | `priya.nair@leavedesk.com` | `LeaveDesk@2026` |
| **Employee** | Aarav Patel | Engineering | `aarav.patel@leavedesk.com` | `LeaveDesk@2026` |
| **Employee** | Neha Verma | Engineering | `neha.verma@leavedesk.com` | `LeaveDesk@2026` |
| **Employee** | Karan Desai | Operations | `karan.desai@leavedesk.com` | `LeaveDesk@2026` |

> Tip: You can override the seeded password using `SEED_DEFAULT_PASSWORD` before running `seed.js`.

---

## Quick Start (Local Development)

### 1. Database Setup (Choose One)

- **Option A — Neon PostgreSQL (Recommended for Cloud/Deployment):**
  1. Create a free project at [https://neon.tech](https://neon.tech).
  2. Copy the PostgreSQL connection string (`postgresql://...sslmode=require`).

- **Option B — Docker Compose (Local PostgreSQL 16):**
  ```powershell
  docker compose up -d
  ```
  Connection string: `postgresql://postgres:postgres@localhost:5432/leavedesk?schema=public`

### 2. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env` and update `DATABASE_URL` and `JWT_SECRET`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/leavedesk?sslmode=require"
JWT_SECRET="replace-with-a-strong-random-64-character-secret-key"
JWT_EXPIRES_IN="7d"
FRONTEND_URL="http://localhost:5173"
PORT=5000
NODE_ENV="development"
```

Optionally copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL="http://localhost:5000/api"`). During local dev, Vite also proxies `/api` directly to `http://localhost:5000`.

### 3. Backend Setup & Run

```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

Verify health: `http://localhost:5000/api/health`

### 4. Frontend Setup & Run

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Key Features & Business Rules

- **Strict Role-Based Access Control:** `EMPLOYEE`, `MANAGER` (scoped to assigned department), and `HR_ADMIN` (organization-wide).
- **Weekend-Excluded Duration:** Automatically excludes Saturdays and Sundays from leave day calculations on both client and server.
- **No Past Dates / No Overlaps:** Blocks past start dates and overlapping `PENDING` or `APPROVED` requests.
- **Transactional Approvals:** Uses `prisma.$transaction` with atomic conditional status transitions (`status: 'PENDING'`) and balance checks (`remainingDays >= numberOfDays`) to prevent double approvals, race conditions, and negative balances.
- **PostgreSQL Integrity:** Enforced via foreign keys, unique constraints (`(employee_id, leave_category_id, year)`), indexes, and SQL `CHECK` constraints.
- **Safe Category Deletion:** Categories referenced by existing leave requests cannot be deleted (only deactivated).
- **Real-Time Notifications & Audit Trail:** Automatic status-change notifications and `activity_logs` entries.
- **CSV Export:** Export leave requests and department-wise analytics reports directly from the UI.

---

## Deployment Guide (Vercel + Neon PostgreSQL)

1. **Provision Neon PostgreSQL** and run migrations + seed against the Neon `DATABASE_URL`:
   ```powershell
   cd backend
   $env:DATABASE_URL="YOUR_NEON_CONNECTION_STRING"
   npx prisma migrate deploy
   npm run prisma:seed
   ```
2. **Push the repository to GitHub** (ensure `.env` is ignored and never committed).
3. **Deploy Backend on Vercel:**
   - Import the repo in Vercel and set **Root Directory** to `backend`.
   - Set environment variables: `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL` (your deployed frontend URL), `NODE_ENV=production`.
   - Vercel automatically routes `/api/*` through `api/index.js` using `backend/vercel.json`.
4. **Deploy Frontend on Vercel:**
   - Import the same repo as a second Vercel project and set **Root Directory** to `frontend`.
   - Framework Preset: `Vite`. Build Command: `npm run build`. Output Directory: `dist`.
   - Set environment variable: `VITE_API_URL=https://<your-backend-vercel-domain>/api`.
5. **Update Backend CORS:** Set `FRONTEND_URL` in the backend Vercel project to the live frontend URL and redeploy.

> **Note:** Deployed live on Vercel using the root multi-service `vercel.json` configuration (`frontend` Vite SPA + `backend` Express serverless API) connected to Neon PostgreSQL (`ap-southeast-1`, Singapore).

---

## Running Unit Tests

```powershell
cd backend
npm test
```

See `docs/API_Documentation.md` for full REST endpoint specifications and `docs/Local_Setup_Guide.pdf` for detailed setup instructions.
