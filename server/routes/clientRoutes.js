const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');

router.use(protect);

router.get('/', authorize('admin', 'manager'), clientController.getClients);
router.get('/:id', authorize('admin', 'manager', 'client'), clientController.getClientById);

router.post(
  '/',
  authorize('admin', 'manager'),
  [
    body('companyName').notEmpty().withMessage('Company name is required'),
    body('contactPerson').notEmpty().withMessage('Contact person is required'),
    body('email').isEmail().withMessage('Valid email is required'),
  ],
  validate,
  clientController.createClient
);

router.put('/:id', authorize('admin', 'manager'), clientController.updateClient);
router.delete('/:id', authorize('admin'), clientController.deleteClient);

module.exports = router;
