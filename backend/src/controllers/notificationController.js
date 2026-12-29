const prisma = require('../utils/prisma');
const { AppError, asyncHandler } = require('../utils/errors');
const { getPagination, buildPaginationMeta } = require('../utils/helpers');

const getNotifications = asyncHandler(async (req, res) => {
  const { unreadOnly } = req.query;
  const { page, limit, skip } = getPagination(req.query, 20, 100);

  const where = { userId: req.user.id };
  if (unreadOnly === 'true') where.isRead = false;

  const [total, unreadCount, notifications] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId: req.user.id, isRead: false } }),
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return res.status(200).json({
    success: true,
    data: notifications,
    unreadCount,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const notif = await prisma.notification.findUnique({ where: { id } });

  if (!notif || notif.userId !== req.user.id) {
    throw new AppError('Notification not found.', 404);
  }

  const updated = await prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });

  return res.status(200).json({
    success: true,
    message: 'Notification marked as read.',
    data: updated,
  });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await prisma.notification.updateMany({
    where: { userId: req.user.id, isRead: false },
    data: { isRead: true },
  });

  return res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
  });
});

const getActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const where = {};
  if (req.user.role === 'MANAGER') {
    where.actor = { departmentId: req.user.departmentId };
  }

  const [total, logs] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({
      where,
      include: {
        actor: { select: { id: true, fullName: true, role: true, employeeCode: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return res.status(200).json({
    success: true,
    data: logs,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getActivityLogs,
};
