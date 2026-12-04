const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

router.use(protect);

router.get('/', documentController.getDocuments);
router.post('/', upload.single('file'), documentController.uploadDocument);
router.post('/:id/versions', upload.single('file'), documentController.uploadNewVersion);
router.get('/:id/download', documentController.downloadDocument);
router.delete('/:id', documentController.deleteDocument);

module.exports = router;
