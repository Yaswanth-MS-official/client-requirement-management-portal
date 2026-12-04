const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Project name is required'], trim: true },
    code: { type: String, trim: true, uppercase: true },
    description: { type: String, default: '' },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    teamMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    startDate: { type: Date, required: true },
    expectedCompletionDate: { type: Date, required: true },
    budget: { type: Number, default: 0, min: 0 },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['Planning', 'Active', 'On Hold', 'Completed', 'Archived'],
      default: 'Planning',
      index: true,
    },
    completionPercentage: { type: Number, default: 0, min: 0, max: 100 },
    isArchived: { type: Boolean, default: false, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

projectSchema.index({ name: 'text', description: 'text', code: 'text' });

module.exports = mongoose.model('Project', projectSchema);
