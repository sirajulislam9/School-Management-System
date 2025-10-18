const mongoose = require('mongoose');

const examScheduleSchema = new mongoose.Schema({
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  class: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  startTime: {
    type: String,
    required: true
  },
  endTime: {
    type: String,
    required: true
  },
  room: {
    type: String,
    required: true
  },
  proctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  examType: {
    type: String,
    enum: ['midterm', 'final', 'quiz', 'practical'],
    default: 'midterm'
  },
  status: {
    type: String,
    enum: ['scheduled', 'ongoing', 'completed', 'cancelled'],
    default: 'scheduled'
  }
}, { timestamps: true });

// Index for efficient queries
examScheduleSchema.index({ date: 1, room: 1 });
examScheduleSchema.index({ class: 1, date: 1 });
examScheduleSchema.index({ proctor: 1, date: 1 });

module.exports = mongoose.model('ExamSchedule', examScheduleSchema);