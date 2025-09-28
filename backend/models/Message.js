const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  content: { type: String, required: true },
  messageType: {
    type: String,
    enum: ['general', 'attendance', 'grades', 'assignment', 'fee', 'urgent'],
    default: 'general'
  },
  isRead: { type: Boolean, default: false },
  readAt: Date,
  attachments: [{
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    uploadedAt: { type: Date, default: Date.now }
  }],
  relatedTo: {
    model: { type: String, enum: ['Student', 'Assignment', 'Attendance', 'Fee'] },
    id: mongoose.Schema.Types.ObjectId
  }
}, { timestamps: true });

// Index for efficient querying
messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);