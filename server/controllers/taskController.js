const Task = require('../models/Task');
const Subtask = require('../models/Subtask');
const Project = require('../models/Project');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { assertProjectAccess, buildProjectScopeFilter } = require('../utils/ownership');
const { logActivity } = require('../utils/auditLogger');
const { createNotification } = require('../services/notificationService');
const { processUploadedFile } = require('../middleware/upload');

const recalculateProjectCompletion = async (projectId) => {
  const [total, completed] = await Promise.all([
    Task.countDocuments({ project: projectId }),
    Task.countDocuments({ project: projectId, status: 'Completed' }),
  ]);
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  await Project.findByIdAndUpdate(projectId, { completionPercentage: pct });
};

exports.getTasks = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination({ ...req.query, limit: req.query.limit || 50 });
  const scopeFilter = buildProjectScopeFilter(req.user);
  const accessibleProjects = await Project.find(scopeFilter).select('_id');
  const projectIds = accessibleProjects.map((p) => p._id);

  const filter = { project: { $in: projectIds } };
  if (req.user.role === 'employee' && req.query.myTasks === 'true') {
    filter.assignedTo = req.user._id;
  }
  if (req.query.project) filter.project = req.query.project;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;
  if (req.query.search) {
    const regex = new RegExp(req.query.search, 'i');
    filter.$or = [{ title: regex }, { taskCode: regex }, { description: regex }];
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate('project', 'name code')
      .populate('requirement', 'title reqCode')
      .populate('assignedTo', 'name email avatar jobTitle')
      .populate('createdBy', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  const taskIds = tasks.map((t) => t._id);
  const subtasks = await Subtask.find({ task: { $in: taskIds } });
  const subtaskMap = {};
  subtasks.forEach((st) => {
    const tid = st.task.toString();
    if (!subtaskMap[tid]) subtaskMap[tid] = [];
    subtaskMap[tid].push(st);
  });

  const enriched = tasks.map((t) => ({
    ...t.toObject(),
    subtasks: subtaskMap[t._id.toString()] || [],
  }));

  sendResponse(res, 200, {
    message: 'Tasks retrieved',
    data: enriched,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.getTaskById = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id)
    .populate('project', 'name code manager')
    .populate('requirement', 'title reqCode')
    .populate('assignedTo', 'name email avatar jobTitle')
    .populate('createdBy', 'name email');

  if (!task) return next(new AppError('Task not found', 404));
  await assertProjectAccess(task.project._id, req.user);

  const subtasks = await Subtask.find({ task: task._id }).populate('assignedTo', 'name avatar');

  sendResponse(res, 200, {
    message: 'Task details retrieved',
    data: { task, subtasks },
  });
});

exports.createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    project: projectId,
    requirement,
    assignedTo,
    priority,
    status,
    startDate,
    dueDate,
    subtasks,
  } = req.body;

  const project = await assertProjectAccess(projectId, req.user);

  const attachments = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await processUploadedFile(file);
      if (uploaded) attachments.push({ ...uploaded, uploadedBy: req.user._id });
    }
  }

  const count = await Task.countDocuments();
  const taskCode = `TSK-${String(count + 1001).padStart(4, '0')}`;

  const task = await Task.create({
    title,
    taskCode,
    description,
    project: project._id,
    requirement: requirement || null,
    assignedTo: assignedTo || null,
    createdBy: req.user._id,
    priority: priority || 'Medium',
    status: status || 'To Do',
    startDate: startDate || new Date(),
    dueDate: dueDate || null,
    attachments,
  });

  if (Array.isArray(subtasks) && subtasks.length > 0) {
    await Subtask.insertMany(
      subtasks
        .filter((s) => s && (typeof s === 'string' ? s.trim() : s.title))
        .map((s) => ({
          task: task._id,
          title: typeof s === 'string' ? s.trim() : s.title,
        }))
    );
  }

  await recalculateProjectCompletion(project._id);

  const populated = await Task.findById(task._id)
    .populate('project', 'name code')
    .populate('assignedTo', 'name email avatar');

  await logActivity({
    userId: req.user._id,
    action: 'Created Task',
    entityType: 'Task',
    entityId: task._id,
    details: `Created task ${taskCode}: ${title}`,
    ipAddress: req.ip,
  });

  if (assignedTo && assignedTo.toString() !== req.user._id.toString()) {
    await createNotification({
      recipientId: assignedTo,
      senderId: req.user._id,
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: `${req.user.name} assigned you task "${title}" (${taskCode})`,
      link: `/tasks`,
      sendEmailAlert: true,
    });
  }

  sendResponse(res, 201, { message: 'Task created successfully', data: populated });
});

