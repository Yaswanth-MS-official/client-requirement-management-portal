const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    action: { type: String, required: true, index: true },
    entityType: {
      type: String,
      enum: [
        'Auth',
        'User',
        'Client',
        'Department',
        'Project',
        'Requirement',
        'Task',
        'Team',
        'Document',
        'Milestone',
        'Settings',
      ],
      required: true,
      index: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    details: { type: String, default: '' },
    ipAddress: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ActivityLog', activityLogSchema);
