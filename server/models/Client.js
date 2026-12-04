const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: [true, 'Company name is required'], trim: true, index: true },
    contactPerson: { type: String, required: [true, 'Contact person is required'], trim: true },
    email: { type: String, required: [true, 'Email is required'], lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    industryType: { type: String, trim: true, default: 'Technology' },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Onboarding'],
      default: 'Active',
      index: true,
    },
    assignedManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    userAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

clientSchema.index({ companyName: 'text', contactPerson: 'text', email: 'text' });

module.exports = mongoose.model('Client', clientSchema);
