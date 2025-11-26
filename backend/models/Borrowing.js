const mongoose = require('mongoose');

const borrowingSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: true
  },
  borrowDate: {
    type: Date,
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: true
  },
  returnDate: {
    type: Date
  },
  status: {
    type: String,
    enum: ['borrowed', 'returned', 'overdue'],
    default: 'borrowed'
  },
  issuedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Librarian',
    required: true
  },
  returnedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Librarian'
  },
  fine: {
    type: Number,
    default: 0
  },
  notes: {
    type: String
  }
}, { timestamps: true });

// Indexes for efficient queries
borrowingSchema.index({ student: 1 });
borrowingSchema.index({ book: 1 });
borrowingSchema.index({ status: 1 });
borrowingSchema.index({ dueDate: 1 });
borrowingSchema.index({ borrowDate: 1 });

module.exports = mongoose.model('Borrowing', borrowingSchema);