const prisma = require('../utils/prisma');
const { AppError, asyncHandler } = require('../utils/errors');
const { logActivity } = require('../utils/helpers');

const getDepartments = asyncHandler(async (req, res) => {
  const departments = await prisma.department.findMany({
    include: {
      _count: {
        select: { employees: true },
      },
      employees: {
        where: { role: 'MANAGER', isActive: true },
        select: { id: true, fullName: true, email: true, designation: true },
        take: 3,
      },
    },
    orderBy: { name: 'asc' },
  });

  return res.status(200).json({
    success: true,
    data: departments,
  });
});

const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, description } = req.body;

  const existing = await prisma.department.findFirst({
    where: { OR: [{ name: { equals: name, mode: 'insensitive' } }, { code }] },
  });
  if (existing) {
    throw new AppError('A department with this name or code already exists.', 409);
  }

  const department = await prisma.$transaction(async (tx) => {
    const dept = await tx.department.create({
      data: { name, code, description: description || null },
      include: { _count: { select: { employees: true } } },
    });

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'DEPARTMENT_CREATED',
      entityType: 'DEPARTMENT',
      entityId: dept.id,
      description: `${req.user.fullName} created department ${dept.name} (${dept.code}).`,
    });

    return dept;
  });

  return res.status(201).json({
    success: true,
    message: 'Department created successfully.',
    data: department,
  });
});

const updateDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, code, description, isActive } = req.body;

  const existing = await prisma.department.findUnique({ where: { id } });
  if (!existing) throw new AppError('Department not found.', 404);

  const department = await prisma.department.update({
    where: { id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(code !== undefined ? { code } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
    },
    include: { _count: { select: { employees: true } } },
  });

  return res.status(200).json({
    success: true,
    message: 'Department updated successfully.',
    data: department,
  });
});

module.exports = {
  getDepartments,
  createDepartment,
  updateDepartment,
};
