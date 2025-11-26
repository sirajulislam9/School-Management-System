const mongoose = require('mongoose');

const transportAdminSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  transportAdminCode: {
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
  department: {
    type: String,
    default: 'Transport'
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

// Generate transport admin code: TRA-{4 random alphanumeric characters}
transportAdminSchema.statics.generateTransportAdminCode = function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'TRA-';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Indexes for efficient queries
transportAdminSchema.index({ transportAdminCode: 1 });
transportAdminSchema.index({ isActive: 1 });

module.exports = mongoose.model('TransportAdmin', transportAdminSchema);