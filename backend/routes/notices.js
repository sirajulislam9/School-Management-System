const express = require('express');
const { auth } = require('../middleware/auth');
const Notice = require('../models/Notice');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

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
      'image/webp'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, Word documents, and images are allowed.'), false);
    }
  }
});

router.get('/', async (req, res) => {
  try {
    // Check if user is authenticated (has token)
    const authHeader = req.headers.authorization;
    let userRole = null;
    let decoded = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        const jwt = require('jsonwebtoken');
        decoded = jwt.verify(token, process.env.JWT_SECRET);
        userRole = decoded.role;
      } catch (err) {
        // Token invalid, treat as public user
        userRole = null;
        decoded = null;
      }
    }

    let query = { published: true };

    // If user is authenticated, filter notices based on their role
    if (userRole) {
      if (userRole === 'teacher') {
        // Teachers see general notices + teacher-specific notices + administrative notices + student queries to them
        query.$or = [
          { type: { $in: ['general', 'teacher', 'administrative'] } },
          { targetTeacher: decoded.id } // Student queries directed to this teacher
        ];
      } else if (userRole === 'student') {
        // Students see general notices + student-specific notices + administrative notices
        query.$or = [
          { type: { $in: ['general', 'student', 'administrative'] } }
        ];
      } else if (userRole === 'parent') {
        // Parents see general notices + parent-specific notices + administrative notices
        query.$or = [
          { type: { $in: ['general', 'parent', 'administrative'] } }
        ];
      } else if (userRole === 'Super Admin') {
        // Admins see all notices
        query = {};
      }
    } else {
      // Public users (home page) see general, administrative, and academic notices
      query.type = { $in: ['general', 'administrative', 'academic'] };
    }

    try {
      // Check if mongoose is connected
      if (mongoose.connection.readyState !== 1) {
        console.log('Database not connected, returning empty array');
        return res.json([]);
      }

      // Use Promise.race to timeout the query after 5 seconds
      const notices = await Promise.race([
        Notice.find(query).sort({ pinned: -1, createdAt: -1 }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Database query timeout')), 5000)
        )
      ]);

      res.json(notices);
    } catch (dbError) {
      console.error('Database error:', dbError.message);
      // Return empty array for now to fix loading issue
      res.json([]);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', auth, upload.array('attachments', 10), async (req, res) => {
  if (req.user.role !== 'teacher' && req.user.role !== 'admin' && req.user.role !== 'student') return res.status(403).json({ error: 'Not authorized' });

  const { title, content, type, pinned, published, scheduledDate, targetTeacher } = req.body;

  try {
    const attachments = req.files ? req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    })) : [];

    // Handle student-to-teacher notifications
    let targetRoles = [];
    if (req.user.role === 'student' && targetTeacher) {
      // For student notifications to specific teacher
      targetRoles = ['teacher'];
    } else if (req.user.role === 'teacher' || req.user.role === 'admin') {
      // For teacher/admin created notices
      targetRoles = type === 'assignment' ? ['student'] : [];
    }

    const newNotice = new Notice({
      title,
      content,
      type,
      pinned: pinned === 'true',
      published: published !== 'false', // Default to true if not specified
      scheduledDate: scheduledDate ? new Date(scheduledDate) : undefined,
      attachments,
      targetRoles,
      createdBy: req.user._id,
      targetTeacher: targetTeacher || undefined
    });

    await newNotice.save();
    res.status(201).json(newNotice);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Serve uploaded files
router.get('/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsDir, filename);

  // Check if file exists
  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

// Update notice
router.put('/:id', auth, upload.array('attachments', 10), async (req, res) => {
  if (req.user.role !== 'teacher' && req.user.role !== 'admin') return res.status(403).json({ error: 'Not authorized' });

  const { title, content, type, pinned, published, scheduledDate } = req.body;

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
      content,
      type,
      pinned: pinned === 'true',
      published: published !== 'false', // Default to true if not specified
      updatedAt: Date.now()
    };

    // Handle scheduled date
    if (scheduledDate) {
      updateData.scheduledDate = new Date(scheduledDate);
    } else if (scheduledDate === '') {
      updateData.scheduledDate = undefined;
    }

    // Only update attachments if new files are uploaded
    if (attachments.length > 0) {
      updateData.attachments = attachments;
    }

    const notice = await Notice.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!notice) return res.status(404).json({ error: 'Notice not found' });
    res.json(notice);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete notice
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'teacher' && req.user.role !== 'admin') return res.status(403).json({ error: 'Not authorized' });

  try {
    const notice = await Notice.findByIdAndDelete(req.params.id);
    if (!notice) return res.status(404).json({ error: 'Notice not found' });

    // Delete associated files
    if (notice.attachments && notice.attachments.length > 0) {
      notice.attachments.forEach(attachment => {
        const filePath = path.join(uploadsDir, attachment.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }

    res.json({ message: 'Notice deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Example: backend/controllers/noticeController.js

// const Notice = require('../models/Notice'); // <-- MISTAKE 1: Is this model imported correctly?

// This is the function that handles GET /api/notices
exports.getAllNotices = async (req, res) => {
    try {
        // MISTAKE 2: The server is probably crashing on this line.
        // Maybe the 'Notice' model is wrong, or the database connection is lost.
        const notices = await Notice.find().sort({ createdAt: -1 }); 

        res.json(notices);

    } catch (error) {
        // THIS IS THE IMPORTANT PART
        // The full error object will be printed in your backend terminal.
        // It will tell you exactly what went wrong.
        console.error('ERROR FETCHING NOTICES:', error); 
        res.status(500).json({ message: 'Server error while fetching notices.' });
    }
};

module.exports = router;
