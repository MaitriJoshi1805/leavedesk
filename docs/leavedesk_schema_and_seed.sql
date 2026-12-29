-- LeaveDesk HRMS Leave Management System
-- PostgreSQL DDL Schema (Matches Prisma migration 20261229000000_init)
-- Note: For seeded demo accounts with bcrypt password hashes, run:
--   cd backend && node prisma/seed.js

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "Role" AS ENUM ('EMPLOYEE', 'MANAGER', 'HR_ADMIN');
CREATE TYPE "LeaveStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
CREATE TYPE "NotificationType" AS ENUM (
    'REQUEST_SUBMITTED',
    'REQUEST_APPROVED',
    'REQUEST_REJECTED',
    'REQUEST_CANCELLED',
    'BALANCE_UPDATED',
    'SYSTEM'
);

CREATE TABLE "departments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "departments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "employee_code" VARCHAR(30) NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "department_id" UUID NOT NULL,
    "designation" VARCHAR(100) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'EMPLOYEE',
    "joining_date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "users_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "leave_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(80) NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "description" VARCHAR(255),
    "annual_allowance" INTEGER NOT NULL,
    "is_paid" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "leave_categories_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "leave_categories_allowance_non_negative" CHECK ("annual_allowance" >= 0)
);

CREATE TABLE "leave_balances" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "employee_id" UUID NOT NULL,
    "leave_category_id" UUID NOT NULL,
    "total_allocated_days" DECIMAL(5,1) NOT NULL,
    "used_days" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "remaining_days" DECIMAL(5,1) NOT NULL,
    "year" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "leave_balances_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "leave_balances_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "leave_balances_leave_category_id_fkey" FOREIGN KEY ("leave_category_id") REFERENCES "leave_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "leave_balances_allocated_non_negative" CHECK ("total_allocated_days" >= 0),
    CONSTRAINT "leave_balances_used_non_negative" CHECK ("used_days" >= 0),
    CONSTRAINT "leave_balances_remaining_non_negative" CHECK ("remaining_days" >= 0),
    CONSTRAINT "leave_balances_consistency" CHECK ("remaining_days" = "total_allocated_days" - "used_days")
);

CREATE TABLE "leave_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_code" VARCHAR(30) NOT NULL,
    "employee_id" UUID NOT NULL,
    "leave_category_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "number_of_days" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "LeaveStatus" NOT NULL DEFAULT 'PENDING',
    "manager_remark" TEXT,
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "leave_requests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "leave_requests_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "leave_requests_leave_category_id_fkey" FOREIGN KEY ("leave_category_id") REFERENCES "leave_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "leave_requests_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "leave_requests_date_range" CHECK ("start_date" <= "end_date"),
    CONSTRAINT "leave_requests_positive_days" CHECK ("number_of_days" > 0)
);

CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "message" VARCHAR(500) NOT NULL,
    "type" "NotificationType" NOT NULL DEFAULT 'SYSTEM',
    "entity_type" VARCHAR(50),
    "entity_id" UUID,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "activity_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_id" UUID,
    "action" VARCHAR(80) NOT NULL,
    "entity_type" VARCHAR(50) NOT NULL,
    "entity_id" UUID,
    "description" VARCHAR(500) NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "activity_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- Unique Constraints & Indexes
CREATE UNIQUE INDEX "departments_name_key" ON "departments"("name");
CREATE UNIQUE INDEX "departments_code_key" ON "departments"("code");
CREATE INDEX "departments_is_active_idx" ON "departments"("is_active");

CREATE UNIQUE INDEX "users_employee_code_key" ON "users"("employee_code");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_department_id_idx" ON "users"("department_id");
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE INDEX "users_is_active_idx" ON "users"("is_active");

CREATE UNIQUE INDEX "leave_categories_name_key" ON "leave_categories"("name");
CREATE UNIQUE INDEX "leave_categories_code_key" ON "leave_categories"("code");
CREATE INDEX "leave_categories_is_active_idx" ON "leave_categories"("is_active");

CREATE UNIQUE INDEX "leave_balances_employee_id_leave_category_id_year_key" ON "leave_balances"("employee_id", "leave_category_id", "year");
CREATE INDEX "leave_balances_employee_id_year_idx" ON "leave_balances"("employee_id", "year");
CREATE INDEX "leave_balances_leave_category_id_idx" ON "leave_balances"("leave_category_id");

CREATE UNIQUE INDEX "leave_requests_request_code_key" ON "leave_requests"("request_code");
CREATE INDEX "leave_requests_employee_id_idx" ON "leave_requests"("employee_id");
CREATE INDEX "leave_requests_leave_category_id_idx" ON "leave_requests"("leave_category_id");
CREATE INDEX "leave_requests_status_idx" ON "leave_requests"("status");
CREATE INDEX "leave_requests_start_date_end_date_idx" ON "leave_requests"("start_date", "end_date");
CREATE INDEX "leave_requests_created_at_idx" ON "leave_requests"("created_at");

CREATE INDEX "notifications_user_id_is_read_idx" ON "notifications"("user_id", "is_read");
CREATE INDEX "notifications_created_at_idx" ON "notifications"("created_at");

CREATE INDEX "activity_logs_entity_type_entity_id_idx" ON "activity_logs"("entity_type", "entity_id");
CREATE INDEX "activity_logs_actor_id_idx" ON "activity_logs"("actor_id");
CREATE INDEX "activity_logs_created_at_idx" ON "activity_logs"("created_at");

-- Reference Master Data (Departments & Leave Categories)
INSERT INTO "departments" ("name", "code", "description") VALUES
  ('Engineering', 'ENG', 'Product engineering, QA, and cloud infrastructure.'),
  ('Human Resources', 'HR', 'Talent acquisition, people operations, and compliance.'),
  ('Operations', 'OPS', 'Client delivery, project coordination, and business operations.'),
  ('Finance & Accounts', 'FIN', 'Payroll, budgeting, billing, and statutory audits.')
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "leave_categories" ("name", "code", "description", "annual_allowance", "is_paid") VALUES
  ('Casual Leave', 'CL', 'Short-term leave for personal errands, family functions, or planned breaks.', 12, true),
  ('Sick Leave', 'SL', 'Medical leave for illness, recovery, or health appointments.', 10, true),
  ('Earned Leave', 'EL', 'Privilege leave accrued for vacations and extended time off.', 15, true),
  ('Leave Without Pay', 'LWP', 'Unpaid leave approved when paid leave allowances are exhausted.', 30, false)
ON CONFLICT ("code") DO NOTHING;
