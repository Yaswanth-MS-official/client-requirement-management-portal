const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { AppError } = require('../utils/apiResponse');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const allowedMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
  'application/zip',
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError(`Unsupported file type: ${file.mimetype}`, 400), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

const processUploadedFile = async (file) => {
  if (!file) return null;
  if (isCloudinaryConfigured) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: 'crmp-portal',
        resource_type: 'auto',
      });
      fs.unlink(file.path, () => {});
      return {
        filename: file.filename,
        originalName: file.originalname,
        url: result.secure_url,
        cloudinaryPublicId: result.public_id,
        mimetype: file.mimetype,
        size: file.size,
      };
    } catch (err) {
      console.error('Cloudinary upload fallback to local:', err.message);
    }
  }
  return {
    filename: file.filename,
    originalName: file.originalname,
    url: `/uploads/${file.filename}`,
    cloudinaryPublicId: '',
    mimetype: file.mimetype,
    size: file.size,
  };
};

module.exports = { upload, processUploadedFile, uploadDir };
