const express = require('express');
const {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  updateEmployeeStatus,
} = require('../controllers/employeeController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');
const {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
} = require('../validators/schemas');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize('HR_ADMIN', 'MANAGER'), getEmployees);
router.get('/:id', getEmployeeById);
router.post('/', authorize('HR_ADMIN'), validate(createEmployeeSchema), createEmployee);
router.put('/:id', authorize('HR_ADMIN'), validate(updateEmployeeSchema), updateEmployee);
router.patch('/:id/status', authorize('HR_ADMIN'), validate(updateEmployeeStatusSchema), updateEmployeeStatus);

module.exports = router;
