# AI Tools Usage Note — LeaveDesk

**Project:** LeaveDesk — HRMS Leave Management System  
**Assignment:** TRANSFORM Solutions (P) Limited (Full Stack Product & Automation Engineer)

## How AI Assistance Was Used

In line with the assignment guidelines (*"You may use search and AI. Verify anything important."*), AI tools (Google Antigravity) were used as a development assistant alongside my own review, configuration, and customization:

1. **Architecture & Database Planning:** Helping structure the normalized 7-table PostgreSQL schema (`departments`, `users`, `leave_categories`, `leave_balances`, `leave_requests`, `notifications`, `activity_logs`), Prisma ORM relations, SQL `CHECK` constraints, and transaction patterns to avoid double approvals and negative balances.
2. **Code Scaffolding & UI Implementation:** Assisting with Express.js REST API routes, controllers, Zod validation schemas, JWT/bcrypt authentication, React + Vite + Tailwind CSS pages, reusable UI components, and Recharts dashboards.
3. **Debugging & Deployment Setup:** Resolving Tailwind CSS build config behavior, Prisma generation on Node.js 24/Vercel, re-seed upsert logic by `employeeCode`, Neon PostgreSQL migration/seeding, and Vercel multi-service `vercel.json` configuration.
4. **Documentation Drafting:** Drafting and formatting the Database Schema Explanation PDF, SRS PDF, Local Setup Guide PDF, API Documentation, Submission Summary Sheet, and README.

All code, environment variables, GitHub repository setup, Neon PostgreSQL database setup, and Vercel production deployment were configured under my own accounts with secrets excluded from Git.

## Verification Status

- **Completed & Verified:**
  - Backend unit tests (`npm test` — 3/3 passed for date parsing, weekend-excluded business days, and overlap detection).
  - Frontend production build (`vite build` — succeeded with compiled Tailwind CSS).
  - **Neon PostgreSQL (Singapore):** All migrations (`20261229000000_init`) applied and seeded (`4` departments, `11` users, `4` leave categories, `44` leave balances, `12` leave requests, `5` notifications, `7` activity logs).
  - **Live Vercel Production Deployment (`https://leavedesk-zjjx.vercel.app`):**
    - `GET /api/health` → `200 OK` (`{"success":true,"service":"LeaveDesk API","status":"ok"}`).
    - `POST /api/auth/login` (`maitri.joshi@leavedesk.com` / `Maitri@1805`) → `200 OK` (`Maitri Joshi`, `HR_ADMIN`).
    - `GET /api/dashboard` (authenticated) → `200 OK` (`11` employees, `4` departments, `5` pending, `5` approved, `2` rejected, `1` on leave today).
    - `GET /api/employees` (unauthenticated) → `401 Unauthorized`.
- **Demo Screen Recording:** Completed and shared via Google Drive (`https://drive.google.com/file/d/1nnH7NqdLA7ctFLHSj5c7MT0gd8s62L_q/view?usp=sharing`).
