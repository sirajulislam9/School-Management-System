const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  type: {
    type: String,
    enum: ['pdf', 'image', 'document', 'link', 'video'],
    required: true
  },
  fileUrl: {
    type: String,
    required: function() {
      return this.type !== 'link';
    }
  },
  linkUrl: {
    type: String,
    required: function() {
      return this.type === 'link';
    }
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  classLevel: {
    type: String,
    enum: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'HSC'],
    required: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fileName: {
    type: String,
    required: function() {
      return this.type !== 'link';
    }
  },
  fileSize: {
    type: Number,
    required: function() {
      return this.type !== 'link';
    }
  },
  mimeType: {
    type: String,
    required: function() {
      return this.type !== 'link';
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

// Index for efficient queries
resourceSchema.index({ subject: 1, classLevel: 1 });
resourceSchema.index({ teacher: 1 });
resourceSchema.index({ type: 1 });

module.exports = mongoose.model('Resource', resourceSchema);