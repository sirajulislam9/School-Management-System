const mongoose = require('mongoose');
const noticeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: String,
  type: { type: String, enum: ['academic', 'teacher', 'student', 'general', 'administrative', 'parent', 'assignment', 'student_query'], default: 'general' },
  targetRoles: [{ type: String, enum: ['teacher', 'student', 'admin'] }],
  targetTeacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // For student-to-teacher notifications
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Who created the notice
  pinned: { type: Boolean, default: false },
  scheduledDate: { type: Date },
  published: { type: Boolean, default: true },
  attachments: [{
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now }
  }],
}, { timestamps: true });

module.exports = mongoose.model('Notice', noticeSchema);