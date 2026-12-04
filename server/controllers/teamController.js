const ProjectTeam = require('../models/ProjectTeam');
const Project = require('../models/Project');
const User = require('../models/User');
const Task = require('../models/Task');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { logActivity } = require('../utils/auditLogger');

exports.getTeamOverview = asyncHandler(async (req, res) => {
  const userFilter = { role: { $in: ['manager', 'employee'] }, isActive: true };
  if (req.query.department) userFilter.department = req.query.department;

  const members = await User.find(userFilter).populate('department', 'name').sort({ name: 1 });

  const [taskStats, projectAssignments] = await Promise.all([
    Task.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          totalTasks: { $sum: 1 },
          completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
          overdueTasks: {
            $sum: {
              $cond: [
                { $and: [{ $ne: ['$status', 'Completed'] }, { $lt: ['$dueDate', new Date()] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    ProjectTeam.find().populate('project', 'name status code'),
  ]);

  const taskMap = Object.fromEntries(taskStats.map((t) => [t._id.toString(), t]));
  const assignMap = {};
  projectAssignments.forEach((a) => {
    const uid = a.user.toString();
    if (!assignMap[uid]) assignMap[uid] = [];
    if (a.project) {
      assignMap[uid].push({
        assignmentId: a._id,
        project: a.project,
        roleInProject: a.roleInProject,
        allocationPercentage: a.allocationPercentage,
      });
    }
  });

  const data = members.map((m) => {
    const uid = m._id.toString();
    const stats = taskMap[uid] || { totalTasks: 0, completedTasks: 0, inProgressTasks: 0, overdueTasks: 0 };
    const assignments = assignMap[uid] || [];
    const totalAllocation = assignments.reduce((sum, a) => sum + (a.allocationPercentage || 0), 0);
    return {
      ...m.toObject(),
      workload: stats,
      assignments,
      totalAllocation,
    };
  });

  sendResponse(res, 200, { message: 'Team overview retrieved', data });
});

exports.getProjectTeam = asyncHandler(async (req, res) => {
  const assignments = await ProjectTeam.find({ project: req.params.projectId })
    .populate('user', 'name email role jobTitle avatar availability department')
    .populate('assignedBy', 'name');
  sendResponse(res, 200, { message: 'Project team retrieved', data: assignments });
});

exports.assignToProject = asyncHandler(async (req, res, next) => {
  const { projectId, userId, roleInProject, allocationPercentage } = req.body;

  const project = await Project.findById(projectId);
  if (!project) return next(new AppError('Project not found', 404));

  const assignment = await ProjectTeam.findOneAndUpdate(
    { project: projectId, user: userId },
    {
      project: projectId,
      user: userId,
      roleInProject: roleInProject || 'Developer',
      allocationPercentage: allocationPercentage || 100,
      assignedBy: req.user._id,
    },
    { upsert: true, new: true, runValidators: true }
  ).populate('user', 'name email role jobTitle avatar');

  if (!project.teamMembers.some((id) => id.toString() === userId.toString())) {
    project.teamMembers.push(userId);
    await project.save();
  }

  await logActivity({
    userId: req.user._id,
    action: 'Assigned Team Member',
    entityType: 'Team',
    entityId: project._id,
    details: `Assigned ${assignment.user.name} as ${assignment.roleInProject} to ${project.name}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 201, { message: 'Team member assigned to project', data: assignment });
});

exports.removeFromProject = asyncHandler(async (req, res, next) => {
  const assignment = await ProjectTeam.findByIdAndDelete(req.params.id);
  if (!assignment) return next(new AppError('Team assignment not found', 404));

  await Project.findByIdAndUpdate(assignment.project, {
    $pull: { teamMembers: assignment.user },
  });

  await logActivity({
    userId: req.user._id,
    action: 'Removed Team Member',
    entityType: 'Team',
    entityId: assignment.project,
    details: `Removed team member from project`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Team member removed from project' });
});
