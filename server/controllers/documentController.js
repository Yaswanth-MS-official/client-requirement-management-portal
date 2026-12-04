const path = require('path');
const fs = require('fs');
const Document = require('../models/Document');
const Project = require('../models/Project');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { assertProjectAccess, buildProjectScopeFilter } = require('../utils/ownership');
const { processUploadedFile, uploadDir } = require('../middleware/upload');
const { logActivity } = require('../utils/auditLogger');
const { createNotification } = require('../services/notificationService');

exports.getDocuments = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query);
  const scopeFilter = buildProjectScopeFilter(req.user);
  const projects = await Project.find(scopeFilter).select('_id');
  const projectIds = projects.map((p) => p._id);

  const filter = { project: { $in: projectIds } };
  if (req.query.project) filter.project = req.query.project;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) {
    const regex = new RegExp(req.query.search, 'i');
    filter.$or = [{ title: regex }, { originalName: regex }, { description: regex }];
  }

  const [documents, total] = await Promise.all([
    Document.find(filter)
      .populate('project', 'name code')
      .populate('requirement', 'title reqCode')
      .populate('uploadedBy', 'name email role avatar')
      .populate('versions.uploadedBy', 'name role')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Document.countDocuments(filter),
  ]);

  sendResponse(res, 200, {
    message: 'Documents retrieved',
    data: documents,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.uploadDocument = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please attach a file to upload', 400));
  }

  const { title, description, project: projectId, requirement, task, category } = req.body;
  const project = await assertProjectAccess(projectId, req.user);
  const uploaded = await processUploadedFile(req.file);

  const doc = await Document.create({
    title: title || uploaded.originalName,
    description: description || '',
    project: project._id,
    requirement: requirement || null,
    task: task || null,
    category: category || 'Reference',
    currentVersion: 1,
    filename: uploaded.filename,
    originalName: uploaded.originalName,
    url: uploaded.url,
    cloudinaryPublicId: uploaded.cloudinaryPublicId,
    mimetype: uploaded.mimetype,
    size: uploaded.size,
    uploadedBy: req.user._id,
    versions: [
      {
        versionNumber: 1,
        url: uploaded.url,
        filename: uploaded.filename,
        size: uploaded.size,
        mimetype: uploaded.mimetype,
        uploadedBy: req.user._id,
        notes: 'Initial upload',
      },
    ],
  });

  const populated = await Document.findById(doc._id)
    .populate('project', 'name code')
    .populate('uploadedBy', 'name email role');

  await logActivity({
    userId: req.user._id,
    action: 'Uploaded Document',
    entityType: 'Document',
    entityId: doc._id,
    details: `Uploaded "${doc.title}" to ${project.name}`,
    ipAddress: req.ip,
  });

  if (project.manager && project.manager.toString() !== req.user._id.toString()) {
    await createNotification({
      recipientId: project.manager,
      senderId: req.user._id,
      type: 'document_uploaded',
      title: 'New Document Uploaded',
      message: `${req.user.name} uploaded "${doc.title}" in ${project.name}`,
      link: `/documents`,
    });
  }

  sendResponse(res, 201, { message: 'Document uploaded successfully', data: populated });
});

exports.uploadNewVersion = asyncHandler(async (req, res, next) => {
  if (!req.file) return next(new AppError('File is required', 400));
  const doc = await Document.findById(req.params.id);
  if (!doc) return next(new AppError('Document not found', 404));
  await assertProjectAccess(doc.project, req.user);

  const uploaded = await processUploadedFile(req.file);
  const nextVersion = doc.currentVersion + 1;

  doc.currentVersion = nextVersion;
  doc.filename = uploaded.filename;
  doc.originalName = uploaded.originalName;
  doc.url = uploaded.url;
  doc.mimetype = uploaded.mimetype;
  doc.size = uploaded.size;
  doc.versions.push({
    versionNumber: nextVersion,
    url: uploaded.url,
    filename: uploaded.filename,
    size: uploaded.size,
    mimetype: uploaded.mimetype,
    uploadedBy: req.user._id,
    notes: req.body.notes || `Version ${nextVersion}`,
  });

  await doc.save();

  await logActivity({
    userId: req.user._id,
    action: 'Updated Document Version',
    entityType: 'Document',
    entityId: doc._id,
    details: `Uploaded v${nextVersion} of "${doc.title}"`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: `Version ${nextVersion} uploaded`, data: doc });
});

exports.downloadDocument = asyncHandler(async (req, res, next) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) return next(new AppError('Document not found', 404));
  await assertProjectAccess(doc.project, req.user);

  if (doc.url.startsWith('http')) {
    return res.redirect(doc.url);
  }
  const filePath = path.join(uploadDir, doc.filename);
  if (!fs.existsSync(filePath)) {
    return next(new AppError('File not found on server', 404));
  }
  res.download(filePath, doc.originalName);
});

exports.deleteDocument = asyncHandler(async (req, res, next) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) return next(new AppError('Document not found', 404));
  await assertProjectAccess(doc.project, req.user);

  if (req.user.role !== 'admin' && req.user.role !== 'manager' && doc.uploadedBy.toString() !== req.user._id.toString()) {
    return next(new AppError('You do not have permission to delete this document', 403));
  }

  if (!doc.url.startsWith('http')) {
    const filePath = path.join(uploadDir, doc.filename);
    fs.unlink(filePath, () => {});
  }

  await doc.deleteOne();

  await logActivity({
    userId: req.user._id,
    action: 'Deleted Document',
    entityType: 'Document',
    entityId: doc._id,
    details: `Deleted document "${doc.title}"`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Document deleted successfully' });
});
