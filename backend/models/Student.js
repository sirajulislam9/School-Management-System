const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  studentId: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  class: {
    type: String,
    required: true,
    enum: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'HSC1', 'HSC2']
  },
  section: {
    type: String,
    default: 'A'
  },
  rollNumber: {
    type: String
  },
  dateOfBirth: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other']
  },
  address: {
    type: String
  },
  contactNumber: {
    type: String
  },
  parentContact: {
    type: String
  },
  parents: [{
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    relationship: {
      type: String,
      enum: ['father', 'mother', 'guardian', 'other'],
      default: 'guardian'
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  email: {
    type: String
  },
  profilePhoto: {
    filename: { type: String },
    originalName: { type: String },
    mimetype: { type: String },
    size: { type: Number },
    path: { type: String }
  },
  admissionDate: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  subjects: [{
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true
    },
    paper: {
      type: String,
      enum: ['1st', '2nd']
    }
  }],
  loginCode: {
    type: String,
    required: true
  },
  loginCodeExpires: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
  }
}, { timestamps: true });

// Generate unique student ID based on class
studentSchema.statics.generateStudentId = function(className) {
  const classMap = {
    '1': 'C1',
    '2': 'C2',
    '3': 'C3',
    '4': 'C4',
    '5': 'C5',
    '6': 'C6',
    '7': 'C7',
    '8': 'C8',
    '9': 'C9',
    '10': 'C10',
    'HSC1': 'HSC1',
    'HSC2': 'HSC2'
  };

  const prefix = classMap[className] || 'STD';
  return prefix;
};

// Generate next sequential number for the class
studentSchema.statics.generateNextId = async function(className) {
  const prefix = this.generateStudentId(className);

  // Find the highest existing ID for this class
  const lastStudent = await this.findOne(
    { studentId: new RegExp(`^${prefix}-`) },
    { studentId: 1 }
  ).sort({ studentId: -1 });

  let nextNumber = 1;
  if (lastStudent) {
    const lastNumber = parseInt(lastStudent.studentId.split('-')[1]);
    nextNumber = lastNumber + 1;
  }

  return `${prefix}-${String(nextNumber).padStart(3, '0')}`;
};

// Generate login code
studentSchema.statics.generateLoginCode = function() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

// Indexes for efficient queries
studentSchema.index({ studentId: 1 });
studentSchema.index({ class: 1 });
studentSchema.index({ isActive: 1 });
studentSchema.index({ loginCode: 1 });

module.exports = mongoose.model('Student', studentSchema);