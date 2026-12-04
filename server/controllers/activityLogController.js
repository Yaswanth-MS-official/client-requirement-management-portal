const ActivityLog = require('../models/ActivityLog');
const { sendResponse, asyncHandler } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

exports.getActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination({ ...req.query, limit: req.query.limit || 20 });
  const filter = {};

  if (req.query.entityType) filter.entityType = req.query.entityType;
  if (req.query.user) filter.user = req.query.user;
  if (req.query.search) {
    const regex = new RegExp(req.query.search, 'i');
    filter.$or = [{ action: regex }, { details: regex }];
  }

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('user', 'name email role avatar')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments(filter),
  ]);

  sendResponse(res, 200, {
    message: 'Activity logs retrieved',
    data: logs,
    meta: buildPaginationMeta(total, page, limit),
  });
});
