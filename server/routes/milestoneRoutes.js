const express = require('express');
const router = express.Router();
const milestoneController = require('../controllers/milestoneController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.use(protect);

router.get('/', milestoneController.getMilestones);
router.post('/', authorize('admin', 'manager'), milestoneController.createMilestone);
router.put('/:id', authorize('admin', 'manager'), milestoneController.updateMilestone);
router.delete('/:id', authorize('admin', 'manager'), milestoneController.deleteMilestone);

module.exports = router;
