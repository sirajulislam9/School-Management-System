const mongoose = require('mongoose');

const parentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  parentId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String },
  occupation: { type: String },
  relationship: {
    type: String,
    enum: ['father', 'mother', 'guardian', 'other'],
    default: 'guardian'
  },
  children: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }], // References to student users
  emergencyContact: {
    name: String,
    phone: String,
    relationship: String
  },
  profilePhoto: {
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    uploadedAt: { type: Date, default: Date.now }
  }
}, { timestamps: true });

// Indexes for efficient queries
parentSchema.index({ parentId: 1 });
parentSchema.index({ user: 1 });
parentSchema.index({ children: 1 });
parentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Parent', parentSchema);