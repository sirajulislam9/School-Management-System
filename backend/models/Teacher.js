const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  teacherId: {
    type: String,
    required: true,
    unique: true
  },
  profilePhoto: {
    filename: { type: String },
    originalName: { type: String },
    mimetype: { type: String },
    size: { type: Number },
    path: { type: String }
  },
  name: {
    type: String,
    required: true
  },
  educationQualification: {
    type: String,
    required: true
  },
  researchSubject: {
    type: String,
    required: true
  },
  researchProfileLinks: [{
    title: { type: String, required: true },
    url: { type: String, required: true }
  }],
  joiningDate: {
    type: Date,
    required: true
  },
  socialLinks: {
    facebook: { type: String },
    twitter: { type: String },
    linkedin: { type: String },
    instagram: { type: String },
    youtube: { type: String }
  },
  contactNumber: {
    type: String,
    required: true
  },
  bio: {
    type: String
  },
  subjects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
  experience: {
    type: Number, // years of experience
    default: 0
  },
  rank: {
    type: String,
    enum: ['Principal', 'Vice Principal', 'Senior Teacher', 'Assistant Teacher', 'Associate Teacher'],
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

// Index for efficient queries
teacherSchema.index({ name: 1 });
teacherSchema.index({ isActive: 1 });
teacherSchema.index({ teacherId: 1 });

module.exports = mongoose.model('Teacher', teacherSchema);