exports.updateTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) return next(new AppError('Task not found', 404));
  const project = await assertProjectAccess(task.project, req.user);

  const prevAssignee = task.assignedTo?.toString();
  const prevStatus = task.status;

  const allowed = ['title', 'description', 'requirement', 'assignedTo', 'priority', 'status', 'startDate', 'dueDate', 'progress', 'reviewNotes'];
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) {
      task[f] = req.body[f] === '' && (f === 'assignedTo' || f === 'requirement') ? null : req.body[f];
    }
  });

  if (task.status === 'Completed' && !task.completedAt) {
    task.completedAt = new Date();
    task.progress = 100;
  } else if (task.status !== 'Completed') {
    task.completedAt = null;
  }

  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const uploaded = await processUploadedFile(file);
      if (uploaded) task.attachments.push({ ...uploaded, uploadedBy: req.user._id });
    }
  }

  await task.save();
  await recalculateProjectCompletion(task.project);

  if (task.assignedTo && task.assignedTo.toString() !== prevAssignee && task.assignedTo.toString() !== req.user._id.toString()) {
    await createNotification({
      recipientId: task.assignedTo,
      senderId: req.user._id,
      type: 'task_assigned',
      title: 'Task Assigned',
      message: `You were assigned task "${task.title}"`,
      link: `/tasks`,
    });
  }

  if (prevStatus !== task.status && project.manager && project.manager.toString() !== req.user._id.toString()) {
    await createNotification({
      recipientId: project.manager,
      senderId: req.user._id,
      type: 'task_updated',
      title: `Task ${task.status}`,
      message: `${req.user.name} moved "${task.title}" to ${task.status}`,
      link: `/tasks`,
    });
  }

  await logActivity({
    userId: req.user._id,
    action: 'Updated Task',
    entityType: 'Task',
    entityId: task._id,
    details: `Updated task ${task.taskCode} (status: ${task.status})`,
    ipAddress: req.ip,
  });

  const populated = await Task.findById(task._id)
    .populate('project', 'name code')
    .populate('assignedTo', 'name email avatar');

  sendResponse(res, 200, { message: 'Task updated successfully', data: populated });
});

exports.addSubtask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) return next(new AppError('Task not found', 404));
  await assertProjectAccess(task.project, req.user);

  const subtask = await Subtask.create({
    task: task._id,
    title: req.body.title,
    assignedTo: req.body.assignedTo || null,
  });

  sendResponse(res, 201, { message: 'Subtask added', data: subtask });
});

exports.toggleSubtask = asyncHandler(async (req, res, next) => {
  const subtask = await Subtask.findById(req.params.subtaskId);
  if (!subtask) return next(new AppError('Subtask not found', 404));

  subtask.isCompleted = !subtask.isCompleted;
  subtask.completedAt = subtask.isCompleted ? new Date() : null;
  await subtask.save();

  const allSubtasks = await Subtask.find({ task: subtask.task });
  if (allSubtasks.length > 0) {
    const done = allSubtasks.filter((s) => s.isCompleted).length;
    const progress = Math.round((done / allSubtasks.length) * 100);
    await Task.findByIdAndUpdate(subtask.task, { progress });
  }

  sendResponse(res, 200, { message: 'Subtask updated', data: subtask });
});

exports.deleteTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) return next(new AppError('Task not found', 404));
  await assertProjectAccess(task.project, req.user);

  const projectId = task.project;
  await Subtask.deleteMany({ task: task._id });
  await task.deleteOne();
  await recalculateProjectCompletion(projectId);

  await logActivity({
    userId: req.user._id,
    action: 'Deleted Task',
    entityType: 'Task',
    entityId: task._id,
    details: `Deleted task ${task.taskCode}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Task deleted successfully' });
});
