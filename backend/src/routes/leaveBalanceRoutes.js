const express = require('express');
const {
  getLeaveBalances,
  getMyLeaveBalances,
  updateLeaveBalance,
} = require('../controllers/leaveBalanceController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');
const { updateLeaveBalanceSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate);

router.get('/my', getMyLeaveBalances);
router.get('/', authorize('HR_ADMIN', 'MANAGER'), getLeaveBalances);
router.put('/:id', authorize('HR_ADMIN'), validate(updateLeaveBalanceSchema), updateLeaveBalance);

module.exports = router;
