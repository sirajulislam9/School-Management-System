const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  purchaseDate: {
    type: Date,
    default: Date.now
  },
  amountPaid: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'USD'
  },
  paymentMethod: {
    type: String,
    enum: ['online', 'card', 'paypal'],
    default: 'online'
  },
  transactionId: String,
  progress: {
    completedVideos: [{ type: mongoose.Schema.Types.ObjectId }],
    completedResources: [{ type: mongoose.Schema.Types.ObjectId }],
    quizAttempts: [{
      quiz: { type: mongoose.Schema.Types.ObjectId },
      score: Number,
      passed: Boolean,
      attemptDate: Date,
      answers: [Number] // indices of selected answers
    }],
    overallProgress: { type: Number, default: 0 } // percentage
  },
  certificate: {
    issued: { type: Boolean, default: false },
    issuedDate: Date,
    certificateId: String,
    downloadUrl: String
  },
  rating: {
    given: { type: Boolean, default: false },
    stars: { type: Number, min: 1, max: 5 },
    review: String,
    reviewDate: Date
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedDate: Date
}, { timestamps: true });

// Index for efficient queries
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });
enrollmentSchema.index({ course: 1, isCompleted: 1 });

module.exports = mongoose.model('Enrollment', enrollmentSchema);