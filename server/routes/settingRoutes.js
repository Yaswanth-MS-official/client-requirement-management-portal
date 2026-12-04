const express = require('express');
const router = express.Router();
const settingController = require('../controllers/settingController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.use(protect);
router.get('/', settingController.getSettings);
router.put('/', authorize('admin'), settingController.updateSettings);

module.exports = router;
