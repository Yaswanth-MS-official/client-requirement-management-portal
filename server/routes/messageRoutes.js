const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

router.use(protect);
router.get('/threads', messageController.getThreads);
router.get('/:projectId', messageController.getMessages);
router.post('/', upload.array('attachments', 3), messageController.sendMessage);

module.exports = router;
