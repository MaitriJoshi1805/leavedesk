const express = require('express');
const { login, logout, getMe, updateProfile, changePassword } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');
const { authLimiter } = require('../middleware/rateLimiter');
const { loginSchema, updateProfileSchema, changePasswordSchema } = require('../validators/schemas');

const router = express.Router();

router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, validate(updateProfileSchema), updateProfile);
router.put('/password', authenticate, validate(changePasswordSchema), changePassword);

module.exports = router;
