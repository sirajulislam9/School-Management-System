const mongoose = require('mongoose');

const attendanceReportSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  month: { type: Number, required: true }, // 1-12
  year: { type: Number, required: true },
  totalPresent: { type: Number, default: 0 },
  totalAbsent: { type: Number, default: 0 },
  totalDays: { type: Number, default: 0 },
  workingDays: { type: Number, default: 0 }, // Excluding holidays and weekends
  percentage: { type: Number, default: 0 },
  feedback: {
    type: String,
    enum: ['Outstanding', 'Good', 'Average', 'Warned'],
    default: 'Average'
  },
  summary: { type: String }, // Monthly summary notes
  generatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('AttendanceReport', attendanceReportSchema);