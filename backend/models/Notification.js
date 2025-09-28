const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['general', 'grade', 'assignment', 'fee', 'attendance', 'urgent'],
    default: 'general'
  },
  isRead: { type: Boolean, default: false },
  readAt: Date,
  relatedTo: {
    model: { type: String, enum: ['Student', 'Assignment', 'Attendance', 'Fee', 'Grade'] },
    id: mongoose.Schema.Types.ObjectId
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  expiresAt: Date // Optional expiration date for time-sensitive notifications
}, { timestamps: true });

// Index for efficient querying
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

// Auto-delete expired notifications
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Notification', notificationSchema);