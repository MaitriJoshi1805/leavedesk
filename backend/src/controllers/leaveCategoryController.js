const prisma = require('../utils/prisma');
const { AppError, asyncHandler } = require('../utils/errors');
const { logActivity } = require('../utils/helpers');

const getLeaveCategories = asyncHandler(async (req, res) => {
  const { activeOnly } = req.query;
  const where = {};
  if (activeOnly === 'true') where.isActive = true;

  const categories = await prisma.leaveCategory.findMany({
    where,
    include: {
      _count: {
        select: { leaveRequests: true, leaveBalances: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  return res.status(200).json({
    success: true,
    data: categories,
  });
});

const createLeaveCategory = asyncHandler(async (req, res) => {
  const { name, code, description, annualAllowance, isPaid, isActive } = req.body;

  const existing = await prisma.leaveCategory.findFirst({
    where: { OR: [{ name: { equals: name, mode: 'insensitive' } }, { code }] },
  });
  if (existing) {
    throw new AppError('A leave category with this name or code already exists.', 409);
  }

  const currentYear = new Date().getUTCFullYear();

  const category = await prisma.$transaction(async (tx) => {
    const cat = await tx.leaveCategory.create({
      data: {
        name,
        code,
        description: description || null,
        annualAllowance,
        isPaid,
        isActive,
      },
    });

    // Allocate initial balance for active employees for the current year
    const activeEmployees = await tx.user.findMany({
      where: { isActive: true },
      select: { id: true },
    });

    if (activeEmployees.length > 0 && isActive) {
      await tx.leaveBalance.createMany({
        data: activeEmployees.map((emp) => ({
          employeeId: emp.id,
          leaveCategoryId: cat.id,
          totalAllocatedDays: annualAllowance,
          usedDays: 0,
          remainingDays: annualAllowance,
          year: currentYear,
        })),
        skipDuplicates: true,
      });
    }

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'CATEGORY_CREATED',
      entityType: 'LEAVE_CATEGORY',
      entityId: cat.id,
      description: `${req.user.fullName} created leave category ${cat.name} (${cat.code}) with ${annualAllowance} annual days.`,
    });

    return cat;
  });

  return res.status(201).json({
    success: true,
    message: 'Leave category created successfully.',
    data: category,
  });
});

const updateLeaveCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, code, description, annualAllowance, isPaid, isActive } = req.body;

  const existing = await prisma.leaveCategory.findUnique({ where: { id } });
  if (!existing) throw new AppError('Leave category not found.', 404);

  const updated = await prisma.$transaction(async (tx) => {
    const cat = await tx.leaveCategory.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(code !== undefined ? { code } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(annualAllowance !== undefined ? { annualAllowance } : {}),
        ...(isPaid !== undefined ? { isPaid } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
      include: {
        _count: { select: { leaveRequests: true, leaveBalances: true } },
      },
    });

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'CATEGORY_UPDATED',
      entityType: 'LEAVE_CATEGORY',
      entityId: cat.id,
      description: `${req.user.fullName} updated leave category ${cat.name} (${cat.code}).`,
    });

    return cat;
  });

  return res.status(200).json({
    success: true,
    message: 'Leave category updated successfully.',
    data: updated,
  });
});

const deleteLeaveCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const category = await prisma.leaveCategory.findUnique({
    where: { id },
    include: { _count: { select: { leaveRequests: true } } },
  });

  if (!category) throw new AppError('Leave category not found.', 404);

  if (category._count.leaveRequests > 0) {
    throw new AppError(
      'Cannot delete a leave category that is already referenced by leave requests. You can deactivate it instead.',
      400
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.leaveBalance.deleteMany({ where: { leaveCategoryId: id } });
    await tx.leaveCategory.delete({ where: { id } });
    await logActivity(tx, {
      actorId: req.user.id,
      action: 'CATEGORY_DELETED',
      entityType: 'LEAVE_CATEGORY',
      entityId: id,
      description: `${req.user.fullName} deleted leave category ${category.name} (${category.code}).`,
    });
  });

  return res.status(200).json({
    success: true,
    message: 'Leave category deleted successfully.',
  });
});

module.exports = {
  getLeaveCategories,
  createLeaveCategory,
  updateLeaveCategory,
  deleteLeaveCategory,
};
