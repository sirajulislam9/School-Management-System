const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dueDate: Date,
  scheduledReleaseDate: Date,
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  submissions: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    submittedAt: Date,
    content: String,
    file: {
      filename: String,
      originalName: String,
      mimetype: String,
      size: Number,
      path: String
    },
    fileUrl: String,
    status: { type: String, enum: ['submitted', 'graded'], default: 'submitted' },
    grade: String,
    feedback: String,
    gradedAt: Date
  }],
}, { timestamps: true });

module.exports = mongoose.model('Assignment', assignmentSchema);