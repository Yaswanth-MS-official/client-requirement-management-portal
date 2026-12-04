const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Task title is required'], trim: true },
    taskCode: { type: String, trim: true, uppercase: true },
    description: { type: String, default: '' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    requirement: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', default: null },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['To Do', 'In Progress', 'In Review', 'Completed'],
      default: 'To Do',
      index: true,
    },
    startDate: { type: Date, default: Date.now },
    dueDate: { type: Date, default: null, index: true },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    attachments: [
      {
        filename: String,
        originalName: String,
        url: String,
        mimetype: String,
        size: Number,
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    reviewNotes: { type: String, default: '' },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

taskSchema.index({ title: 'text', description: 'text', taskCode: 'text' });

module.exports = mongoose.model('Task', taskSchema);
