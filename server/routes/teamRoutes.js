const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.use(protect);

router.get('/', authorize('admin', 'manager'), teamController.getTeamOverview);
router.get('/project/:projectId', teamController.getProjectTeam);
router.post('/assign', authorize('admin', 'manager'), teamController.assignToProject);
router.delete('/:id', authorize('admin', 'manager'), teamController.removeFromProject);

module.exports = router;
