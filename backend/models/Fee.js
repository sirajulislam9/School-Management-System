const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  feeType: {
    type: String,
    enum: ['tuition', 'exam', 'transport', 'library', 'sports', 'other'],
    required: true
  },
  amount: { type: Number, required: true },
  dueDate: { type: Date, required: true },
  description: { type: String },
  status: {
    type: String,
    enum: ['pending', 'paid', 'overdue', 'waived'],
    default: 'pending'
  },
  paymentDate: Date,
  paymentMethod: {
    type: String,
    enum: ['online', 'cash', 'bank_transfer', 'check']
  },
  transactionId: String,
  receiptNumber: String,
  academicYear: { type: String, required: true },
  semester: { type: String, enum: ['spring', 'summer', 'fall', 'winter'] },
  lateFee: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  notes: String
}, { timestamps: true });

// Index for efficient querying
feeSchema.index({ student: 1, status: 1, dueDate: 1 });

module.exports = mongoose.model('Fee', feeSchema);