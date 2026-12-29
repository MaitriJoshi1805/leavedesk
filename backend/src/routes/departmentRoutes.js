const express = require('express');
const { getDepartments, createDepartment, updateDepartment } = require('../controllers/departmentController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');
const { createDepartmentSchema, updateDepartmentSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate);

router.get('/', getDepartments);
router.post('/', authorize('HR_ADMIN'), validate(createDepartmentSchema), createDepartment);
router.put('/:id', authorize('HR_ADMIN'), validate(updateDepartmentSchema), updateDepartment);

module.exports = router;
