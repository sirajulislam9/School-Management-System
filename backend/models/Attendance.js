const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  date: { type: Date, required: true },
  records: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    present: { type: Boolean, default: false },
  }],
}, { timestamps: true });

module.exports = mongoose.model('Attendance', attendanceSchema);