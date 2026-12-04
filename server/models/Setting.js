const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    companyName: { type: String, default: 'ReqFlow Enterprise Technologies' },
    companyEmail: { type: String, default: 'support@reqflow.io' },
    defaultTaskPriority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    allowClientSelfSubmit: { type: Boolean, default: true },
    requireApprovalBeforeDev: { type: Boolean, default: true },
    emailNotificationsEnabled: { type: Boolean, default: true },
    maxUploadSizeMB: { type: Number, default: 10, min: 1, max: 50 },
    sessionTimeoutMinutes: { type: Number, default: 60, min: 15, max: 1440 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
