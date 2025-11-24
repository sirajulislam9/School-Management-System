const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  class: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },
  thumbnail: {
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    path: String
  },
  videos: [{
    title: String,
    description: String,
    sourceType: {
      type: String,
      enum: ['file', 'url'],
      default: 'file'
    },
    videoFile: {
      filename: String,
      originalName: String,
      mimetype: String,
      size: Number,
      path: String
    },
    url: String, // For embedded videos (YouTube, Vimeo, etc.)
    duration: Number, // in seconds
    order: Number
  }],
  resources: [{
    title: String,
    description: String,
    file: {
      filename: String,
      originalName: String,
      mimetype: String,
      size: Number,
      path: String
    },
    type: {
      type: String,
      enum: ['pdf', 'doc', 'docx', 'jpg', 'png', 'svg', 'mp4', 'mp3', 'other']
    },
    order: Number
  }],
  quizzes: [{
    title: String,
    description: String,
    questions: [{
      question: String,
      options: [String],
      correctAnswer: Number,
      points: { type: Number, default: 1 }
    }],
    passingScore: { type: Number, default: 70 }, // percentage
    timeLimit: Number, // in minutes
    order: Number
  }],
  certificateTemplate: {
    design: {
      type: String,
      enum: ['classic', 'modern', 'elegant'],
      default: 'classic'
    },
    customText: String,
    includeFields: {
      studentName: { type: Boolean, default: true },
      class: { type: Boolean, default: true },
      teacherName: { type: Boolean, default: true },
      subject: { type: Boolean, default: true },
      completionDate: { type: Boolean, default: true },
      grade: { type: Boolean, default: true }
    }
  },
  isPublished: {
    type: Boolean,
    default: true
  },
  publishedAt: Date,
  totalEnrollments: {
    type: Number,
    default: 0
  },
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  tags: [String],
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },
  estimatedDuration: Number, // in hours
  prerequisites: [String]
}, { timestamps: true });

// Index for efficient queries
courseSchema.index({ subject: 1, teacher: 1 });
courseSchema.index({ isPublished: 1, subject: 1 });
courseSchema.index({ teacher: 1, isPublished: 1 });

module.exports = mongoose.model('Course', courseSchema);