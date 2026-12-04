const mongoose = require('mongoose');

const projectTeamSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    roleInProject: {
      type: String,
      enum: ['Project Manager', 'Tech Lead', 'Developer', 'Designer', 'QA Engineer', 'Business Analyst'],
      default: 'Developer',
    },
    allocationPercentage: { type: Number, default: 100, min: 10, max: 100 },
    assignedAt: { type: Date, default: Date.now },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

projectTeamSchema.index({ project: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('ProjectTeam', projectTeamSchema);
