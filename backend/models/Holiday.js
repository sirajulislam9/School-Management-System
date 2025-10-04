const mongoose = require('mongoose');

const holidaySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: false
  },
  type: {
    type: String,
    enum: ['government', 'school', 'religious', 'other'],
    default: 'other'
  },
  description: {
    type: String,
    trim: true
  },
  isRecurring: {
    type: Boolean,
    default: false
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Index for efficient queries
holidaySchema.index({ startDate: 1, endDate: 1 });
holidaySchema.index({ type: 1 });

module.exports = mongoose.model('Holiday', holidaySchema);