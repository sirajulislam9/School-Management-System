const express = require('express');
const router = express.Router();
const Settings = require('../models/Settings');
const { auth } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Configure multer for logo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'school-logo-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Get current settings
router.get('/', auth, async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    res.json(settings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// Update settings
router.put('/', auth, upload.single('schoolLogo'), async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    console.log('Current settings before update:', {
      schoolAddress: settings.schoolAddress,
      schoolName: settings.schoolName
    });
    console.log('Request body:', req.body);

    // Handle file upload
    if (req.file) {
      req.body.schoolLogo = `/uploads/${req.file.filename}`;
    }

    // Update settings
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        if (key === 'gradeScale' && typeof req.body[key] === 'string') {
          settings[key] = JSON.parse(req.body[key]);
        } else if (key === 'academicYearStart' || key === 'academicYearEnd') {
          settings[key] = new Date(req.body[key]);
        } else {
          settings[key] = req.body[key];
        }
      }
    });

    console.log('Settings after update before save:', {
      schoolAddress: settings.schoolAddress,
      schoolName: settings.schoolName
    });

    await settings.save();
    res.json(settings);
  } catch (error) {
    console.error('Error updating settings:', error);
    console.error('Validation errors:', error.errors);
    res.status(500).json({ error: 'Failed to update settings', details: error.message });
  }
});

// Update specific setting category
router.put('/:category', auth, async (req, res) => {
  try {
    const { category } = req.params;
    const settings = await Settings.getSettings();
    console.log(`Updating category: ${category}`);
    console.log('Request body:', req.body);

    // Validate category
    const validCategories = [
      'schoolInfo', 'academicYear', 'grading', 'currency',
      'timezone', 'system', 'notifications', 'fees'
    ];

    if (!validCategories.includes(category)) {
      return res.status(400).json({ error: 'Invalid settings category' });
    }

    // Update category-specific fields
    const updates = req.body;
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        settings[key] = updates[key];
      }
    });

    await settings.save();
    res.json(settings);
  } catch (error) {
    console.error('Error updating settings category:', error);
    console.error('Validation errors:', error.errors);
    res.status(500).json({ error: 'Failed to update settings category', details: error.message });
  }
});

// Reset settings to defaults
router.post('/reset', auth, async (req, res) => {
  try {
    await Settings.deleteMany({});
    const defaultSettings = await Settings.getSettings();
    res.json(defaultSettings);
  } catch (error) {
    console.error('Error resetting settings:', error);
    res.status(500).json({ error: 'Failed to reset settings' });
  }
});

// Get grading scale
router.get('/grading-scale', auth, async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    res.json({
      gradingSystem: settings.gradingSystem,
      gradeScale: settings.gradeScale,
      passingGrade: settings.passingGrade
    });
  } catch (error) {
    console.error('Error fetching grading scale:', error);
    res.status(500).json({ error: 'Failed to fetch grading scale' });
  }
});

// Get currency settings
router.get('/currency', auth, async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    res.json({
      currency: settings.currency,
      currencySymbol: settings.currencySymbol,
      currencyPosition: settings.currencyPosition
    });
  } catch (error) {
    console.error('Error fetching currency settings:', error);
    res.status(500).json({ error: 'Failed to fetch currency settings' });
  }
});

// Get timezone settings
router.get('/timezone', auth, async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    res.json({
      timezone: settings.timezone,
      dateFormat: settings.dateFormat,
      timeFormat: settings.timeFormat
    });
  } catch (error) {
    console.error('Error fetching timezone settings:', error);
    res.status(500).json({ error: 'Failed to fetch timezone settings' });
  }
});

module.exports = router;
