const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  question: { type: String, required: true },
  answer: String,
  answeredAt: Date,
  status: { type: String, enum: ['pending', 'answered'], default: 'pending' },
  isReadByStudent: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Question', questionSchema);