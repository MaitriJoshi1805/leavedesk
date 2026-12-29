# AI Tools Usage Note — LeaveDesk

**Project:** LeaveDesk — HRMS Leave Management System  
**Assignment:** TRANSFORM Solutions (P) Limited (Full Stack Product & Automation Engineer)

## How AI Assistance Was Used

In line with the assignment guidelines (*"You may use search and AI. Verify anything important."*), AI tools (Google Antigravity) were used as a development assistant alongside my own review, configuration, and customization:

1. **Architecture & Database Planning:** Helping structure the normalized 7-table PostgreSQL schema (`departments`, `users`, `leave_categories`, `leave_balances`, `leave_requests`, `notifications`, `activity_logs`), Prisma ORM relations, SQL `CHECK` constraints, and transaction patterns to avoid double approvals and negative balances.
2. **Code Scaffolding & UI Implementation:** Assisting with Express.js REST API routes, controllers, Zod validation schemas, JWT/bcrypt authentication, React + Vite + Tailwind CSS pages, reusable UI components, and Recharts dashboards.
3. **Debugging & Build Checks:** Diagnosing Tailwind CSS build path behavior, npm install-script warnings with Prisma on Node.js 24, and updating the database seed logic to match on `employeeCode` cleanly during re-seeds.
4. **Documentation Drafting:** Drafting and formatting the Database Schema Explanation PDF, SRS PDF, Local Setup Guide PDF, API Documentation, and README.

All code, configuration, and environment setup (including PostgreSQL connection setup and custom HR Admin account configuration) were reviewed and kept under version control without exposing secrets.

## Verification Status

- **Completed:**
  - Backend unit tests for date parsing, weekend-excluded business days, and overlap detection (`npm test` — 3/3 passed).
  - Backend Express app loading and HTTP smoke tests (`/api/health` 200, protected route 401 guards, invalid login 400 Zod validation, unknown route 404).
  - Frontend production build (`vite build` — succeeded with compiled Tailwind CSS).
  - Live PostgreSQL connection, schema seeding (`npm run prisma:seed`), and record verification (`4` departments, `11` users, `4` leave categories, `44` leave balances, `12` leave requests, `5` notifications, `7` activity logs), including bcrypt password verification for HR Admin (`maitri.joshi@leavedesk.com`).
- **Pending Manual Steps:**
  - Full interactive browser QA walkthrough across all roles and edge cases, GitHub repository push, Vercel deployment, and demo screen recording.
