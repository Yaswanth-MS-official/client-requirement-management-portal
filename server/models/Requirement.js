const mongoose = require('mongoose');

const approvalHistorySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['Created', 'Submitted', 'Under Review', 'Approved', 'Changes Requested', 'In Progress', 'Completed', 'Updated'],
      required: true,
    },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    comment: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const requirementSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Requirement title is required'], trim: true },
    reqCode: { type: String, trim: true, uppercase: true },
    description: { type: String, required: [true, 'Description is required'] },
    category: {
      type: String,
      enum: ['Feature', 'Enhancement', 'Bug Fix', 'UI/UX', 'Integration', 'Security', 'Performance', 'Other'],
      default: 'Feature',
    },
    businessObjectives: { type: String, default: '' },
    functionalRequirements: { type: String, default: '' },
    nonFunctionalRequirements: { type: String, default: '' },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['Draft', 'Submitted', 'Under Review', 'Approved', 'Changes Requested', 'In Progress', 'Completed'],
      default: 'Draft',
      index: true,
    },
    expectedDeliveryDate: { type: Date, default: null },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    attachments: [
      {
        filename: String,
        originalName: String,
        url: String,
        mimetype: String,
        size: Number,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    currentVersion: { type: Number, default: 1 },
    approvalHistory: [approvalHistorySchema],
  },
  { timestamps: true }
);

requirementSchema.index({ title: 'text', description: 'text', reqCode: 'text' });

module.exports = mongoose.model('Requirement', requirementSchema);
