const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({ userId, action, entityType, entityId = null, details = '', ipAddress = '', metadata = {} }) => {
  try {
    await ActivityLog.create({
      user: userId || null,
      action,
      entityType,
      entityId,
      details,
      ipAddress,
      metadata,
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
};

module.exports = { logActivity };
