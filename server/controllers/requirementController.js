const Requirement = require('../models/Requirement');
const RequirementVersion = require('../models/RequirementVersion');
const Project = require('../models/Project');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { assertProjectAccess, buildProjectScopeFilter } = require('../utils/ownership');
const { logActivity } = require('../utils/auditLogger');
const { createNotification } = require('../services/notificationService');
const { processUploadedFile } = require('../middleware/upload');

exports.getRequirements = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query);
  const scopeFilter = buildProjectScopeFilter(req.user);
  const accessibleProjects = await Project.find(scopeFilter).select('_id');
  const projectIds = accessibleProjects.map((p) => p._id);

  const filter = { project: { $in: projectIds } };
  if (req.query.project) filter.project = req.query.project;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) {
    const regex = new RegExp(req.query.search, 'i');
    filter.$or = [{ title: regex }, { reqCode: regex }, { description: regex }];
  }

  const [requirements, total] = await Promise.all([
    Requirement.find(filter)
      .populate('project', 'name code')
      .populate('client', 'companyName')
      .populate('submittedBy', 'name email avatar role')
      .populate('assignedManager', 'name email avatar')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Requirement.countDocuments(filter),
  ]);

  sendResponse(res, 200, {
    message: 'Requirements retrieved',
    data: requirements,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.getRequirementById = asyncHandler(async (req, res, next) => {
  const requirement = await Requirement.findById(req.params.id)
    .populate('project', 'name code status manager client')
    .populate('client', 'companyName contactPerson userAccount')
    .populate('submittedBy', 'name email avatar role')
    .populate('assignedManager', 'name email avatar')
    .populate('approvalHistory.performedBy', 'name email avatar role');

  if (!requirement) return next(new AppError('Requirement not found', 404));
  await assertProjectAccess(requirement.project._id, req.user);

  const versions = await RequirementVersion.find({ requirement: requirement._id })
    .populate('editedBy', 'name email role')
    .sort({ versionNumber: -1 });

  sendResponse(res, 200, {
    message: 'Requirement details retrieved',
    data: { requirement, versions },
  });
});

exports.createRequirement = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    businessObjectives,
    functionalRequirements,
    nonFunctionalRequirements,
    priority,
    status,
    expectedDeliveryDate,
    project: projectId,
  } = req.body;

  const project = await assertProjectAccess(projectId, req.user);

  const attachments = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await processUploadedFile(file);
      if (uploaded) attachments.push(uploaded);
    }
  }

  const count = await Requirement.countDocuments();
  const reqCode = `REQ-${String(count + 1001).padStart(4, '0')}`;
  const initialStatus = status || (req.user.role === 'client' ? 'Submitted' : 'Draft');

  const requirement = await Requirement.create({
    title,
    reqCode,
    description,
    category: category || 'Feature',
    businessObjectives,
    functionalRequirements,
    nonFunctionalRequirements,
    priority: priority || 'Medium',
    status: initialStatus,
    expectedDeliveryDate: expectedDeliveryDate || null,
    project: project._id,
    client: project.client._id || project.client,
    submittedBy: req.user._id,
    assignedManager: project.manager,
    attachments,
    currentVersion: 1,
    approvalHistory: [
      {
        action: initialStatus === 'Submitted' ? 'Submitted' : 'Created',
        performedBy: req.user._id,
        comment: 'Requirement created',
      },
    ],
  });

  await RequirementVersion.create({
    requirement: requirement._id,
    versionNumber: 1,
    title,
    description,
    category: requirement.category,
    businessObjectives,
    functionalRequirements,
    nonFunctionalRequirements,
    priority: requirement.priority,
    status: requirement.status,
    changeSummary: 'Initial version',
    editedBy: req.user._id,
  });

  const populated = await Requirement.findById(requirement._id)
    .populate('project', 'name code')
    .populate('client', 'companyName')
    .populate('submittedBy', 'name email role');

  await logActivity({
    userId: req.user._id,
    action: 'Created Requirement',
    entityType: 'Requirement',
    entityId: requirement._id,
    details: `Created requirement ${reqCode}: ${title}`,
    ipAddress: req.ip,
  });

  if (project.manager && project.manager.toString() !== req.user._id.toString()) {
    await createNotification({
      recipientId: project.manager,
      senderId: req.user._id,
      type: 'requirement_created',
      title: 'New Requirement Submitted',
      message: `${req.user.name} created requirement "${title}" in ${project.name}`,
      link: `/requirements/${requirement._id}`,
      sendEmailAlert: true,
    });
  }

  sendResponse(res, 201, { message: 'Requirement created successfully', data: populated });
});

