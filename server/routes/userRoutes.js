const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');

router.use(protect);

router.get('/', authorize('admin', 'manager'), userController.getUsers);
router.get('/:id', authorize('admin', 'manager'), userController.getUserById);

router.post(
  '/',
  authorize('admin'),
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('role').optional().isIn(['admin', 'manager', 'employee', 'client']),
  ],
  validate,
  userController.createUser
);

router.put('/:id', authorize('admin'), userController.updateUser);
router.patch('/:id/toggle-status', authorize('admin'), userController.toggleUserStatus);
router.delete('/:id', authorize('admin'), userController.deleteUser);

module.exports = router;
