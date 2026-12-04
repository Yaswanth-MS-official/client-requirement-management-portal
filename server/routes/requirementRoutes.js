const express = require('express');
const router = express.Router();
const requirementController = require('../controllers/requirementController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { upload } = require('../middleware/upload');

router.use(protect);

router.get('/', requirementController.getRequirements);
router.get('/:id', requirementController.getRequirementById);

router.post(
  '/',
  authorize('admin', 'manager', 'client'),
  upload.array('attachments', 5),
  requirementController.createRequirement
);

router.put(
  '/:id',
  authorize('admin', 'manager', 'client'),
  upload.array('attachments', 5),
  requirementController.updateRequirement
);

router.patch('/:id/status', requirementController.updateRequirementStatus);
router.delete('/:id', authorize('admin', 'manager'), requirementController.deleteRequirement);

module.exports = router;
