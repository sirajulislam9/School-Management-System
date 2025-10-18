const mongoose = require('mongoose');

const rsvpSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['confirmed', 'declined', 'maybe', 'pending'], default: 'pending' },
  numberOfAttendees: { type: Number, default: 1, min: 1 },
  specialRequests: { type: String },
  respondedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Compound index to ensure one RSVP per user per event
rsvpSchema.index({ event: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('RSVP', rsvpSchema);