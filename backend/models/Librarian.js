const mongoose = require('mongoose');

const librarianSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  librarianCode: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  contactNumber: {
    type: String
  },
  email: {
    type: String
  },
  joiningDate: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

// Generate librarian code: LIB-{4 random alphanumeric characters}
librarianSchema.statics.generateLibrarianCode = function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'LIB-';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Indexes for efficient queries
librarianSchema.index({ librarianCode: 1 });
librarianSchema.index({ isActive: 1 });

module.exports = mongoose.model('Librarian', librarianSchema);