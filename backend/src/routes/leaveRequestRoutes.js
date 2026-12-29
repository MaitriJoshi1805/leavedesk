const express = require('express');
const {
  getLeaveRequests,
  getMyLeaveRequests,
  getLeaveRequestById,
  createLeaveRequest,
  cancelLeaveRequest,
  approveLeaveRequest,
  rejectLeaveRequest,
} = require('../controllers/leaveRequestController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');
const {
  createLeaveRequestSchema,
  reviewLeaveRequestSchema,
  rejectLeaveRequestSchema,
} = require('../validators/schemas');

const router = express.Router();

router.use(authenticate);

router.get('/my', getMyLeaveRequests);
router.get('/', getLeaveRequests);
router.get('/:id', getLeaveRequestById);
router.post('/', validate(createLeaveRequestSchema), createLeaveRequest);
router.patch('/:id/cancel', cancelLeaveRequest);
router.patch('/:id/approve', authorize('MANAGER', 'HR_ADMIN'), validate(reviewLeaveRequestSchema), approveLeaveRequest);
router.patch('/:id/reject', authorize('MANAGER', 'HR_ADMIN'), validate(rejectLeaveRequestSchema), rejectLeaveRequest);

module.exports = router;
