const Project = require('../models/Project');
const Task = require('../models/Task');
const Requirement = require('../models/Requirement');
const Milestone = require('../models/Milestone');
const ActivityLog = require('../models/ActivityLog');
const ProjectTeam = require('../models/ProjectTeam');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { assertProjectAccess, buildProjectScopeFilter } = require('../utils/ownership');
const { logActivity } = require('../utils/auditLogger');
const { notifyMany } = require('../services/notificationService');

exports.getProjects = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query);
  const scopeFilter = buildProjectScopeFilter(req.user);
  const filter = { ...scopeFilter };

  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.client) filter.client = req.query.client;
  if (req.query.isArchived !== undefined && req.query.isArchived !== '') {
    filter.isArchived = req.query.isArchived === 'true';
  } else {
    filter.isArchived = false;
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search, 'i');
    filter.$or = [{ name: regex }, { code: regex }, { description: regex }];
  }

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate('client', 'companyName contactPerson')
      .populate('manager', 'name email avatar')
      .populate('department', 'name')
      .populate('teamMembers', 'name avatar role jobTitle')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Project.countDocuments(filter),
  ]);

  sendResponse(res, 200, {
    message: 'Projects retrieved',
    data: projects,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.getProjectById = asyncHandler(async (req, res) => {
  const project = await assertProjectAccess(req.params.id, req.user);
  await project.populate([
    { path: 'manager', select: 'name email avatar phone jobTitle' },
    { path: 'department', select: 'name' },
    { path: 'teamMembers', select: 'name email avatar role jobTitle availability' },
  ]);

  const [milestones, requirementsCount, tasksSummary, recentActivity] = await Promise.all([
    Milestone.find({ project: project._id }).sort({ dueDate: 1 }),
    Requirement.countDocuments({ project: project._id }),
    Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    ActivityLog.find({ entityType: 'Project', entityId: project._id })
      .populate('user', 'name avatar role')
      .sort({ createdAt: -1 })
      .limit(15),
  ]);

  sendResponse(res, 200, {
    message: 'Project details retrieved',
    data: { project, milestones, requirementsCount, tasksSummary, recentActivity },
  });
});

exports.createProject = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    client,
    manager,
    teamMembers,
    department,
    startDate,
    expectedCompletionDate,
    budget,
    priority,
    status,
  } = req.body;

  const count = await Project.countDocuments();
  const code = `PRJ-${String(count + 101).padStart(4, '0')}`;

  const project = await Project.create({
    name,
    code,
    description,
    client,
    manager: manager || req.user._id,
    teamMembers: teamMembers || [],
    department: department || null,
    startDate,
    expectedCompletionDate,
    budget: budget || 0,
    priority: priority || 'Medium',
    status: status || 'Planning',
    createdBy: req.user._id,
  });

  if (Array.isArray(teamMembers) && teamMembers.length > 0) {
    await ProjectTeam.insertMany(
      teamMembers.map((uid) => ({
        project: project._id,
        user: uid,
        roleInProject: 'Developer',
        assignedBy: req.user._id,
      })),
      { ordered: false }
    ).catch(() => {});
  }

  const populated = await Project.findById(project._id)
    .populate('client', 'companyName userAccount')
    .populate('manager', 'name email')
    .populate('teamMembers', 'name avatar');

  await logActivity({
    userId: req.user._id,
    action: 'Created Project',
    entityType: 'Project',
    entityId: project._id,
    details: `Created project ${project.name} (${project.code})`,
    ipAddress: req.ip,
  });

  const recipients = [populated.manager?._id, populated.client?.userAccount, ...(teamMembers || [])];
  await notifyMany(recipients, {
    senderId: req.user._id,
    type: 'project_updated',
    title: 'New Project Assigned',
    message: `You have been added to project "${project.name}"`,
    link: `/projects/${project._id}`,
  });

  sendResponse(res, 201, { message: 'Project created successfully', data: populated });
});

exports.updateProject = asyncHandler(async (req, res, next) => {
  const existing = await assertProjectAccess(req.params.id, req.user);
  const allowed = [
    'name',
    'description',
    'client',
    'manager',
    'teamMembers',
    'department',
    'startDate',
    'expectedCompletionDate',
    'budget',
    'priority',
    'status',
    'completionPercentage',
    'isArchived',
  ];

  const updates = {};
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) {
      updates[f] = req.body[f] === '' && f === 'department' ? null : req.body[f];
    }
  });

  const project = await Project.findByIdAndUpdate(existing._id, updates, {
    new: true,
    runValidators: true,
  })
    .populate('client', 'companyName userAccount')
    .populate('manager', 'name email')
    .populate('teamMembers', 'name avatar');

  await logActivity({
    userId: req.user._id,
    action: 'Updated Project',
    entityType: 'Project',
    entityId: project._id,
    details: `Updated project ${project.name} (status: ${project.status})`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Project updated successfully', data: project });
});

exports.archiveProject = asyncHandler(async (req, res) => {
  const existing = await assertProjectAccess(req.params.id, req.user);
  existing.isArchived = !existing.isArchived;
  if (existing.isArchived) existing.status = 'Archived';
  await existing.save();

  await logActivity({
    userId: req.user._id,
    action: existing.isArchived ? 'Archived Project' : 'Unarchived Project',
    entityType: 'Project',
    entityId: existing._id,
    details: `${existing.isArchived ? 'Archived' : 'Unarchived'} project ${existing.name}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, {
    message: `Project ${existing.isArchived ? 'archived' : 'restored'} successfully`,
    data: existing,
  });
});

exports.deleteProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) return next(new AppError('Project not found', 404));

  await Promise.all([
    Task.deleteMany({ project: project._id }),
    Requirement.deleteMany({ project: project._id }),
    Milestone.deleteMany({ project: project._id }),
    ProjectTeam.deleteMany({ project: project._id }),
  ]);

  await logActivity({
    userId: req.user._id,
    action: 'Deleted Project',
    entityType: 'Project',
    entityId: project._id,
    details: `Deleted project ${project.name}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Project deleted successfully' });
});
