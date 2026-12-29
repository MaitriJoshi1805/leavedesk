const bcrypt = require('bcryptjs');
const prisma = require('../utils/prisma');
const { AppError, asyncHandler } = require('../utils/errors');
const { signToken, setAuthCookie, clearAuthCookie } = require('../utils/jwt');
const { USER_PUBLIC_SELECT } = require('../utils/dateUtils');
const { logActivity } = require('../utils/helpers');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: {
      department: {
        select: { id: true, name: true, code: true },
      },
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact HR Admin.', 403);
  }

  const token = signToken({ sub: user.id, role: user.role });
  setAuthCookie(res, token);

  const { passwordHash: _removed, ...safeUser } = user;

  await logActivity(prisma, {
    actorId: user.id,
    action: 'USER_LOGIN',
    entityType: 'USER',
    entityId: user.id,
    description: `${user.fullName} signed in to LeaveDesk.`,
  });

  return res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      token,
      user: safeUser,
    },
  });
});

const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: USER_PUBLIC_SELECT,
  });

  const unreadNotifications = await prisma.notification.count({
    where: { userId: req.user.id, isRead: false },
  });

  return res.status(200).json({
    success: true,
    data: {
      user,
      unreadNotifications,
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { fullName } = req.body;
  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { fullName },
    select: USER_PUBLIC_SELECT,
  });
  return res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: user,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, passwordHash: true, fullName: true },
  });

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const newHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: newHash },
  });

  await logActivity(prisma, {
    actorId: user.id,
    action: 'PASSWORD_CHANGED',
    entityType: 'USER',
    entityId: user.id,
    description: `${user.fullName} changed their account password.`,
  });

  return res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

module.exports = {
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
};
