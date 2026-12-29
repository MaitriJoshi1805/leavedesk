const prisma = require('./prisma');

async function createNotification(txOrPrisma, { userId, title, message, type = 'SYSTEM', entityType = null, entityId = null }) {
  const client = txOrPrisma || prisma;
  return client.notification.create({
    data: {
      userId,
      title,
      message,
      type,
      entityType,
      entityId,
    },
  });
}

async function logActivity(txOrPrisma, { actorId = null, action, entityType, entityId = null, description, metadata = null }) {
  const client = txOrPrisma || prisma;
  return client.activityLog.create({
    data: {
      actorId,
      action,
      entityType,
      entityId,
      description,
      metadata: metadata || undefined,
    },
  });
}

/**
 * Generates sequential readable code like LR-2026-0014 or LD-1012.
 */
async function generateRequestCode(txOrPrisma) {
  const client = txOrPrisma || prisma;
  const year = new Date().getUTCFullYear();
  const prefix = `LR-${year}-`;
  const last = await client.leaveRequest.findFirst({
    where: { requestCode: { startsWith: prefix } },
    orderBy: { requestCode: 'desc' },
    select: { requestCode: true },
  });
  let seq = 1;
  if (last && last.requestCode) {
    const parts = last.requestCode.split('-');
    const parsed = parseInt(parts[2], 10);
    if (!Number.isNaN(parsed)) seq = parsed + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

async function generateEmployeeCode(txOrPrisma) {
  const client = txOrPrisma || prisma;
  const users = await client.user.findMany({
    select: { employeeCode: true },
  });
  let maxNum = 1000;
  for (const u of users) {
    const match = /(\d+)$/.exec(u.employeeCode || '');
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `LD-${maxNum + 1}`;
}

function getPagination(query, defaultLimit = 10, maxLimit = 100) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function buildPaginationMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}

module.exports = {
  createNotification,
  logActivity,
  generateRequestCode,
  generateEmployeeCode,
  getPagination,
  buildPaginationMeta,
};
