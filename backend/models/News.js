const mongoose = require('mongoose');

const newsSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  excerpt: { type: String }, // Auto-generated from content
  slug: { type: String, unique: true }, // SEO-friendly URL
  richContent: { type: String }, // HTML content for rich text editor
  type: { type: String, enum: ['general', 'academic', 'event', 'achievement'], default: 'general' },
  tags: [{ type: String }],
  published: { type: Boolean, default: false },
  publishedAt: { type: Date },
  scheduledDate: { type: Date },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  attachments: [{
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now }
  }],
  layout: { type: String, enum: ['single', 'two-column', 'three-column'], default: 'single' },
  featuredImage: {
    filename: { type: String },
    originalName: { type: String },
    mimetype: { type: String },
    size: { type: Number },
    path: { type: String }
  },
  views: { type: Number, default: 0 },
}, { timestamps: true });

// Pre-save middleware to set publishedAt when published becomes true
newsSchema.pre('save', function(next) {
  if (this.isModified('published') && this.published && !this.publishedAt) {
    this.publishedAt = new Date();
  }

  // Generate slug from title if not provided
  if (this.isModified('title') && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .trim('-'); // Remove leading/trailing hyphens
  }

  // Generate excerpt from content if not provided
  if (this.isModified('content') && !this.excerpt) {
    // Remove HTML tags and get first 150 characters
    const plainText = this.content.replace(/<[^>]*>/g, '');
    this.excerpt = plainText.length > 150
      ? plainText.substring(0, 150).trim() + '...'
      : plainText;
  }

  next();
});

module.exports = mongoose.model('News', newsSchema);