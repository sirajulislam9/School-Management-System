const mongoose = require('mongoose');

const faqSchema = new mongoose.Schema({
  question: { type: String, required: true },
  answer: { type: String, required: true },
  category: {
    type: String,
    enum: ['technical', 'academic', 'administrative', 'billing', 'general'],
    default: 'general'
  },
  tags: [{ type: String }],
  isPublished: { type: Boolean, default: true },
  viewCount: { type: Number, default: 0 },
  helpfulCount: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('FAQ', faqSchema);