const Setting = require('../models/Setting');
const { sendResponse, asyncHandler } = require('../utils/apiResponse');
const { logActivity } = require('../utils/auditLogger');

exports.getSettings = asyncHandler(async (req, res) => {
  let settings = await Setting.findOne();
  if (!settings) {
    settings = await Setting.create({});
  }
  sendResponse(res, 200, { message: 'Settings retrieved', data: settings });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  let settings = await Setting.findOne();
  if (!settings) {
    settings = new Setting();
  }

  const allowed = [
    'companyName',
    'companyEmail',
    'defaultTaskPriority',
    'allowClientSelfSubmit',
    'requireApprovalBeforeDev',
    'emailNotificationsEnabled',
    'maxUploadSizeMB',
    'sessionTimeoutMinutes',
  ];

  allowed.forEach((f) => {
    if (req.body[f] !== undefined) settings[f] = req.body[f];
  });
  settings.updatedBy = req.user._id;
  await settings.save();

  await logActivity({
    userId: req.user._id,
    action: 'Updated System Settings',
    entityType: 'Settings',
    entityId: settings._id,
    details: 'Updated global portal configuration',
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Settings updated successfully', data: settings });
});
