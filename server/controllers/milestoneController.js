const Milestone = require('../models/Milestone');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { assertProjectAccess, buildProjectScopeFilter } = require('../utils/ownership');
const { logActivity } = require('../utils/auditLogger');
const Project = require('../models/Project');

exports.getMilestones = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.project) {
    await assertProjectAccess(req.query.project, req.user);
    filter.project = req.query.project;
  } else {
    const scopeFilter = buildProjectScopeFilter(req.user);
    const projects = await Project.find(scopeFilter).select('_id');
    filter.project = { $in: projects.map((p) => p._id) };
  }

  const milestones = await Milestone.find(filter)
    .populate('project', 'name code status')
    .sort({ dueDate: 1 });

  sendResponse(res, 200, { message: 'Milestones retrieved', data: milestones });
});

exports.createMilestone = asyncHandler(async (req, res) => {
  const { project, title, description, dueDate, status, completionPercentage } = req.body;
  await assertProjectAccess(project, req.user);

  const milestone = await Milestone.create({
    project,
    title,
    description,
    dueDate,
    status: status || 'Pending',
    completionPercentage: completionPercentage || 0,
    createdBy: req.user._id,
  });

  await logActivity({
    userId: req.user._id,
    action: 'Created Milestone',
    entityType: 'Milestone',
    entityId: milestone._id,
    details: `Created milestone "${title}"`,
    ipAddress: req.ip,
  });

  sendResponse(res, 201, { message: 'Milestone created', data: milestone });
});

exports.updateMilestone = asyncHandler(async (req, res, next) => {
  const milestone = await Milestone.findById(req.params.id);
  if (!milestone) return next(new AppError('Milestone not found', 404));

  await assertProjectAccess(milestone.project, req.user);

  const allowed = ['title', 'description', 'dueDate', 'status', 'completionPercentage'];
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) milestone[f] = req.body[f];
  });
  if (milestone.status === 'Completed' && !milestone.completedAt) {
    milestone.completedAt = new Date();
    milestone.completionPercentage = 100;
  }
  await milestone.save();

  sendResponse(res, 200, { message: 'Milestone updated', data: milestone });
});

exports.deleteMilestone = asyncHandler(async (req, res, next) => {
  const milestone = await Milestone.findById(req.params.id);
  if (!milestone) return next(new AppError('Milestone not found', 404));
  await assertProjectAccess(milestone.project, req.user);
  await milestone.deleteOne();
  sendResponse(res, 200, { message: 'Milestone deleted' });
});
