const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  academicYear: { type: String, required: true },
  semester: { type: String, enum: ['spring', 'summer', 'fall', 'winter'], required: true },
  subjectResults: [{
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    grades: [{
      examType: { type: String, enum: ['quiz', 'midterm', 'final', 'assignment', 'project', 'practical'], required: true },
      marksObtained: { type: Number, required: true },
      totalMarks: { type: Number, required: true },
      percentage: { type: Number, min: 0, max: 100 },
      grade: { type: String, enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'], required: true },
      weightage: { type: Number, min: 0, max: 100, default: 100 },
      examDate: { type: Date, required: true }
    }],
    finalGrade: { type: String, enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'] },
    finalPercentage: { type: Number, min: 0, max: 100 },
    gpa: { type: Number, min: 0, max: 4.0 },
    remarks: { type: String }
  }],
  overallGPA: { type: Number, min: 0, max: 4.0 },
  overallPercentage: { type: Number, min: 0, max: 100 },
  overallGrade: { type: String, enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'] },
  rank: { type: Number },
  totalSubjects: { type: Number, default: 0 },
  passedSubjects: { type: Number, default: 0 },
  failedSubjects: { type: Number, default: 0 },
  status: { type: String, enum: ['pass', 'fail', 'incomplete'], default: 'incomplete' },
  isPublished: { type: Boolean, default: false },
  publishedAt: Date,
  publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  comments: { type: String },
  attendancePercentage: { type: Number, min: 0, max: 100 },
  conductGrade: { type: String, enum: ['Excellent', 'Very Good', 'Good', 'Satisfactory', 'Needs Improvement'] }
}, { timestamps: true });

// Indexes for efficient querying
resultSchema.index({ student: 1, academicYear: -1, semester: -1 });
resultSchema.index({ class: 1, isPublished: 1 });
resultSchema.index({ academicYear: 1, semester: 1 });

// Calculate GPA from grade
resultSchema.methods.calculateGPA = function(grade) {
  const gradePoints = {
    'A+': 4.0, 'A': 4.0, 'A-': 3.7,
    'B+': 3.3, 'B': 3.0, 'B-': 2.7,
    'C+': 2.3, 'C': 2.0, 'C-': 1.7,
    'D+': 1.3, 'D': 1.0, 'F': 0.0
  };
  return gradePoints[grade] || 0.0;
};

// Calculate overall results
resultSchema.methods.calculateOverallResults = function() {
  if (!this.subjectResults || this.subjectResults.length === 0) return;

  let totalGPA = 0;
  let totalPercentage = 0;
  let passedCount = 0;
  let failedCount = 0;

  this.subjectResults.forEach(subjectResult => {
    if (subjectResult.gpa !== undefined) {
      totalGPA += subjectResult.gpa;
    }
    if (subjectResult.finalPercentage !== undefined) {
      totalPercentage += subjectResult.finalPercentage;
    }
    if (subjectResult.finalGrade && subjectResult.finalGrade !== 'F') {
      passedCount++;
    } else if (subjectResult.finalGrade === 'F') {
      failedCount++;
    }
  });

  this.totalSubjects = this.subjectResults.length;
  this.passedSubjects = passedCount;
  this.failedSubjects = failedCount;
  this.overallGPA = totalGPA / this.subjectResults.length;
  this.overallPercentage = totalPercentage / this.subjectResults.length;

  // Determine overall grade based on GPA
  if (this.overallGPA >= 3.7) this.overallGrade = 'A+';
  else if (this.overallGPA >= 3.3) this.overallGrade = 'A';
  else if (this.overallGPA >= 3.0) this.overallGrade = 'A-';
  else if (this.overallGPA >= 2.7) this.overallGrade = 'B+';
  else if (this.overallGPA >= 2.3) this.overallGrade = 'B';
  else if (this.overallGPA >= 2.0) this.overallGrade = 'B-';
  else if (this.overallGPA >= 1.7) this.overallGrade = 'C+';
  else if (this.overallGPA >= 1.3) this.overallGrade = 'C';
  else if (this.overallGPA >= 1.0) this.overallGrade = 'C-';
  else if (this.overallGPA >= 0.7) this.overallGrade = 'D+';
  else if (this.overallGPA >= 0.3) this.overallGrade = 'D';
  else this.overallGrade = 'F';

  // Determine status
  this.status = this.failedSubjects === 0 ? 'pass' : 'fail';
};

// Calculate subject results from grades
resultSchema.methods.calculateSubjectResults = function() {
  this.subjectResults.forEach(subjectResult => {
    if (!subjectResult.grades || subjectResult.grades.length === 0) return;

    let weightedSum = 0;
    let totalWeight = 0;

    subjectResult.grades.forEach(grade => {
      const weight = grade.weightage || 100;
      weightedSum += (grade.percentage * weight);
      totalWeight += weight;
    });

    subjectResult.finalPercentage = totalWeight > 0 ? weightedSum / totalWeight : 0;
    subjectResult.gpa = this.calculateGPA(subjectResult.finalGrade);

    // Determine final grade based on percentage
    if (subjectResult.finalPercentage >= 90) subjectResult.finalGrade = 'A+';
    else if (subjectResult.finalPercentage >= 85) subjectResult.finalGrade = 'A';
    else if (subjectResult.finalPercentage >= 80) subjectResult.finalGrade = 'A-';
    else if (subjectResult.finalPercentage >= 75) subjectResult.finalGrade = 'B+';
    else if (subjectResult.finalPercentage >= 70) subjectResult.finalGrade = 'B';
    else if (subjectResult.finalPercentage >= 65) subjectResult.finalGrade = 'B-';
    else if (subjectResult.finalPercentage >= 60) subjectResult.finalGrade = 'C+';
    else if (subjectResult.finalPercentage >= 55) subjectResult.finalGrade = 'C';
    else if (subjectResult.finalPercentage >= 50) subjectResult.finalGrade = 'C-';
    else if (subjectResult.finalPercentage >= 45) subjectResult.finalGrade = 'D+';
    else if (subjectResult.finalPercentage >= 40) subjectResult.finalGrade = 'D';
    else subjectResult.finalGrade = 'F';
  });
};

module.exports = mongoose.model('Result', resultSchema);