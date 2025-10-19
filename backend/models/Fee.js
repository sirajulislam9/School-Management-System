const mongoose = require('mongoose');

const feeItemSchema = new mongoose.Schema({
  feeType: { type: String, required: true },
  amount: { type: Number, required: true },
  description: { type: String }
});

const feeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  // Legacy fields for backward compatibility (optional now)
  feeType: { type: String },
  amount: { type: Number },
  // New invoice structure
  feeItems: [feeItemSchema], // Multiple fee items per invoice
  totalAmount: { type: Number }, // Made optional for backward compatibility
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
  notes: String,
  // Invoice specific fields
  invoiceNumber: { type: String, unique: true },
  payableDate: { type: Date }, // Editable payable date
  memoNumber: { type: String } // Editable memo number
}, { timestamps: true });

// Generate unique invoice number
feeSchema.statics.generateInvoiceNumber = async function() {
  const currentYear = new Date().getFullYear();
  const prefix = `INV-${currentYear}-`;

  // Find the highest existing invoice number for this year
  const lastInvoice = await this.findOne(
    { invoiceNumber: new RegExp(`^${prefix}`) },
    { invoiceNumber: 1 }
  ).sort({ invoiceNumber: -1 });

  let nextNumber = 1;
  if (lastInvoice) {
    const lastNumber = parseInt(lastInvoice.invoiceNumber.split('-')[2]);
    nextNumber = lastNumber + 1;
  }

  return `${prefix}${String(nextNumber).padStart(4, '0')}`;
};

// Index for efficient querying
feeSchema.index({ student: 1, status: 1, dueDate: 1 });
feeSchema.index({ invoiceNumber: 1 });

module.exports = mongoose.model('Fee', feeSchema);