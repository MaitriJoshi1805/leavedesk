const prisma = require('../utils/prisma');
const { AppError, asyncHandler } = require('../utils/errors');
const { logActivity, createNotification, getPagination, buildPaginationMeta } = require('../utils/helpers');

function formatBalance(b) {
  return {
    ...b,
    totalAllocatedDays: Number(b.totalAllocatedDays),
    usedDays: Number(b.usedDays),
    remainingDays: Number(b.remainingDays),
  };
}

const getLeaveBalances = asyncHandler(async (req, res) => {
  const year = parseInt(req.query.year, 10) || new Date().getUTCFullYear();
  const { employeeId, departmentId, leaveCategoryId, search } = req.query;
  const { page, limit, skip } = getPagination(req.query, 20, 100);

  const where = { year };

  if (req.user.role === 'EMPLOYEE') {
    where.employeeId = req.user.id;
  } else if (req.user.role === 'MANAGER') {
    where.employee = { departmentId: req.user.departmentId };
  } else if (departmentId) {
    where.employee = { ...(where.employee || {}), departmentId };
  }

  if (employeeId && req.user.role !== 'EMPLOYEE') {
    where.employeeId = employeeId;
  }

  if (leaveCategoryId) {
    where.leaveCategoryId = leaveCategoryId;
  }

  if (search && search.trim()) {
    const q = search.trim();
    where.employee = {
      ...(where.employee || {}),
      OR: [
        { fullName: { contains: q, mode: 'insensitive' } },
        { employeeCode: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ],
    };
  }

  const [total, balances] = await Promise.all([
    prisma.leaveBalance.count({ where }),
    prisma.leaveBalance.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            email: true,
            designation: true,
            department: { select: { id: true, name: true, code: true } },
          },
        },
        leaveCategory: {
          select: { id: true, name: true, code: true, isPaid: true, isActive: true, annualAllowance: true },
        },
      },
      orderBy: [{ employee: { fullName: 'asc' } }, { leaveCategory: { name: 'asc' } }],
      skip,
      take: limit,
    }),
  ]);

  return res.status(200).json({
    success: true,
    data: balances.map(formatBalance),
    pagination: buildPaginationMeta(total, page, limit),
    year,
  });
});

const getMyLeaveBalances = asyncHandler(async (req, res) => {
  const year = parseInt(req.query.year, 10) || new Date().getUTCFullYear();

  // Ensure user has balance rows for all active categories
  const activeCategories = await prisma.leaveCategory.findMany({ where: { isActive: true } });
  const existing = await prisma.leaveBalance.findMany({
    where: { employeeId: req.user.id, year },
    select: { leaveCategoryId: true },
  });
  const existingIds = new Set(existing.map((e) => e.leaveCategoryId));
  const missing = activeCategories.filter((c) => !existingIds.has(c.id));

  if (missing.length > 0) {
    await prisma.leaveBalance.createMany({
      data: missing.map((cat) => ({
        employeeId: req.user.id,
        leaveCategoryId: cat.id,
        totalAllocatedDays: cat.annualAllowance,
        usedDays: 0,
        remainingDays: cat.annualAllowance,
        year,
      })),
      skipDuplicates: true,
    });
  }

  const balances = await prisma.leaveBalance.findMany({
    where: { employeeId: req.user.id, year },
    include: {
      leaveCategory: {
        select: { id: true, name: true, code: true, description: true, isPaid: true, isActive: true, annualAllowance: true },
      },
    },
    orderBy: { leaveCategory: { name: 'asc' } },
  });

  return res.status(200).json({
    success: true,
    data: balances.map(formatBalance),
    year,
  });
});

const updateLeaveBalance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { totalAllocatedDays, usedDays, reason } = req.body;

  const existing = await prisma.leaveBalance.findUnique({
    where: { id },
    include: {
      employee: { select: { id: true, fullName: true } },
      leaveCategory: { select: { id: true, name: true, code: true } },
    },
  });

  if (!existing) throw new AppError('Leave balance record not found.', 404);

  const nextUsed = usedDays !== undefined ? Number(usedDays) : Number(existing.usedDays);
  const nextTotal = Number(totalAllocatedDays);
  const nextRemaining = Number((nextTotal - nextUsed).toFixed(1));

  if (nextRemaining < 0) {
    throw new AppError(
      `Invalid adjustment: Remaining balance cannot be negative (Allocated: ${nextTotal}, Used: ${nextUsed}).`,
      400
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const balance = await tx.leaveBalance.update({
      where: { id },
      data: {
        totalAllocatedDays: nextTotal,
        usedDays: nextUsed,
        remainingDays: nextRemaining,
      },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            department: { select: { id: true, name: true, code: true } },
          },
        },
        leaveCategory: {
          select: { id: true, name: true, code: true, isPaid: true },
        },
      },
    });

    await createNotification(tx, {
      userId: existing.employeeId,
      title: 'Leave Balance Updated',
      message: `Your ${existing.leaveCategory.name} (${existing.year}) balance was updated to ${nextTotal} allocated days (${nextRemaining} remaining).`,
      type: 'BALANCE_UPDATED',
      entityType: 'LEAVE_BALANCE',
      entityId: balance.id,
    });

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'BALANCE_ADJUSTED',
      entityType: 'LEAVE_BALANCE',
      entityId: balance.id,
      description: `${req.user.fullName} adjusted ${existing.employee.fullName}'s ${existing.leaveCategory.code} (${existing.year}) allocation to ${nextTotal} days${reason ? ` — ${reason}` : ''}.`,
      metadata: {
        previousAllocated: Number(existing.totalAllocatedDays),
        newAllocated: nextTotal,
        previousUsed: Number(existing.usedDays),
        newUsed: nextUsed,
        newRemaining: nextRemaining,
        reason: reason || null,
      },
    });

    return balance;
  });

  return res.status(200).json({
    success: true,
    message: 'Leave balance updated successfully.',
    data: formatBalance(updated),
  });
});

module.exports = {
  getLeaveBalances,
  getMyLeaveBalances,
  updateLeaveBalance,
};
