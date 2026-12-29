const { z } = require('zod');

const uuidSchema = z.string().uuid('Invalid identifier format.');

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
});

const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, 'Department name must be at least 2 characters.').max(100),
  code: z
    .string()
    .trim()
    .min(2, 'Department code must be at least 2 characters.')
    .max(20)
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9_-]/g, '')),
  description: z.string().trim().max(255).optional().nullable(),
});

const updateDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  code: z
    .string()
    .trim()
    .min(2)
    .max(20)
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
    .optional(),
  description: z.string().trim().max(255).optional().nullable(),
  isActive: z.boolean().optional(),
});

const createEmployeeSchema = z.object({
  employeeCode: z.string().trim().min(2).max(30).optional(),
  fullName: z.string().trim().min(2, 'Full name is required.').max(120),
  email: z.string().trim().email('Valid email address is required.').max(150).toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  departmentId: uuidSchema,
  designation: z.string().trim().min(2, 'Designation is required.').max(100),
  role: z.enum(['EMPLOYEE', 'MANAGER', 'HR_ADMIN']).default('EMPLOYEE'),
  joiningDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Joining date must be in YYYY-MM-DD format.'),
  isActive: z.boolean().optional().default(true),
});

const updateEmployeeSchema = z.object({
  employeeCode: z.string().trim().min(2).max(30).optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(150).toLowerCase().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128).optional().or(z.literal('')),
  departmentId: uuidSchema.optional(),
  designation: z.string().trim().min(2).max(100).optional(),
  role: z.enum(['EMPLOYEE', 'MANAGER', 'HR_ADMIN']).optional(),
  joiningDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  isActive: z.boolean().optional(),
});

const updateEmployeeStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive boolean is required.' }),
});

const createLeaveCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required.').max(80),
  code: z
    .string()
    .trim()
    .min(1, 'Category code is required.')
    .max(20)
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9_-]/g, '')),
  description: z.string().trim().max(255).optional().nullable(),
  annualAllowance: z.coerce.number().int().min(0, 'Allowance cannot be negative.').max(365),
  isPaid: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

const updateLeaveCategorySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  code: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
    .optional(),
  description: z.string().trim().max(255).optional().nullable(),
  annualAllowance: z.coerce.number().int().min(0).max(365).optional(),
  isPaid: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

const updateLeaveBalanceSchema = z.object({
  totalAllocatedDays: z.coerce
    .number()
    .min(0, 'Total allocated days cannot be negative.')
    .max(365, 'Allocated days cannot exceed 365.'),
  usedDays: z.coerce
    .number()
    .min(0, 'Used days cannot be negative.')
    .max(365, 'Used days cannot exceed 365.')
    .optional(),
  reason: z.string().trim().max(255).optional(),
});

const createLeaveRequestSchema = z.object({
  leaveCategoryId: uuidSchema,
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD.'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be YYYY-MM-DD.'),
  reason: z.string().trim().min(5, 'Please provide a clear reason (at least 5 characters).').max(1000),
});

const reviewLeaveRequestSchema = z.object({
  remark: z.string().trim().max(1000).optional().nullable(),
});

const rejectLeaveRequestSchema = z.object({
  remark: z.string().trim().max(1000).optional().nullable(),
});

module.exports = {
  uuidSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  createDepartmentSchema,
  updateDepartmentSchema,
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  createLeaveCategorySchema,
  updateLeaveCategorySchema,
  updateLeaveBalanceSchema,
  createLeaveRequestSchema,
  reviewLeaveRequestSchema,
  rejectLeaveRequestSchema,
};
