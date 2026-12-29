const prisma = require('../utils/prisma');
const { AppError, asyncHandler } = require('../utils/errors');
const { parseDateOnly, formatDateOnly, isPastDate, calculateBusinessDays } = require('../utils/dateUtils');
const {
  createNotification,
  logActivity,
  generateRequestCode,
  getPagination,
  buildPaginationMeta,
} = require('../utils/helpers');

const REQUEST_INCLUDE = {
  employee: {
    select: {
      id: true,
      employeeCode: true,
      fullName: true,
      email: true,
      designation: true,
      departmentId: true,
      department: { select: { id: true, name: true, code: true } },
    },
  },
  leaveCategory: {
    select: { id: true, name: true, code: true, isPaid: true },
  },
  reviewedBy: {
    select: { id: true, fullName: true, email: true, role: true, designation: true },
  },
};

const getLeaveRequests = asyncHandler(async (req, res) => {
  const { status, departmentId, leaveCategoryId, search, startDate, endDate } = req.query;
  const { page, limit, skip } = getPagination(req.query, 10, 100);

  const where = {};

  // Strict role-based scoping
  if (req.user.role === 'EMPLOYEE') {
    where.employeeId = req.user.id;
  } else if (req.user.role === 'MANAGER') {
    where.employee = { departmentId: req.user.departmentId };
  } else if (departmentId) {
    where.employee = { ...(where.employee || {}), departmentId };
  }

  if (status && ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].includes(status)) {
    where.status = status;
  }

  if (leaveCategoryId) {
    where.leaveCategoryId = leaveCategoryId;
  }

  if (startDate) {
    const parsedStart = parseDateOnly(startDate);
    if (parsedStart) where.startDate = { gte: parsedStart };
  }

  if (endDate) {
    const parsedEnd = parseDateOnly(endDate);
    if (parsedEnd) where.endDate = { lte: parsedEnd };
  }

  if (search && search.trim()) {
    const q = search.trim();
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { requestCode: { contains: q, mode: 'insensitive' } },
          { reason: { contains: q, mode: 'insensitive' } },
          { employee: { fullName: { contains: q, mode: 'insensitive' } } },
          { employee: { employeeCode: { contains: q, mode: 'insensitive' } } },
        ],
      },
    ];
  }

  const [total, requests] = await Promise.all([
    prisma.leaveRequest.count({ where }),
    prisma.leaveRequest.findMany({
      where,
      include: REQUEST_INCLUDE,
      orderBy: [{ createdAt: 'desc' }],
      skip,
      take: limit,
    }),
  ]);

  return res.status(200).json({
    success: true,
    data: requests,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

const getMyLeaveRequests = asyncHandler(async (req, res) => {
  const { status, leaveCategoryId } = req.query;
  const { page, limit, skip } = getPagination(req.query, 10, 100);

  const where = { employeeId: req.user.id };
  if (status && ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].includes(status)) {
    where.status = status;
  }
  if (leaveCategoryId) {
    where.leaveCategoryId = leaveCategoryId;
  }

  const [total, requests] = await Promise.all([
    prisma.leaveRequest.count({ where }),
    prisma.leaveRequest.findMany({
      where,
      include: REQUEST_INCLUDE,
      orderBy: [{ createdAt: 'desc' }],
      skip,
      take: limit,
    }),
  ]);

  return res.status(200).json({
    success: true,
    data: requests,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

const getLeaveRequestById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const request = await prisma.leaveRequest.findUnique({
    where: { id },
    include: REQUEST_INCLUDE,
  });

  if (!request) {
    throw new AppError('Leave request not found.', 404);
  }

  // Enforce strict authorization
  if (req.user.role === 'EMPLOYEE' && request.employeeId !== req.user.id) {
    throw new AppError('You do not have permission to view this leave request.', 403);
  }
  if (
    req.user.role === 'MANAGER' &&
    request.employee.departmentId !== req.user.departmentId &&
    request.employeeId !== req.user.id
  ) {
    throw new AppError('You can only view leave requests from your assigned department.', 403);
  }

  const year = request.startDate.getUTCFullYear();
  const balance = await prisma.leaveBalance.findUnique({
    where: {
      employeeId_leaveCategoryId_year: {
        employeeId: request.employeeId,
        leaveCategoryId: request.leaveCategoryId,
        year,
      },
    },
  });

  const activityHistory = await prisma.activityLog.findMany({
    where: { entityType: 'LEAVE_REQUEST', entityId: request.id },
    include: { actor: { select: { id: true, fullName: true, role: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return res.status(200).json({
    success: true,
    data: {
      ...request,
      currentBalance: balance
        ? {
            totalAllocatedDays: Number(balance.totalAllocatedDays),
            usedDays: Number(balance.usedDays),
            remainingDays: Number(balance.remainingDays),
            year: balance.year,
          }
        : null,
      activityHistory,
    },
  });
});

const createLeaveRequest = asyncHandler(async (req, res) => {
  const { leaveCategoryId, startDate, endDate, reason } = req.body;

  const parsedStart = parseDateOnly(startDate);
  const parsedEnd = parseDateOnly(endDate);

  if (!parsedStart || !parsedEnd) {
    throw new AppError('Please provide valid start and end dates.', 400);
  }

  if (parsedStart.getTime() > parsedEnd.getTime()) {
    throw new AppError('Start date cannot be after end date.', 400);
  }

  if (isPastDate(parsedStart)) {
    throw new AppError('Past dates cannot be selected for new leave requests.', 400);
  }

  if (parsedStart.getUTCFullYear() !== parsedEnd.getUTCFullYear()) {
    throw new AppError(
      'Leave requests cannot span across two calendar years. Please submit separate requests for each year.',
      400
    );
  }

  const numberOfDays = calculateBusinessDays(parsedStart, parsedEnd);
  if (numberOfDays <= 0) {
    throw new AppError(
      'Selected date range contains only weekends (Saturday/Sunday). Please choose at least one working day.',
      400
    );
  }

  const category = await prisma.leaveCategory.findUnique({ where: { id: leaveCategoryId } });
  if (!category || !category.isActive) {
    throw new AppError('Selected leave category is not available.', 400);
  }

  const requestYear = parsedStart.getUTCFullYear();

  const created = await prisma.$transaction(async (tx) => {
    // Check overlapping PENDING or APPROVED leave requests
    const overlapping = await tx.leaveRequest.findFirst({
      where: {
        employeeId: req.user.id,
        status: { in: ['PENDING', 'APPROVED'] },
        AND: [{ startDate: { lte: parsedEnd } }, { endDate: { gte: parsedStart } }],
      },
      select: { requestCode: true, startDate: true, endDate: true, status: true },
    });

    if (overlapping) {
      throw new AppError(
        `This request overlaps with an existing ${overlapping.status.toLowerCase()} leave (${overlapping.requestCode}: ${formatDateOnly(overlapping.startDate)} to ${formatDateOnly(overlapping.endDate)}).`,
        409
      );
    }

    // Ensure leave balance record exists
    let balance = await tx.leaveBalance.findUnique({
      where: {
        employeeId_leaveCategoryId_year: {
          employeeId: req.user.id,
          leaveCategoryId,
          year: requestYear,
        },
      },
    });

    if (!balance) {
      balance = await tx.leaveBalance.create({
        data: {
          employeeId: req.user.id,
          leaveCategoryId,
          totalAllocatedDays: category.annualAllowance,
          usedDays: 0,
          remainingDays: category.annualAllowance,
          year: requestYear,
        },
      });
    }

    const remaining = Number(balance.remainingDays);
    if (remaining < numberOfDays) {
      throw new AppError(
        `Insufficient ${category.name} balance. You requested ${numberOfDays} working day(s), but only ${remaining} day(s) remain.`,
        400
      );
    }

    // Check total pending days for same category/year so employee cannot overbook beyond remaining balance
    const pendingAgg = await tx.leaveRequest.aggregate({
      where: {
        employeeId: req.user.id,
        leaveCategoryId,
        status: 'PENDING',
        startDate: { gte: new Date(Date.UTC(requestYear, 0, 1)), lte: new Date(Date.UTC(requestYear, 11, 31)) },
      },
      _sum: { numberOfDays: true },
    });

    const pendingDays = pendingAgg._sum.numberOfDays || 0;
    if (remaining - pendingDays < numberOfDays) {
      throw new AppError(
        `Insufficient available ${category.name} balance after accounting for ${pendingDays} pending day(s). Remaining: ${remaining} day(s), requested: ${numberOfDays} day(s).`,
        400
      );
    }

    const requestCode = await generateRequestCode(tx);

    const request = await tx.leaveRequest.create({
      data: {
        requestCode,
        employeeId: req.user.id,
        leaveCategoryId,
        startDate: parsedStart,
        endDate: parsedEnd,
        numberOfDays,
        reason,
        status: 'PENDING',
      },
      include: REQUEST_INCLUDE,
    });

    // Notify department manager(s) and HR admins (excluding requester)
    const reviewers = await tx.user.findMany({
      where: {
        isActive: true,
        id: { not: req.user.id },
        OR: [
          { role: 'HR_ADMIN' },
          { role: 'MANAGER', departmentId: req.user.departmentId },
        ],
      },
      select: { id: true },
    });

    for (const reviewer of reviewers) {
      await createNotification(tx, {
        userId: reviewer.id,
        title: 'New Leave Request Submitted',
        message: `${req.user.fullName} requested ${numberOfDays} day(s) of ${category.name} (${formatDateOnly(parsedStart)} to ${formatDateOnly(parsedEnd)}).`,
        type: 'REQUEST_SUBMITTED',
        entityType: 'LEAVE_REQUEST',
        entityId: request.id,
      });
    }

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'LEAVE_SUBMITTED',
      entityType: 'LEAVE_REQUEST',
      entityId: request.id,
      description: `${req.user.fullName} submitted leave request ${requestCode} for ${numberOfDays} working day(s) of ${category.name}.`,
      metadata: { startDate, endDate, numberOfDays, categoryCode: category.code },
    });

    return request;
  });

  return res.status(201).json({
    success: true,
    message: 'Leave request submitted successfully.',
    data: created,
  });
});

const cancelLeaveRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.leaveRequest.findUnique({
    where: { id },
    include: { employee: { select: { id: true, fullName: true } } },
  });

  if (!existing) throw new AppError('Leave request not found.', 404);

  if (existing.employeeId !== req.user.id && req.user.role !== 'HR_ADMIN') {
    throw new AppError('You can only cancel your own leave requests.', 403);
  }

  if (existing.status !== 'PENDING') {
    throw new AppError(`Only pending leave requests can be cancelled. Current status: ${existing.status}.`, 400);
  }

  const cancelled = await prisma.$transaction(async (tx) => {
    const result = await tx.leaveRequest.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });

    if (result.count === 0) {
      throw new AppError('This leave request has already been processed and cannot be cancelled.', 409);
    }

    const updated = await tx.leaveRequest.findUnique({
      where: { id },
      include: REQUEST_INCLUDE,
    });

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'LEAVE_CANCELLED',
      entityType: 'LEAVE_REQUEST',
      entityId: id,
      description: `${req.user.fullName} cancelled leave request ${existing.requestCode}.`,
    });

    if (existing.employeeId !== req.user.id) {
      await createNotification(tx, {
        userId: existing.employeeId,
        title: 'Leave Request Cancelled',
        message: `Your leave request ${existing.requestCode} was cancelled by ${req.user.fullName}.`,
        type: 'REQUEST_CANCELLED',
        entityType: 'LEAVE_REQUEST',
        entityId: id,
      });
    }

    return updated;
  });

  return res.status(200).json({
    success: true,
    message: 'Leave request cancelled successfully.',
    data: cancelled,
  });
});

const approveLeaveRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { remark } = req.body;

  const approved = await prisma.$transaction(async (tx) => {
    const request = await tx.leaveRequest.findUnique({
      where: { id },
      include: REQUEST_INCLUDE,
    });

    if (!request) throw new AppError('Leave request not found.', 404);

    if (request.employeeId === req.user.id) {
      throw new AppError('You cannot approve your own leave request.', 403);
    }

    if (
      req.user.role === 'MANAGER' &&
      request.employee.departmentId !== req.user.departmentId
    ) {
      throw new AppError('Managers can only approve requests from their assigned department.', 403);
    }

    if (request.status !== 'PENDING') {
      throw new AppError(`Cannot approve request. Current status is ${request.status}.`, 409);
    }

    // Atomic conditional transition from PENDING -> APPROVED (prevents double approval race condition)
    const statusUpdate = await tx.leaveRequest.updateMany({
      where: { id, status: 'PENDING' },
      data: {
        status: 'APPROVED',
        managerRemark: remark || null,
        reviewedById: req.user.id,
        reviewedAt: new Date(),
      },
    });

    if (statusUpdate.count === 0) {
      throw new AppError('This leave request has already been processed by another reviewer.', 409);
    }

    const requestYear = request.startDate.getUTCFullYear();

    // Atomic balance verification and deduction (rolls back statusUpdate on failure)
    const balanceUpdate = await tx.leaveBalance.updateMany({
      where: {
        employeeId: request.employeeId,
        leaveCategoryId: request.leaveCategoryId,
        year: requestYear,
        remainingDays: { gte: request.numberOfDays },
      },
      data: {
        usedDays: { increment: request.numberOfDays },
        remainingDays: { decrement: request.numberOfDays },
      },
    });

    if (balanceUpdate.count === 0) {
      throw new AppError(
        `Approval failed: ${request.employee.fullName} does not have sufficient ${request.leaveCategory.name} balance (${request.numberOfDays} day(s) required).`,
        400
      );
    }

    const updated = await tx.leaveRequest.findUnique({
      where: { id },
      include: REQUEST_INCLUDE,
    });

    await createNotification(tx, {
      userId: request.employeeId,
      title: 'Leave Request Approved',
      message: `Your ${request.leaveCategory.name} request (${request.requestCode}) for ${request.numberOfDays} day(s) was approved by ${req.user.fullName}.${remark ? ` Remark: ${remark}` : ''}`,
      type: 'REQUEST_APPROVED',
      entityType: 'LEAVE_REQUEST',
      entityId: id,
    });

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'LEAVE_APPROVED',
      entityType: 'LEAVE_REQUEST',
      entityId: id,
      description: `${req.user.fullName} approved ${request.employee.fullName}'s ${request.leaveCategory.code} request ${request.requestCode} (${request.numberOfDays} day(s)).`,
      metadata: { remark: remark || null, deductedDays: request.numberOfDays },
    });

    return updated;
  });

  return res.status(200).json({
    success: true,
    message: 'Leave request approved and balance updated.',
    data: approved,
  });
});

const rejectLeaveRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { remark } = req.body;

  const rejected = await prisma.$transaction(async (tx) => {
    const request = await tx.leaveRequest.findUnique({
      where: { id },
      include: REQUEST_INCLUDE,
    });

    if (!request) throw new AppError('Leave request not found.', 404);

    if (request.employeeId === req.user.id) {
      throw new AppError('You cannot reject your own leave request.', 403);
    }

    if (
      req.user.role === 'MANAGER' &&
      request.employee.departmentId !== req.user.departmentId
    ) {
      throw new AppError('Managers can only reject requests from their assigned department.', 403);
    }

    if (request.status !== 'PENDING') {
      throw new AppError(`Cannot reject request. Current status is ${request.status}.`, 409);
    }

    // Atomic conditional update — never deducts leave balance
    const statusUpdate = await tx.leaveRequest.updateMany({
      where: { id, status: 'PENDING' },
      data: {
        status: 'REJECTED',
        managerRemark: remark || null,
        reviewedById: req.user.id,
        reviewedAt: new Date(),
      },
    });

    if (statusUpdate.count === 0) {
      throw new AppError('This leave request has already been processed by another reviewer.', 409);
    }

    const updated = await tx.leaveRequest.findUnique({
      where: { id },
      include: REQUEST_INCLUDE,
    });

    await createNotification(tx, {
      userId: request.employeeId,
      title: 'Leave Request Rejected',
      message: `Your ${request.leaveCategory.name} request (${request.requestCode}) was rejected by ${req.user.fullName}.${remark ? ` Reason: ${remark}` : ''}`,
      type: 'REQUEST_REJECTED',
      entityType: 'LEAVE_REQUEST',
      entityId: id,
    });

    await logActivity(tx, {
      actorId: req.user.id,
      action: 'LEAVE_REJECTED',
      entityType: 'LEAVE_REQUEST',
      entityId: id,
      description: `${req.user.fullName} rejected ${request.employee.fullName}'s ${request.leaveCategory.code} request ${request.requestCode}.`,
      metadata: { remark: remark || null },
    });

    return updated;
  });

  return res.status(200).json({
    success: true,
    message: 'Leave request rejected. No leave days were deducted.',
    data: rejected,
  });
});

module.exports = {
  getLeaveRequests,
  getMyLeaveRequests,
  getLeaveRequestById,
  createLeaveRequest,
  cancelLeaveRequest,
  approveLeaveRequest,
  rejectLeaveRequest,
};
