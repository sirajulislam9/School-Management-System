const express = require('express');
const auth = require('../middleware/auth');
const Carousel = require('../models/Carousel');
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
    cb(null, 'carousel-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only image files are allowed.'), false);
    }
  }
});

// Get all active carousels (public)
router.get('/', async (req, res) => {
  try {
    const carousels = await Carousel.find({ active: true }).sort({ order: 1 });
    res.json(carousels);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all carousels for admin
router.get('/admin', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const carousels = await Carousel.find().sort({ order: 1 });
    res.json(carousels);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single carousel
router.get('/:id', async (req, res) => {
  try {
    const carousel = await Carousel.findById(req.params.id);
    if (!carousel) {
      return res.status(404).json({ error: 'Carousel not found' });
    }
    res.json(carousel);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create carousel (admin only)
router.post('/', auth, upload.single('image'), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { title, text, cssClass, order, active } = req.body;

  try {
    let image = null;
    if (req.file) {
      image = req.file.filename;
    }

    const carousel = new Carousel({
      title,
      image,
      text,
      cssClass: cssClass || '',
      order: parseInt(order) || 0,
      active: active !== undefined ? (active === 'true' || active === true) : true
    });

    await carousel.save();
    res.status(201).json(carousel);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update carousel (admin only)
router.put('/:id', auth, upload.single('image'), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { title, text, cssClass, order, active } = req.body;

  try {
    const carousel = await Carousel.findById(req.params.id);
    if (!carousel) {
      return res.status(404).json({ error: 'Carousel not found' });
    }

    // Handle image upload
    if (req.file) {
      // Delete old image if exists
      if (carousel.image) {
        const oldPath = path.join(uploadsDir, carousel.image);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      carousel.image = req.file.filename;
    }

    // Update other fields
    if (title !== undefined) carousel.title = title;
    if (text !== undefined) carousel.text = text;
    if (cssClass !== undefined) carousel.cssClass = cssClass;
    if (order !== undefined) carousel.order = parseInt(order);
    if (active !== undefined) carousel.active = active === 'true' || active === true;

    await carousel.save();
    res.json(carousel);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete carousel (admin only)
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const carousel = await Carousel.findById(req.params.id);
    if (!carousel) {
      return res.status(404).json({ error: 'Carousel not found' });
    }

    // Delete image if exists
    if (carousel.image) {
      const imagePath = path.join(uploadsDir, carousel.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await Carousel.findByIdAndDelete(req.params.id);
    res.json({ message: 'Carousel deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Download carousel image
router.get('/image/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsDir, filename);

  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

module.exports = router;