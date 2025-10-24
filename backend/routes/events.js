const express = require('express');
const { auth } = require('../middleware/auth');
const Event = require('../models/Event');
const RSVP = require('../models/RSVP');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads/events');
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
    cb(null, 'event-' + uniqueSuffix + path.extname(file.originalname));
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
      'image/webp'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, Word documents, and images are allowed.'), false);
    }
  }
});

// Get all events (admin view)
router.get('/admin', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });

  try {
    const events = await Event.find()
      .populate('createdBy', 'name')
      .sort({ date: 1, startTime: 1 });

    // Get RSVP counts for each event
    const eventsWithRSVP = await Promise.all(
      events.map(async (event) => {
        const rsvpCount = await RSVP.countDocuments({ event: event._id });
        const confirmedCount = await RSVP.countDocuments({ event: event._id, status: 'confirmed' });
        return {
          ...event.toObject(),
          rsvpCount,
          confirmedCount
        };
      })
    );

    res.json(eventsWithRSVP);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get public events (for all users)
router.get('/public', async (req, res) => {
  try {
    const events = await Event.find({
      isActive: true,
      date: { $gte: new Date() }
    })
      .populate('createdBy', 'name')
      .sort({ date: 1, startTime: 1 })
      .limit(10); // Limit to 10 events for homepage performance

    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single event
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('createdBy', 'name');
    if (!event) return res.status(404).json({ error: 'Event not found' });

    // Get RSVP count
    const rsvpCount = await RSVP.countDocuments({ event: event._id });
    const confirmedCount = await RSVP.countDocuments({ event: event._id, status: 'confirmed' });

    res.json({
      ...event.toObject(),
      rsvpCount,
      confirmedCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create event
router.post('/', auth, upload.array('attachments', 10), async (req, res) => {
  if (req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });

  const {
    title,
    description,
    type,
    date,
    startTime,
    endTime,
    location,
    capacity,
    targetAudience,
    allowRSVP,
    tags,
    notes
  } = req.body;

  try {
    const attachments = req.files ? req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    })) : [];

    const newEvent = new Event({
      title,
      description,
      type,
      date: new Date(date),
      startTime,
      endTime,
      location,
      capacity: capacity ? parseInt(capacity) : null,
      targetAudience: targetAudience ? targetAudience.split(',').map(a => a.trim()) : [],
      createdBy: req.user._id,
      allowRSVP: allowRSVP === 'true',
      attachments,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      notes
    });

    await newEvent.save();
    await newEvent.populate('createdBy', 'name');

    res.status(201).json(newEvent);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update event
router.put('/:id', auth, upload.array('attachments', 10), async (req, res) => {
  if (req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });

  const {
    title,
    description,
    type,
    date,
    startTime,
    endTime,
    location,
    capacity,
    targetAudience,
    isActive,
    allowRSVP,
    tags,
    notes
  } = req.body;

  try {
    const attachments = req.files ? req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    })) : [];

    const updateData = {
      title,
      description,
      type,
      date: new Date(date),
      startTime,
      endTime,
      location,
      capacity: capacity ? parseInt(capacity) : null,
      targetAudience: targetAudience ? targetAudience.split(',').map(a => a.trim()) : [],
      isActive: isActive === 'true',
      allowRSVP: allowRSVP === 'true',
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      notes,
      updatedAt: Date.now()
    };

    // Only update attachments if new files are uploaded
    if (attachments.length > 0) {
      updateData.attachments = attachments;
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate('createdBy', 'name');

    if (!event) return res.status(404).json({ error: 'Event not found' });

    res.json(event);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete event
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });

  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    // Delete associated RSVPs
    await RSVP.deleteMany({ event: req.params.id });

    // Delete associated files
    if (event.attachments && event.attachments.length > 0) {
      event.attachments.forEach(attachment => {
        const filePath = path.join(uploadsDir, attachment.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }

    res.json({ message: 'Event deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Serve uploaded files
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
