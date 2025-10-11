const express = require('express');
const auth = require('../middleware/auth');
const HeroSlider = require('../models/HeroSlider');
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
    cb(null, 'hero-' + uniqueSuffix + path.extname(file.originalname));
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

// Get all active hero sliders (public)
router.get('/', async (req, res) => {
  try {
    const sliders = await HeroSlider.find({ active: true }).sort({ order: 1 });
    res.json(sliders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all hero sliders for admin
router.get('/admin', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const sliders = await HeroSlider.find().sort({ order: 1 });
    res.json(sliders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single hero slider
router.get('/:id', async (req, res) => {
  try {
    const slider = await HeroSlider.findById(req.params.id);
    if (!slider) {
      return res.status(404).json({ error: 'Hero slider not found' });
    }
    res.json(slider);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create hero slider (admin only)
router.post('/', auth, upload.single('image'), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { title, text, buttons, cssClass, order, active } = req.body;

  try {
    let image = null;
    if (req.file) {
      image = req.file.filename;
    }

    let parsedButtons = [];
    if (buttons) {
      try {
        parsedButtons = JSON.parse(buttons);
      } catch (e) {
        parsedButtons = [];
      }
    }

    const slider = new HeroSlider({
      image,
      title,
      text,
      buttons: parsedButtons,
      cssClass: cssClass || '',
      order: parseInt(order) || 0,
      active: active !== undefined ? (active === 'true' || active === true) : true
    });

    await slider.save();
    res.status(201).json(slider);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update hero slider (admin only)
router.put('/:id', auth, upload.single('image'), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { title, text, buttons, cssClass, order, active } = req.body;

  try {
    const slider = await HeroSlider.findById(req.params.id);
    if (!slider) {
      return res.status(404).json({ error: 'Hero slider not found' });
    }

    // Handle image upload
    if (req.file) {
      // Delete old image if exists
      if (slider.image) {
        const oldPath = path.join(uploadsDir, slider.image);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      slider.image = req.file.filename;
    }

    // Parse buttons
    if (buttons) {
      try {
        slider.buttons = JSON.parse(buttons);
      } catch (e) {
        // Keep existing buttons if parsing fails
      }
    }

    // Update other fields
    if (title !== undefined) slider.title = title;
    if (text !== undefined) slider.text = text;
    if (cssClass !== undefined) slider.cssClass = cssClass;
    if (order !== undefined) slider.order = parseInt(order);
    if (active !== undefined) slider.active = active === 'true' || active === true;

    await slider.save();
    res.json(slider);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete hero slider (admin only)
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const slider = await HeroSlider.findById(req.params.id);
    if (!slider) {
      return res.status(404).json({ error: 'Hero slider not found' });
    }

    // Delete image if exists
    if (slider.image) {
      const imagePath = path.join(uploadsDir, slider.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await HeroSlider.findByIdAndDelete(req.params.id);
    res.json({ message: 'Hero slider deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Download hero slider image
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