const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { type: String, enum: ['meeting', 'function', 'event', 'workshop', 'seminar', 'sports', 'cultural', 'other'], default: 'event' },
  date: { type: Date, required: true },
  startTime: { type: String, required: true }, // HH:MM format
  endTime: { type: String, required: true }, // HH:MM format
  location: { type: String, required: true },
  capacity: { type: Number, default: null }, // null means unlimited
  targetAudience: [{ type: String, enum: ['students', 'teachers', 'parents', 'staff', 'all'] }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true },
  allowRSVP: { type: Boolean, default: true },
  attachments: [{
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now }
  }],
  tags: [{ type: String }],
  notes: { type: String }
}, { timestamps: true });

// Virtual for RSVP count
eventSchema.virtual('rsvpCount', {
  ref: 'RSVP',
  localField: '_id',
  foreignField: 'event',
  count: true
});

// Virtual for confirmed RSVPs
eventSchema.virtual('confirmedRSVPs', {
  ref: 'RSVP',
  localField: '_id',
  foreignField: 'event',
  justOne: false,
  match: { status: 'confirmed' },
  count: true
});

module.exports = mongoose.model('Event', eventSchema);