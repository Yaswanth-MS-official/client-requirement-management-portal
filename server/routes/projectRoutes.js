const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');

router.use(protect);

router.get('/', projectController.getProjects);
router.get('/:id', projectController.getProjectById);

router.post(
  '/',
  authorize('admin', 'manager'),
  [
    body('name').notEmpty().withMessage('Project name is required'),
    body('client').notEmpty().withMessage('Client is required'),
    body('startDate').notEmpty().withMessage('Start date is required'),
    body('expectedCompletionDate').notEmpty().withMessage('Expected completion date is required'),
  ],
  validate,
  projectController.createProject
);

router.put('/:id', authorize('admin', 'manager'), projectController.updateProject);
router.patch('/:id/archive', authorize('admin', 'manager'), projectController.archiveProject);
router.delete('/:id', authorize('admin'), projectController.deleteProject);

module.exports = router;
