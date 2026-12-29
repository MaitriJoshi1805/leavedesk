const bcrypt = require('bcryptjs');
const prisma = require('../utils/prisma');
const { AppError, asyncHandler } = require('../utils/errors');
const { USER_PUBLIC_SELECT, parseDateOnly } = require('../utils/dateUtils');
const { generateEmployeeCode, getPagination, buildPaginationMeta, logActivity } = require('../utils/helpers');

const getEmployees = asyncHandler(async (req, res) => {
  const { search, departmentId, role, status } = req.query;
  const { page, limit, skip } = getPagination(req.query, 10, 100);

  const where = {};

  // Managers can only list employees within their own department
  if (req.user.role === 'MANAGER') {
    where.departmentId = req.user.departmentId;
  } else if (departmentId) {
    where.departmentId = departmentId;
  }

  if (role && ['EMPLOYEE', 'MANAGER', 'HR_ADMIN'].includes(role)) {
    where.role = role;
  }

  if (status === 'active') where.isActive = true;
  if (status === 'inactive') where.isActive = false;

  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { fullName: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { employeeCode: { contains: q, mode: 'insensitive' } },
      { designation: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [total, employees] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: USER_PUBLIC_SELECT,
      orderBy: [{ createdAt: 'desc' }],
      skip,
      take: limit,
    }),
  ]);

  return res.status(200).json({
    success: true,
    data: employees,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

const getEmployeeById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const year = parseInt(req.query.year, 10) || new Date().getUTCFullYear();

  const employee = await prisma.user.findUnique({
    where: { id },
    select: {
      ...USER_PUBLIC_SELECT,
      leaveBalances: {
        where: { year },
        include: {
          leaveCategory: {
            select: { id: true, name: true, code: true, isPaid: true, isActive: true },
          },
        },
        orderBy: { leaveCategory: { name: 'asc' } },
      },
      leaveRequests: {
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          leaveCategory: { select: { id: true, name: true, code: true } },
          reviewedBy: { select: { id: true, fullName: true } },
        },
      },
    },
  });

  if (!employee) {
    throw new AppError('Employee not found.', 404);
  }

  if (req.user.role === 'MANAGER' && employee.departmentId !== req.user.departmentId) {
    throw new AppError('You can only view employees in your assigned department.', 403);
  }

  if (req.user.role === 'EMPLOYEE' && employee.id !== req.user.id) {
    throw new AppError('You do not have permission to view this employee profile.', 403);
  }

  return res.status(200).json({
    success: true,
    data: employee,
  });
});

const createEmployee = asyncHandler(async (req, res) => {
  const { fullName, email, password, departmentId, designation, role, joiningDate, isActive, employeeCode } = req.body;

  const existingEmail = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existingEmail) {
    throw new AppError('An employee with this email address already exists.', 409);
  }

  const department = await prisma.department.findUnique({ where: { id: departmentId } });
  if (!department) {
    throw new AppError('Selected department does not exist.', 400);
  }

  const parsedJoiningDate = parseDateOnly(joiningDate);
  if (!parsedJoiningDate) {
    throw new AppError('Invalid joining date.', 400);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const currentYear = new Date().getUTCFullYear();

  const created = await prisma.$transaction(async (tx) => {
    const code = employeeCode || (await generateEmployeeCode(tx));

    const user = await tx.user.create({
      data: {
        employeeCode: code,
        fullName,
        email: email.toLowerCase(),
        passwordHash,
        departmentId,
        designation,
        role,
        joiningDate: parsedJoiningDate,
        isActive: isActive !== undefined ? isActive : true,
      },
      select: USER_PUBLIC_SELECT,
    });

    // Automatically initialize leave balances for all active categories for the current year
    const activeCategories = await tx.leaveCategory.findMany({
      where: { isActive: true },
    });

    if (activeCategories.length > 0) {
      await tx.leaveBalance.createMany({
        data: activeCategories.map((cat) => ({
          employeeId: user.id,
          leaveCategoryId: cat.id,
          totalAllocatedDays: cat.annualAllowance,
          usedDays: 0,
          remainingDays: cat.annualAllowance,
          year: currentYear,
        })),
        skipDuplicates: true,
      });
    }

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'EMPLOYEE_CREATED',
      entityType: 'USER',
      entityId: user.id,
      description: `${req.user.fullName} added employee ${user.fullName} (${user.employeeCode}) to ${department.name}.`,
    });

    return user;
  });

  return res.status(201).json({
    success: true,
    message: 'Employee created successfully with default leave balances.',
    data: created,
  });
});

const updateEmployee = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { employeeCode, fullName, email, password, departmentId, designation, role, joiningDate, isActive } = req.body;

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Employee not found.', 404);
  }

  if (email && email.toLowerCase() !== existing.email) {
    const emailConflict = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (emailConflict) {
      throw new AppError('Another employee is already using this email address.', 409);
    }
  }

  if (departmentId) {
    const dept = await prisma.department.findUnique({ where: { id: departmentId } });
    if (!dept) throw new AppError('Selected department does not exist.', 400);
  }

  const data = {};
  if (employeeCode !== undefined) data.employeeCode = employeeCode;
  if (fullName !== undefined) data.fullName = fullName;
  if (email !== undefined) data.email = email.toLowerCase();
  if (departmentId !== undefined) data.departmentId = departmentId;
  if (designation !== undefined) data.designation = designation;
  if (role !== undefined) data.role = role;
  if (isActive !== undefined) data.isActive = isActive;
  if (joiningDate !== undefined) {
    const parsed = parseDateOnly(joiningDate);
    if (!parsed) throw new AppError('Invalid joining date.', 400);
    data.joiningDate = parsed;
  }
  if (password && password.length >= 8) {
    data.passwordHash = await bcrypt.hash(password, 10);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id },
      data,
      select: USER_PUBLIC_SELECT,
    });

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'EMPLOYEE_UPDATED',
      entityType: 'USER',
      entityId: user.id,
      description: `${req.user.fullName} updated employee details for ${user.fullName} (${user.employeeCode}).`,
    });

    return user;
  });

  return res.status(200).json({
    success: true,
    message: 'Employee updated successfully.',
    data: updated,
  });
});

const updateEmployeeStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  if (id === req.user.id && !isActive) {
    throw new AppError('You cannot deactivate your own HR Admin account.', 400);
  }

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Employee not found.', 404);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id },
      data: { isActive },
      select: USER_PUBLIC_SELECT,
    });

    await logActivity(tx, {
      actorId: req.user.id,
      action: isActive ? 'EMPLOYEE_ACTIVATED' : 'EMPLOYEE_DEACTIVATED',
      entityType: 'USER',
      entityId: user.id,
      description: `${req.user.fullName} ${isActive ? 'activated' : 'deactivated'} account for ${user.fullName}.`,
    });

    return user;
  });

  return res.status(200).json({
    success: true,
    message: `Employee account ${isActive ? 'activated' : 'deactivated'} successfully.`,
    data: updated,
  });
});

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  updateEmployeeStatus,
};
