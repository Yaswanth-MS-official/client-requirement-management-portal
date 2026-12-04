const User = require('../models/User');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { logActivity } = require('../utils/auditLogger');

exports.getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query);
  const filter = {};

  if (req.query.role) filter.role = req.query.role;
  if (req.query.department) filter.department = req.query.department;
  if (req.query.isActive !== undefined && req.query.isActive !== '') {
    filter.isActive = req.query.isActive === 'true';
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search, 'i');
    filter.$or = [{ name: regex }, { email: regex }, { jobTitle: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .populate('department', 'name')
      .populate('clientProfile', 'companyName')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  sendResponse(res, 200, {
    message: 'Users retrieved',
    data: users,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.getUserById = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id)
    .populate('department', 'name')
    .populate('clientProfile', 'companyName');
  if (!user) return next(new AppError('User not found', 404));

  const [assignedTasks, completedTasks, activeProjects] = await Promise.all([
    Task.countDocuments({ assignedTo: user._id, status: { $ne: 'Completed' } }),
    Task.countDocuments({ assignedTo: user._id, status: 'Completed' }),
    Project.countDocuments({ $or: [{ manager: user._id }, { teamMembers: user._id }], isArchived: false }),
  ]);

  sendResponse(res, 200, {
    message: 'User details retrieved',
    data: { user, stats: { assignedTasks, completedTasks, activeProjects } },
  });
});

exports.createUser = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, phone, jobTitle, department, availability, clientProfile } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return next(new AppError('A user with this email already exists', 409));
  }

  const user = await User.create({
    name,
    email,
    password: password || 'Welcome@123',
    role: role || 'employee',
    phone,
    jobTitle,
    department: department || null,
    clientProfile: clientProfile || null,
    availability: availability || 'Available',
  });

  const populated = await User.findById(user._id).populate('department', 'name');

  await logActivity({
    userId: req.user._id,
    action: 'Created User',
    entityType: 'User',
    entityId: user._id,
    details: `Created ${user.role} account for ${user.name} (${user.email})`,
    ipAddress: req.ip,
  });

  sendResponse(res, 201, { message: 'User created successfully', data: populated });
});

exports.updateUser = asyncHandler(async (req, res, next) => {
  const allowedFields = ['name', 'phone', 'jobTitle', 'department', 'role', 'availability', 'isActive', 'clientProfile'];
  const updates = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field] === '' ? null : req.body[field];
    }
  });

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).populate('department', 'name');

  if (!user) return next(new AppError('User not found', 404));

  await logActivity({
    userId: req.user._id,
    action: 'Updated User',
    entityType: 'User',
    entityId: user._id,
    details: `Updated user ${user.name}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'User updated successfully', data: user });
});

exports.toggleUserStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  if (user._id.toString() === req.user._id.toString()) {
    return next(new AppError('You cannot deactivate your own account', 400));
  }

  user.isActive = !user.isActive;
  await user.save({ validateBeforeSave: false });

  await logActivity({
    userId: req.user._id,
    action: user.isActive ? 'Activated User' : 'Deactivated User',
    entityType: 'User',
    entityId: user._id,
    details: `${user.isActive ? 'Activated' : 'Deactivated'} ${user.name}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, {
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
    data: user,
  });
});

exports.deleteUser = asyncHandler(async (req, res, next) => {
  if (req.params.id === req.user._id.toString()) {
    return next(new AppError('You cannot delete your own account', 400));
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return next(new AppError('User not found', 404));

  await logActivity({
    userId: req.user._id,
    action: 'Deleted User',
    entityType: 'User',
    entityId: user._id,
    details: `Deleted user ${user.name} (${user.email})`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'User deleted successfully' });
});
