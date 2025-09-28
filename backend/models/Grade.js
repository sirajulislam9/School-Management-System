const mongoose = require('mongoose');

const gradeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  examType: {
    type: String,
    enum: ['quiz', 'midterm', 'final', 'assignment', 'project', 'practical'],
    required: true
  },
  examName: { type: String, required: true },
  marksObtained: { type: Number, required: true },
  totalMarks: { type: Number, required: true },
  percentage: { type: Number, min: 0, max: 100 },
  grade: {
    type: String,
    enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'],
    required: true
  },
  remarks: { type: String },
  examDate: { type: Date, required: true },
  academicYear: { type: String, required: true },
  semester: { type: String, enum: ['spring', 'summer', 'fall', 'winter'], required: true },
  isPublished: { type: Boolean, default: false },
  publishedAt: Date,
  weightage: { type: Number, min: 0, max: 100, default: 100 } // For weighted grading
}, { timestamps: true });

// Index for efficient querying
gradeSchema.index({ student: 1, subject: 1, examDate: -1 });
gradeSchema.index({ class: 1, isPublished: 1 });

// Calculate percentage before saving
gradeSchema.pre('save', function(next) {
  if (this.marksObtained && this.totalMarks) {
    this.percentage = (this.marksObtained / this.totalMarks) * 100;
  }
  next();
});

module.exports = mongoose.model('Grade', gradeSchema);