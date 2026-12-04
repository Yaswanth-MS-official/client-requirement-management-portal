const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { upload } = require('../middleware/upload');

router.use(protect);

router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTaskById);
router.post('/', authorize('admin', 'manager'), upload.array('attachments', 5), taskController.createTask);
router.put('/:id', upload.array('attachments', 5), taskController.updateTask);
router.post('/:id/subtasks', taskController.addSubtask);
router.patch('/subtasks/:subtaskId/toggle', taskController.toggleSubtask);
router.delete('/:id', authorize('admin', 'manager'), taskController.deleteTask);

module.exports = router;
