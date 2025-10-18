const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  subject_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ['marked', 'pending'], default: 'marked' },
  records: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['present', 'absent'], required: true },
  }],
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Teacher who marked
  editableUntil: { type: Date, default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) }, // 24 hours from creation
}, { timestamps: true });

module.exports = mongoose.model('Attendance', attendanceSchema);