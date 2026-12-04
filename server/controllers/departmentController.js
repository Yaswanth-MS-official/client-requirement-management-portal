const Department = require('../models/Department');
const User = require('../models/User');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { logActivity } = require('../utils/auditLogger');

exports.getDepartments = asyncHandler(async (req, res) => {
  const departments = await Department.find().populate('head', 'name email avatar').sort({ name: 1 });

  const counts = await User.aggregate([
    { $match: { department: { $ne: null } } },
    { $group: { _id: '$department', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.count]));

  const enriched = departments.map((dept) => ({
    ...dept.toObject(),
    memberCount: countMap[dept._id.toString()] || 0,
  }));

  sendResponse(res, 200, { message: 'Departments retrieved', data: enriched });
});

exports.createDepartment = asyncHandler(async (req, res) => {
  const { name, description, head } = req.body;
  const dept = await Department.create({ name, description, head: head || null });
  const populated = await Department.findById(dept._id).populate('head', 'name email');

  await logActivity({
    userId: req.user._id,
    action: 'Created Department',
    entityType: 'Department',
    entityId: dept._id,
    details: `Created department ${dept.name}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 201, { message: 'Department created', data: populated });
});

exports.updateDepartment = asyncHandler(async (req, res, next) => {
  const { name, description, head, isActive } = req.body;
  const dept = await Department.findByIdAndUpdate(
    req.params.id,
    { name, description, head: head || null, isActive },
    { new: true, runValidators: true }
  ).populate('head', 'name email');

  if (!dept) return next(new AppError('Department not found', 404));

  await logActivity({
    userId: req.user._id,
    action: 'Updated Department',
    entityType: 'Department',
    entityId: dept._id,
    details: `Updated department ${dept.name}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Department updated', data: dept });
});

exports.deleteDepartment = asyncHandler(async (req, res, next) => {
  const dept = await Department.findByIdAndDelete(req.params.id);
  if (!dept) return next(new AppError('Department not found', 404));

  await User.updateMany({ department: dept._id }, { $set: { department: null } });

  await logActivity({
    userId: req.user._id,
    action: 'Deleted Department',
    entityType: 'Department',
    entityId: dept._id,
    details: `Deleted department ${dept.name}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Department deleted' });
});
