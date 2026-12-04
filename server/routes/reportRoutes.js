const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.use(protect);
router.get('/dashboard', reportController.getDashboardStats);
router.get('/overview', authorize('admin', 'manager'), reportController.getReports);
router.get('/export/pdf', authorize('admin', 'manager'), reportController.exportPDF);
router.get('/export/excel', authorize('admin', 'manager'), reportController.exportExcel);

module.exports = router;
