const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  name: { type: String, required: true },
  level: { type: String, enum: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'HSC'], required: true },
  section: { type: String, required: true, default: 'A' }, // Add section field
  subjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
  teacherAssignments: [{ // New field for subject-specific teacher assignments
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  }],
  teachers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Keep for backward compatibility
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

module.exports = mongoose.model('Class', classSchema);