const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const User = require('../models/User');
const Client = require('../models/Client');
const Project = require('../models/Project');
const Requirement = require('../models/Requirement');
const Task = require('../models/Task');
const Milestone = require('../models/Milestone');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { sendResponse, asyncHandler } = require('../utils/apiResponse');
const { buildProjectScopeFilter } = require('../utils/ownership');

exports.getDashboardStats = asyncHandler(async (req, res) => {
  const role = req.user.role;
  const scopeFilter = buildProjectScopeFilter(req.user);
  const scopedProjects = await Project.find(scopeFilter).select('_id status name code completionPercentage expectedCompletionDate client manager');
  const projectIds = scopedProjects.map((p) => p._id);
  const now = new Date();
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  if (role === 'admin') {
    const [
      totalClients,
      totalEmployees,
      activeProjects,
      completedProjects,
      pendingRequirements,
      overdueTasks,
      projectStatusDist,
      recentActivities,
      monthlyProjects,
    ] = await Promise.all([
      Client.countDocuments(),
      User.countDocuments({ role: { $in: ['employee', 'manager'] }, isActive: true }),
      Project.countDocuments({ status: 'Active', isArchived: false }),
      Project.countDocuments({ status: 'Completed' }),
      Requirement.countDocuments({ status: { $in: ['Submitted', 'Under Review', 'Changes Requested'] } }),
      Task.countDocuments({ status: { $ne: 'Completed' }, dueDate: { $lt: now } }),
      Project.aggregate([{ $match: { isArchived: false } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      ActivityLog.find().populate('user', 'name role avatar').sort({ createdAt: -1 }).limit(10),
      Project.aggregate([
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            projects: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
    ]);

    return sendResponse(res, 200, {
      message: 'Admin dashboard stats',
      data: {
        kpis: { totalClients, totalEmployees, activeProjects, completedProjects, pendingRequirements, overdueTasks },
        projectStatusDist: projectStatusDist.map((s) => ({ name: s._id, value: s.count })),
        recentActivities,
        monthlyAnalytics: monthlyProjects.map((m) => ({
          month: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
          projects: m.projects,
          completed: m.completed,
        })),
      },
    });
  }

  if (role === 'manager') {
    const [activeRequirements, pendingApprovals, overdueTasks, upcomingDeadlines, taskStats, teamWorkload] = await Promise.all([
      Requirement.countDocuments({ project: { $in: projectIds }, status: { $in: ['Submitted', 'Under Review', 'In Progress'] } }),
      Requirement.countDocuments({ project: { $in: projectIds }, status: { $in: ['Submitted', 'Under Review'] } }),
      Task.countDocuments({ project: { $in: projectIds }, status: { $ne: 'Completed' }, dueDate: { $lt: now } }),
      Task.find({ project: { $in: projectIds }, status: { $ne: 'Completed' }, dueDate: { $gte: now, $lte: nextWeek } })
        .populate('project', 'name')
        .populate('assignedTo', 'name')
        .sort({ dueDate: 1 })
        .limit(8),
      Task.aggregate([
        { $match: { project: { $in: projectIds } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { project: { $in: projectIds }, assignedTo: { $ne: null } } },
        {
          $group: {
            _id: '$assignedTo',
            total: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          },
        },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
        { $project: { name: '$user.name', total: 1, completed: 1 } },
      ]),
    ]);

    return sendResponse(res, 200, {
      message: 'Manager dashboard stats',
      data: {
        kpis: {
          assignedProjects: scopedProjects.length,
          activeRequirements,
          pendingApprovals,
          overdueTasks,
        },
        projects: scopedProjects.slice(0, 6),
        upcomingDeadlines,
        taskStats: taskStats.map((t) => ({ name: t._id, value: t.count })),
        teamWorkload,
      },
    });
  }

  if (role === 'employee') {
    const [myTasks, pendingTasks, completedTasks, upcomingDeadlines, recentNotifications] = await Promise.all([
      Task.countDocuments({ assignedTo: req.user._id }),
      Task.countDocuments({ assignedTo: req.user._id, status: { $ne: 'Completed' } }),
      Task.countDocuments({ assignedTo: req.user._id, status: 'Completed' }),
      Task.find({ assignedTo: req.user._id, status: { $ne: 'Completed' } })
        .populate('project', 'name code')
        .sort({ dueDate: 1 })
        .limit(8),
      Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(6),
    ]);

    return sendResponse(res, 200, {
      message: 'Employee dashboard stats',
      data: {
        kpis: {
          assignedProjects: scopedProjects.length,
          myTasks,
          pendingTasks,
          completedTasks,
        },
        upcomingDeadlines,
        recentNotifications,
        projects: scopedProjects.slice(0, 6),
      },
    });
  }

  // Client dashboard
  const [pendingApprovals, recentMilestones, recentNotifications] = await Promise.all([
    Requirement.countDocuments({ project: { $in: projectIds }, status: { $in: ['Submitted', 'Under Review', 'Changes Requested'] } }),
    Milestone.find({ project: { $in: projectIds } }).populate('project', 'name').sort({ dueDate: 1 }).limit(6),
    Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(6),
  ]);

  const activeProjects = scopedProjects.filter((p) => p.status !== 'Completed' && p.status !== 'Archived').length;
  const completedProjects = scopedProjects.filter((p) => p.status === 'Completed').length;

  return sendResponse(res, 200, {
    message: 'Client dashboard stats',
    data: {
      kpis: {
        totalProjects: scopedProjects.length,
        activeProjects,
        completedProjects,
        pendingApprovals,
      },
      projects: scopedProjects,
      recentMilestones,
      recentNotifications,
    },
  });
});

exports.getReports = asyncHandler(async (req, res) => {
  const scopeFilter = buildProjectScopeFilter(req.user);
  const projects = await Project.find(scopeFilter).populate('client', 'companyName').populate('manager', 'name');
  const projectIds = projects.map((p) => p._id);

  const [requirementsByStatus, tasksByStatus, overdueTasks, employeePerformance] = await Promise.all([
    Requirement.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.find({ project: { $in: projectIds }, status: { $ne: 'Completed' }, dueDate: { $lt: new Date() } })
      .populate('project', 'name code')
      .populate('assignedTo', 'name email')
      .sort({ dueDate: 1 })
      .limit(25),
    Task.aggregate([
      { $match: { project: { $in: projectIds }, assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          totalTasks: { $sum: 1 },
          completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
        },
      },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      {
        $project: {
          name: '$user.name',
          email: '$user.email',
          totalTasks: 1,
          completedTasks: 1,
          inProgressTasks: 1,
          completionRate: {
            $cond: [{ $gt: ['$totalTasks', 0] }, { $round: [{ $multiply: [{ $divide: ['$completedTasks', '$totalTasks'] }, 100] }, 0] }, 0],
          },
        },
      },
    ]),
  ]);

  sendResponse(res, 200, {
    message: 'Reports generated',
    data: {
      projects,
      requirementsByStatus: requirementsByStatus.map((r) => ({ name: r._id, value: r.count })),
      tasksByStatus: tasksByStatus.map((t) => ({ name: t._id, value: t.count })),
      overdueTasks,
      employeePerformance,
    },
  });
});

exports.exportPDF = asyncHandler(async (req, res) => {
  const scopeFilter = buildProjectScopeFilter(req.user);
  const projects = await Project.find(scopeFilter).populate('client', 'companyName').populate('manager', 'name');
  const projectIds = projects.map((p) => p._id);
  const requirements = await Requirement.find({ project: { $in: projectIds } }).populate('project', 'name');

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="crmp-executive-report.pdf"');
  doc.pipe(res);

  doc.fontSize(20).text('ReqFlow Enterprise — Project & Requirement Report', { align: 'left' });
  doc.fontSize(10).fillColor('#666').text(`Generated on: ${new Date().toLocaleString()} | Generated by: ${req.user.name}`);
  doc.moveDown(1.5);

  doc.fontSize(14).fillColor('#111').text('1. Projects Summary');
  doc.moveDown(0.5);
  projects.forEach((p, idx) => {
    doc.fontSize(10).fillColor('#222').text(
      `${idx + 1}. ${p.name} (${p.code || ''}) — Client: ${p.client?.companyName || 'N/A'} | Status: ${p.status} | Progress: ${p.completionPercentage}%`
    );
  });

  doc.moveDown(1.5);
  doc.fontSize(14).fillColor('#111').text('2. Requirements Summary');
  doc.moveDown(0.5);
  requirements.slice(0, 40).forEach((r, idx) => {
    doc.fontSize(10).fillColor('#222').text(
      `${idx + 1}. [${r.reqCode}] ${r.title} — Project: ${r.project?.name || 'N/A'} | Priority: ${r.priority} | Status: ${r.status}`
    );
  });

  doc.end();
});

exports.exportExcel = asyncHandler(async (req, res) => {
  const scopeFilter = buildProjectScopeFilter(req.user);
  const projects = await Project.find(scopeFilter).populate('client', 'companyName').populate('manager', 'name');
  const projectIds = projects.map((p) => p._id);
  const requirements = await Requirement.find({ project: { $in: projectIds } }).populate('project', 'name');
  const tasks = await Task.find({ project: { $in: projectIds } }).populate('project', 'name').populate('assignedTo', 'name');

  const workbook = new ExcelJS.Workbook();
  const projSheet = workbook.addWorksheet('Projects');
  projSheet.columns = [
    { header: 'Code', key: 'code', width: 14 },
    { header: 'Project Name', key: 'name', width: 30 },
    { header: 'Client', key: 'client', width: 25 },
    { header: 'Manager', key: 'manager', width: 22 },
    { header: 'Status', key: 'status', width: 15 },
    { header: 'Priority', key: 'priority', width: 14 },
    { header: 'Completion %', key: 'completion', width: 15 },
  ];
  projects.forEach((p) => {
    projSheet.addRow({
      code: p.code,
      name: p.name,
      client: p.client?.companyName || '',
      manager: p.manager?.name || '',
      status: p.status,
      priority: p.priority,
      completion: p.completionPercentage,
    });
  });

  const reqSheet = workbook.addWorksheet('Requirements');
  reqSheet.columns = [
    { header: 'Code', key: 'code', width: 14 },
    { header: 'Title', key: 'title', width: 35 },
    { header: 'Project', key: 'project', width: 25 },
    { header: 'Category', key: 'category', width: 15 },
    { header: 'Priority', key: 'priority', width: 14 },
    { header: 'Status', key: 'status', width: 18 },
  ];
  requirements.forEach((r) => {
    reqSheet.addRow({
      code: r.reqCode,
      title: r.title,
      project: r.project?.name || '',
      category: r.category,
      priority: r.priority,
      status: r.status,
    });
  });

  const taskSheet = workbook.addWorksheet('Tasks');
  taskSheet.columns = [
    { header: 'Code', key: 'code', width: 14 },
    { header: 'Title', key: 'title', width: 35 },
    { header: 'Project', key: 'project', width: 25 },
    { header: 'Assigned To', key: 'assignedTo', width: 22 },
    { header: 'Priority', key: 'priority', width: 14 },
    { header: 'Status', key: 'status', width: 16 },
  ];
  tasks.forEach((t) => {
    taskSheet.addRow({
      code: t.taskCode,
      title: t.title,
      project: t.project?.name || '',
      assignedTo: t.assignedTo?.name || 'Unassigned',
      priority: t.priority,
      status: t.status,
    });
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="crmp-executive-report.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
});
