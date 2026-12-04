const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');

router.use(protect);

router.get('/', departmentController.getDepartments);
router.post(
  '/',
  authorize('admin'),
  [body('name').notEmpty().withMessage('Department name is required')],
  validate,
  departmentController.createDepartment
);
router.put('/:id', authorize('admin'), departmentController.updateDepartment);
router.delete('/:id', authorize('admin'), departmentController.deleteDepartment);

module.exports = router;
