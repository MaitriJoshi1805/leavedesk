# LeaveDesk REST API Documentation

**Base URL (Local):** `http://localhost:5000/api`  
**Authentication:** JWT passed via `HttpOnly` cookie (`leavedesk_token`) **or** `Authorization: Bearer <token>` header.  
**Response Format:** JSON `{ success: boolean, message?: string, data?: any, pagination?: object }`

---

## Health Check

- **`GET /api/health`** — Public. Returns `{ success: true, service: "LeaveDesk API", status: "ok", timestamp }`.

---

## Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticates user with `{ email, password }`. Sets cookie & returns `{ token, user }`. Never returns `passwordHash`. |
| `POST` | `/api/auth/logout` | Public | Clears authentication cookie. |
| `GET` | `/api/auth/me` | Authenticated | Returns current user profile and `unreadNotifications` count. |
| `PUT` | `/api/auth/profile` | Authenticated | Updates current user's `fullName`. |
| `PUT` | `/api/auth/password` | Authenticated | Changes password (`{ currentPassword, newPassword }`). |

---

## Employees (`/api/employees`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/employees` | `HR_ADMIN`, `MANAGER` | Lists employees with pagination, `search`, `departmentId`, `role`, `status`. Managers are scoped to their own department. |
| `GET` | `/api/employees/:id` | Authenticated (Scoped) | Returns employee details, current year leave balances, and recent requests. |
| `POST` | `/api/employees` | `HR_ADMIN` | Creates employee and initializes annual leave balances for all active categories inside a DB transaction. |
| `PUT` | `/api/employees/:id` | `HR_ADMIN` | Updates employee details (email uniqueness enforced). |
| `PATCH` | `/api/employees/:id/status` | `HR_ADMIN` | Activates or deactivates an employee account (`{ isActive: boolean }`). |

---

## Departments (`/api/departments`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/departments` | Authenticated | Lists all departments with employee counts and assigned managers. |
| `POST` | `/api/departments` | `HR_ADMIN` | Creates a new department (`{ name, code, description? }`). |
| `PUT` | `/api/departments/:id` | `HR_ADMIN` | Updates department fields or active status. |

---

## Leave Categories (`/api/leave-categories`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/leave-categories` | Authenticated | Lists categories (`?activeOnly=true` optional) with request/balance counts. |
| `POST` | `/api/leave-categories` | `HR_ADMIN` | Creates a leave category and initializes current-year balances for active employees. |
| `PUT` | `/api/leave-categories/:id` | `HR_ADMIN` | Updates category name, code, allowance, paid flag, or active status. |
| `DELETE` | `/api/leave-categories/:id` | `HR_ADMIN` | Deletes category **only if not referenced** by any leave request. |

---

## Leave Balances (`/api/leave-balances`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/leave-balances/my` | Authenticated | Returns logged-in user's balances for `?year=YYYY`. |
| `GET` | `/api/leave-balances` | `HR_ADMIN`, `MANAGER` | Lists balances with pagination and filters (`year`, `departmentId`, `leaveCategoryId`, `employeeId`, `search`). |
| `PUT` | `/api/leave-balances/:id` | `HR_ADMIN` | Adjusts `totalAllocatedDays` and optional `usedDays`; prevents negative remaining balance. |

---

## Leave Requests & Approvals (`/api/leave-requests`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/leave-requests` | Authenticated (Scoped) | Lists requests with pagination, `status`, `departmentId`, `leaveCategoryId`, `search`. Employees see own; Managers see department; HR Admin sees all. |
| `GET` | `/api/leave-requests/my` | Authenticated | Lists logged-in employee's own requests. |
| `GET` | `/api/leave-requests/:id` | Authenticated (Scoped) | Full request detail, current balance snapshot, and audit history. |
| `POST` | `/api/leave-requests` | Authenticated | Submits a new leave request. Validates future dates, start ≤ end, weekday count > 0, no overlaps, and sufficient remaining balance (accounting for pending days). |
| `PATCH` | `/api/leave-requests/:id/cancel` | Owner / `HR_ADMIN` | Atomically cancels a `PENDING` request. |
| `PATCH` | `/api/leave-requests/:id/approve` | `MANAGER` (dept), `HR_ADMIN` | Atomically approves a `PENDING` request and deducts leave balance inside `prisma.$transaction`. Blocks self-approval and double approval. |
| `PATCH` | `/api/leave-requests/:id/reject` | `MANAGER` (dept), `HR_ADMIN` | Atomically rejects a `PENDING` request without deducting balance. Saves optional `remark`. |

---

## Dashboard (`/api/dashboard`)

- **`GET /api/dashboard`** — Authenticated. Returns role-specific metrics, balance summaries, employees on leave today, category distributions, department-wise statistics, monthly trend, and recent activities computed live from PostgreSQL.

---

## Notifications & Activity Logs (`/api/notifications`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/notifications` | Authenticated | Lists user's notifications (`?unreadOnly=true` optional) + `unreadCount`. |
| `PATCH` | `/api/notifications/:id/read` | Owner | Marks a notification as read. |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Marks all user notifications as read. |
| `GET` | `/api/notifications/activity-logs` | `HR_ADMIN`, `MANAGER` | Returns paginated system/department activity audit logs. |

---

## Standard HTTP Status Codes

- `200 OK` / `201 Created` — Success
- `400 Bad Request` — Validation or business rule violation (past date, weekend-only, insufficient balance, negative balance)
- `401 Unauthorized` — Missing, invalid, or expired JWT
- `403 Forbidden` — Insufficient role or cross-department/cross-employee access attempt
- `404 Not Found` — Record or endpoint does not exist
- `409 Conflict` — Duplicate email/code, overlapping leave request, or concurrent double approval
- `429 Too Many Requests` — Rate limit triggered on auth/API endpoints
