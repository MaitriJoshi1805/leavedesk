const prisma = require('../utils/prisma');
const { asyncHandler } = require('../utils/errors');
const { getTodayUTC } = require('../utils/dateUtils');

const getDashboard = asyncHandler(async (req, res) => {
  const year = parseInt(req.query.year, 10) || new Date().getUTCFullYear();
  const today = getTodayUTC();

  if (req.user.role === 'EMPLOYEE') {
    const [balances, statusCounts, recentRequests] = await Promise.all([
      prisma.leaveBalance.findMany({
        where: { employeeId: req.user.id, year },
        include: {
          leaveCategory: { select: { id: true, name: true, code: true, isPaid: true } },
        },
        orderBy: { leaveCategory: { name: 'asc' } },
      }),
      prisma.leaveRequest.groupBy({
        by: ['status'],
        where: { employeeId: req.user.id },
        _count: { id: true },
      }),
      prisma.leaveRequest.findMany({
        where: { employeeId: req.user.id },
        include: {
          leaveCategory: { select: { id: true, name: true, code: true } },
          reviewedBy: { select: { id: true, fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
    ]);

    const countMap = { PENDING: 0, APPROVED: 0, REJECTED: 0, CANCELLED: 0 };
    statusCounts.forEach((row) => {
      countMap[row.status] = row._count.id;
    });

    const formattedBalances = balances.map((b) => ({
      id: b.id,
      leaveCategoryId: b.leaveCategoryId,
      categoryName: b.leaveCategory.name,
      categoryCode: b.leaveCategory.code,
      isPaid: b.leaveCategory.isPaid,
      totalAllocatedDays: Number(b.totalAllocatedDays),
      usedDays: Number(b.usedDays),
      remainingDays: Number(b.remainingDays),
    }));

    const summary = formattedBalances.reduce(
      (acc, b) => {
        acc.totalAllowance += b.totalAllocatedDays;
        acc.usedDays += b.usedDays;
        acc.remainingDays += b.remainingDays;
        return acc;
      },
      { totalAllowance: 0, usedDays: 0, remainingDays: 0 }
    );

    return res.status(200).json({
      success: true,
      role: 'EMPLOYEE',
      year,
      data: {
        stats: {
          totalAllowance: summary.totalAllowance,
          usedDays: summary.usedDays,
          remainingDays: summary.remainingDays,
          pendingRequests: countMap.PENDING,
          approvedRequests: countMap.APPROVED,
          rejectedRequests: countMap.REJECTED,
        },
        balances: formattedBalances,
        recentRequests,
      },
    });
  }

  if (req.user.role === 'MANAGER') {
    const deptId = req.user.departmentId;
    const [
      totalDepartmentEmployees,
      statusCounts,
      employeesOnLeaveToday,
      pendingApprovals,
      recentActivities,
      departmentRequestsByCategory,
    ] = await Promise.all([
      prisma.user.count({ where: { departmentId: deptId, isActive: true } }),
      prisma.leaveRequest.groupBy({
        by: ['status'],
        where: { employee: { departmentId: deptId } },
        _count: { id: true },
      }),
      prisma.leaveRequest.findMany({
        where: {
          status: 'APPROVED',
          employee: { departmentId: deptId },
          startDate: { lte: today },
          endDate: { gte: today },
        },
        include: {
          employee: { select: { id: true, fullName: true, employeeCode: true, designation: true } },
          leaveCategory: { select: { name: true, code: true } },
        },
      }),
      prisma.leaveRequest.findMany({
        where: {
          status: 'PENDING',
          employee: { departmentId: deptId },
        },
        include: {
          employee: {
            select: {
              id: true,
              fullName: true,
              employeeCode: true,
              designation: true,
              department: { select: { name: true, code: true } },
            },
          },
          leaveCategory: { select: { id: true, name: true, code: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      prisma.activityLog.findMany({
        where: {
          OR: [
            { actor: { departmentId: deptId } },
            { entityType: 'LEAVE_REQUEST' },
          ],
        },
        include: { actor: { select: { id: true, fullName: true, role: true, departmentId: true } } },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.leaveRequest.groupBy({
        by: ['leaveCategoryId'],
        where: { employee: { departmentId: deptId }, status: { not: 'CANCELLED' } },
        _count: { id: true },
        _sum: { numberOfDays: true },
      }),
    ]);

    const categories = await prisma.leaveCategory.findMany({ select: { id: true, name: true, code: true } });
    const catMap = new Map(categories.map((c) => [c.id, c]));

    const countMap = { PENDING: 0, APPROVED: 0, REJECTED: 0, CANCELLED: 0 };
    statusCounts.forEach((r) => {
      countMap[r.status] = r._count.id;
    });

    const filteredActivities = recentActivities
      .filter((a) => !a.actor || a.actor.departmentId === deptId || a.actor.role === 'HR_ADMIN')
      .slice(0, 8);

    return res.status(200).json({
      success: true,
      role: 'MANAGER',
      year,
      data: {
        department: req.user.department,
        stats: {
          totalEmployees: totalDepartmentEmployees,
          pendingRequests: countMap.PENDING,
          approvedRequests: countMap.APPROVED,
          rejectedRequests: countMap.REJECTED,
          onLeaveToday: employeesOnLeaveToday.length,
        },
        employeesOnLeaveToday,
        pendingApprovals,
        categoryDistribution: departmentRequestsByCategory.map((row) => ({
          name: catMap.get(row.leaveCategoryId)?.name || 'Unknown',
          code: catMap.get(row.leaveCategoryId)?.code || 'N/A',
          requests: row._count.id,
          days: row._sum.numberOfDays || 0,
        })),
        recentActivities: filteredActivities,
      },
    });
  }

  // HR_ADMIN dashboard
  const [
    totalEmployees,
    activeEmployees,
    totalDepartments,
    statusCounts,
    onLeaveToday,
    categories,
    requestsByCategory,
    departments,
    allNonCancelledRequests,
    recentActivities,
    pendingRequests,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.department.count({ where: { isActive: true } }),
    prisma.leaveRequest.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
    prisma.leaveRequest.findMany({
      where: {
        status: 'APPROVED',
        startDate: { lte: today },
        endDate: { gte: today },
      },
      include: {
        employee: {
          select: {
            id: true,
            fullName: true,
            employeeCode: true,
            designation: true,
            department: { select: { name: true, code: true } },
          },
        },
        leaveCategory: { select: { name: true, code: true } },
      },
    }),
    prisma.leaveCategory.findMany({ orderBy: { name: 'asc' } }),
    prisma.leaveRequest.groupBy({
      by: ['leaveCategoryId'],
      where: { status: { not: 'CANCELLED' } },
      _count: { id: true },
      _sum: { numberOfDays: true },
    }),
    prisma.department.findMany({
      where: { isActive: true },
      include: { _count: { select: { employees: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.leaveRequest.findMany({
      where: { status: { not: 'CANCELLED' } },
      select: {
        status: true,
        numberOfDays: true,
        startDate: true,
        employee: { select: { departmentId: true } },
      },
    }),
    prisma.activityLog.findMany({
      include: { actor: { select: { id: true, fullName: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.leaveRequest.findMany({
      where: { status: 'PENDING' },
      include: {
        employee: {
          select: {
            id: true,
            fullName: true,
            employeeCode: true,
            department: { select: { name: true, code: true } },
          },
        },
        leaveCategory: { select: { name: true, code: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
  ]);

  const countMap = { PENDING: 0, APPROVED: 0, REJECTED: 0, CANCELLED: 0 };
  statusCounts.forEach((r) => {
    countMap[r.status] = r._count.id;
  });

  const catReqMap = new Map(requestsByCategory.map((r) => [r.leaveCategoryId, r]));
  const categoryDistribution = categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    code: cat.code,
    requests: catReqMap.get(cat.id)?._count.id || 0,
    days: catReqMap.get(cat.id)?._sum.numberOfDays || 0,
  }));

  const deptStatsMap = new Map(
    departments.map((d) => [
      d.id,
      {
        id: d.id,
        name: d.name,
        code: d.code,
        employees: d._count.employees,
        pending: 0,
        approved: 0,
        rejected: 0,
        totalDays: 0,
      },
    ])
  );

  // Monthly leave trend for current year
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyTrend = months.map((m) => ({ month: m, approvedDays: 0, requests: 0 }));

  for (const r of allNonCancelledRequests) {
    const deptStat = deptStatsMap.get(r.employee.departmentId);
    if (deptStat) {
      if (r.status === 'PENDING') deptStat.pending += 1;
      if (r.status === 'APPROVED') {
        deptStat.approved += 1;
        deptStat.totalDays += r.numberOfDays;
      }
      if (r.status === 'REJECTED') deptStat.rejected += 1;
    }

    if (r.startDate.getUTCFullYear() === year) {
      const mIdx = r.startDate.getUTCMonth();
      monthlyTrend[mIdx].requests += 1;
      if (r.status === 'APPROVED') {
        monthlyTrend[mIdx].approvedDays += r.numberOfDays;
      }
    }
  }

  return res.status(200).json({
    success: true,
    role: 'HR_ADMIN',
    year,
    data: {
      stats: {
        totalEmployees,
        activeEmployees,
        totalDepartments,
        pendingRequests: countMap.PENDING,
        approvedRequests: countMap.APPROVED,
        rejectedRequests: countMap.REJECTED,
        cancelledRequests: countMap.CANCELLED,
        onLeaveToday: onLeaveToday.length,
      },
      employeesOnLeaveToday: onLeaveToday,
      categoryDistribution,
      departmentStats: Array.from(deptStatsMap.values()),
      monthlyTrend,
      pendingRequests,
      recentActivities,
    },
  });
});

module.exports = { getDashboard };
