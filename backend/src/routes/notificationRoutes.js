const express = require('express');
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getActivityLogs,
} = require('../controllers/notificationController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', getNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);
router.get('/activity-logs', authorize('HR_ADMIN', 'MANAGER'), getActivityLogs);

module.exports = router;