exports.updateRequirement = asyncHandler(async (req, res, next) => {
  const requirement = await Requirement.findById(req.params.id);
  if (!requirement) return next(new AppError('Requirement not found', 404));

  await assertProjectAccess(requirement.project, req.user);

  const editableFields = [
    'title',
    'description',
    'category',
    'businessObjectives',
    'functionalRequirements',
    'nonFunctionalRequirements',
    'priority',
    'expectedDeliveryDate',
  ];

  editableFields.forEach((f) => {
    if (req.body[f] !== undefined) requirement[f] = req.body[f];
  });

  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await processUploadedFile(file);
      if (uploaded) requirement.attachments.push(uploaded);
    }
  }

  requirement.currentVersion += 1;
  requirement.approvalHistory.push({
    action: 'Updated',
    performedBy: req.user._id,
    comment: req.body.changeSummary || `Updated to version ${requirement.currentVersion}`,
  });

  await requirement.save();

  await RequirementVersion.create({
    requirement: requirement._id,
    versionNumber: requirement.currentVersion,
    title: requirement.title,
    description: requirement.description,
    category: requirement.category,
    businessObjectives: requirement.businessObjectives,
    functionalRequirements: requirement.functionalRequirements,
    nonFunctionalRequirements: requirement.nonFunctionalRequirements,
    priority: requirement.priority,
    status: requirement.status,
    changeSummary: req.body.changeSummary || `Updated to version ${requirement.currentVersion}`,
    editedBy: req.user._id,
  });

  await logActivity({
    userId: req.user._id,
    action: 'Updated Requirement',
    entityType: 'Requirement',
    entityId: requirement._id,
    details: `Updated requirement ${requirement.reqCode} (v${requirement.currentVersion})`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Requirement updated', data: requirement });
});

exports.updateRequirementStatus = asyncHandler(async (req, res, next) => {
  const { status, comment } = req.body;
  const requirement = await Requirement.findById(req.params.id).populate('client', 'userAccount');
  if (!requirement) return next(new AppError('Requirement not found', 404));

  const project = await assertProjectAccess(requirement.project, req.user);

  const validStatuses = ['Draft', 'Submitted', 'Under Review', 'Approved', 'Changes Requested', 'In Progress', 'Completed'];
  if (!validStatuses.includes(status)) {
    return next(new AppError('Invalid requirement status', 400));
  }

  // Employees cannot approve/reject requirements
  if (req.user.role === 'employee' && ['Approved', 'Changes Requested'].includes(status)) {
    return next(new AppError('Employees cannot approve or reject requirements', 403));
  }

  requirement.status = status;
  requirement.approvalHistory.push({
    action: status,
    performedBy: req.user._id,
    comment: comment || `Status changed to ${status}`,
  });

  await requirement.save();

  await logActivity({
    userId: req.user._id,
    action: `Requirement ${status}`,
    entityType: 'Requirement',
    entityId: requirement._id,
    details: `${requirement.reqCode} moved to ${status}`,
    ipAddress: req.ip,
  });

  const targetRecipient =
    req.user.role === 'client' ? project.manager : requirement.client?.userAccount || requirement.submittedBy;

  if (targetRecipient && targetRecipient.toString() !== req.user._id.toString()) {
    await createNotification({
      recipientId: targetRecipient,
      senderId: req.user._id,
      type: status === 'Approved' ? 'requirement_approved' : status === 'Changes Requested' ? 'requirement_changes_requested' : 'requirement_updated',
      title: `Requirement ${status}`,
      message: `Requirement "${requirement.title}" is now ${status}.${comment ? ` Note: ${comment}` : ''}`,
      link: `/requirements/${requirement._id}`,
      sendEmailAlert: ['Approved', 'Changes Requested', 'Submitted'].includes(status),
    });
  }

  const populated = await Requirement.findById(requirement._id)
    .populate('project', 'name code')
    .populate('approvalHistory.performedBy', 'name email role avatar');

  sendResponse(res, 200, { message: `Requirement marked as ${status}`, data: populated });
});

exports.deleteRequirement = asyncHandler(async (req, res, next) => {
  const requirement = await Requirement.findById(req.params.id);
  if (!requirement) return next(new AppError('Requirement not found', 404));
  await assertProjectAccess(requirement.project, req.user);

  await RequirementVersion.deleteMany({ requirement: requirement._id });
  await requirement.deleteOne();

  await logActivity({
    userId: req.user._id,
    action: 'Deleted Requirement',
    entityType: 'Requirement',
    entityId: requirement._id,
    details: `Deleted requirement ${requirement.reqCode}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Requirement deleted successfully' });
});
