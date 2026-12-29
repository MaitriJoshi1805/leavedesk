const express = require('express');
const {
  getLeaveCategories,
  createLeaveCategory,
  updateLeaveCategory,
  deleteLeaveCategory,
} = require('../controllers/leaveCategoryController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');
const { createLeaveCategorySchema, updateLeaveCategorySchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate);

router.get('/', getLeaveCategories);
router.post('/', authorize('HR_ADMIN'), validate(createLeaveCategorySchema), createLeaveCategory);
router.put('/:id', authorize('HR_ADMIN'), validate(updateLeaveCategorySchema), updateLeaveCategory);
router.delete('/:id', authorize('HR_ADMIN'), deleteLeaveCategory);

module.exports = router;
