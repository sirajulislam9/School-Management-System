const mongoose = require('mongoose');

const transportSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['bus', 'car', 'van', 'truck', 'other']
  },
  registrationNumber: {
    type: String,
    required: true,
    unique: true
  },
  model: {
    type: String,
    required: true
  },
  capacity: {
    type: Number,
    required: true,
    min: 1
  },
  color: {
    type: String
  },
  status: {
    type: String,
    enum: ['active', 'maintenance', 'inactive'],
    default: 'active'
  },
  description: {
    type: String
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

// Generate transport code: TRP-{type}-{4 random alphanumeric characters}
transportSchema.statics.generateTransportCode = function(type) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = `TRP-${type.toUpperCase()}-`;
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Indexes for efficient queries
transportSchema.index({ registrationNumber: 1 });
transportSchema.index({ type: 1 });
transportSchema.index({ status: 1 });

module.exports = mongoose.model('Transport', transportSchema);