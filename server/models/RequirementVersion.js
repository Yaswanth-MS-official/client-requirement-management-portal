const mongoose = require('mongoose');

const requirementVersionSchema = new mongoose.Schema(
  {
    requirement: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true, index: true },
    versionNumber: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String },
    businessObjectives: { type: String, default: '' },
    functionalRequirements: { type: String, default: '' },
    nonFunctionalRequirements: { type: String, default: '' },
    priority: { type: String },
    status: { type: String },
    changeSummary: { type: String, default: 'Initial version' },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('RequirementVersion', requirementVersionSchema);
