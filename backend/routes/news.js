const express = require('express');
const auth = require('../middleware/auth');
const News = require('../models/News');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/webm',
      'video/ogg',
      'video/avi',
      'video/mov'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, Word documents, images, and videos are allowed.'), false);
    }
  }
});

// Get all news (public)
router.get('/', async (req, res) => {
  try {
    const news = await News.find({ published: true })
      .populate('author', 'name')
      .sort({ publishedAt: -1 });
    res.json(news);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all news for admin (including unpublished)
router.get('/admin', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const news = await News.find()
      .populate('author', 'name')
      .sort({ createdAt: -1 });
    res.json(news);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create news (admin only)
router.post('/', auth, upload.fields([
  { name: 'attachments', maxCount: 10 },
  { name: 'featuredImage', maxCount: 1 }
]), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { title, content, richContent, type, tags, published, layout, scheduledDate } = req.body;

  try {
    const attachments = req.files.attachments ? req.files.attachments.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    })) : [];

    const featuredImage = req.files.featuredImage ? {
      filename: req.files.featuredImage[0].filename,
      originalName: req.files.featuredImage[0].originalname,
      mimetype: req.files.featuredImage[0].mimetype,
      size: req.files.featuredImage[0].size,
      path: req.files.featuredImage[0].path
    } : null;

    const news = new News({
      title,
      content,
      richContent,
      type,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      published: published === 'true',
      scheduledDate: scheduledDate ? new Date(scheduledDate) : undefined,
      layout: layout || 'single',
      attachments,
      featuredImage,
      author: req.user.id
    });

    await news.save();
    await news.populate('author', 'name');

    res.status(201).json(news);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update news (admin only)
router.put('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const updateData = { ...req.body };

    // Handle scheduledDate conversion
    if (updateData.scheduledDate) {
      updateData.scheduledDate = new Date(updateData.scheduledDate);
    } else if (updateData.scheduledDate === '') {
      updateData.scheduledDate = undefined;
    }

    // Handle published field
    if (updateData.published !== undefined) {
      updateData.published = updateData.published === 'true' || updateData.published === true;
    }

    const news = await News.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('author', 'name');

    if (!news) {
      return res.status(404).json({ error: 'News not found' });
    }

    res.json(news);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete news (admin only)
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const news = await News.findByIdAndDelete(req.params.id);

    if (!news) {
      return res.status(404).json({ error: 'News not found' });
    }

    res.json({ message: 'News deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get individual news by slug
router.get('/:slug', async (req, res) => {
  try {
    const news = await News.findOne({ slug: req.params.slug, published: true })
      .populate('author', 'name');

    if (!news) {
      return res.status(404).json({ error: 'News article not found' });
    }

    // Increment view count
    news.views += 1;
    await news.save();

    res.json(news);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Upload media for rich text editor (admin only)
router.post('/upload-media', auth, upload.single('media'), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

    res.json({
      url: fileUrl,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Download news attachments
router.get('/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsDir, filename);

  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

module.exports = router;