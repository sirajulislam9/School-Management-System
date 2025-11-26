const mongoose = require('mongoose');

const transportAssignmentSchema = new mongoose.Schema({
  transport: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transport',
    required: true
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Driver',
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  startTime: {
    type: String, // HH:MM format
    required: true
  },
  endTime: {
    type: String, // HH:MM format
    required: true
  },
  routes: [{
    type: String,
    required: true
  }],
  // Backward compatibility fields
  date: {
    type: Date
  },
  route: {
    type: String
  },
  purpose: {
    type: String,
    enum: ['school_pickup', 'school_drop', 'field_trip', 'sports_event', 'other'],
    default: 'other'
  },
  passengers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User' // Can be students, teachers, etc.
  }],
  status: {
    type: String,
    enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  notes: {
    type: String
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

// Compound index to ensure no duplicate assignments for same transport-driver-date range
transportAssignmentSchema.index({ transport: 1, driver: 1, startDate: 1, endDate: 1 }, { unique: true });
transportAssignmentSchema.index({ startDate: 1, endDate: 1, status: 1 });
transportAssignmentSchema.index({ driver: 1, startDate: 1, endDate: 1 });
transportAssignmentSchema.index({ transport: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model('TransportAssignment', transportAssignmentSchema);