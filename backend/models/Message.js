const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  content: { type: String, required: true },
  messageType: {
    type: String,
    enum: ['general', 'attendance', 'grades', 'assignment', 'fee', 'urgent', 'bulk'],
    default: 'general'
  },
  conversationId: { type: String, index: true }, // For threading messages
  isRead: { type: Boolean, default: false },
  readAt: Date,
  isDelivered: { type: Boolean, default: false },
  deliveredAt: Date,
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  attachments: [{
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    uploadedAt: { type: Date, default: Date.now }
  }],
  relatedTo: {
    model: { type: String, enum: ['Student', 'Assignment', 'Attendance', 'Fee', 'Notice'] },
    id: mongoose.Schema.Types.ObjectId
  },
  // For bulk messages
  isBulk: { type: Boolean, default: false },
  bulkRecipients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  bulkDeliveryStatus: [{
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'sent', 'delivered', 'failed'], default: 'pending' },
    sentAt: Date,
    deliveredAt: Date,
    error: String
  }]
}, { timestamps: true });

// Index for efficient querying
messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 });
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ isBulk: 1, createdAt: -1 });
messageSchema.index({ 'bulkRecipients': 1 });

module.exports = mongoose.model('Message', messageSchema);