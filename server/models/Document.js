const mongoose = require('mongoose');

const documentVersionSchema = new mongoose.Schema(
  {
    versionNumber: { type: Number, required: true },
    url: { type: String, required: true },
    filename: { type: String, required: true },
    size: { type: Number, default: 0 },
    mimetype: { type: String, default: '' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedAt: { type: Date, default: Date.now },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Document title is required'], trim: true },
    description: { type: String, default: '' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    requirement: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', default: null },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    category: {
      type: String,
      enum: ['Specification', 'Design', 'Contract', 'Deliverable', 'Reference', 'Other'],
      default: 'Reference',
    },
    currentVersion: { type: Number, default: 1 },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    url: { type: String, required: true },
    cloudinaryPublicId: { type: String, default: '' },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    versions: [documentVersionSchema],
  },
  { timestamps: true }
);

documentSchema.index({ title: 'text', originalName: 'text' });

module.exports = mongoose.model('Document', documentSchema);
