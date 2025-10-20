const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { auth } = require('../middleware/auth');
const Resource = require('../models/Resource');
const Class = require('../models/Class');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/resources');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPG, PNG, DOC, and DOCX files are allowed.'), false);
    }
  }
});

// GET /resources - Get all resources (admin only)
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Admin' && req.user.role !== 'Super Admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const resources = await Resource.find()
      .populate('subject', 'name')
      .populate('teacher', 'name')
      .sort({ createdAt: -1 });

    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /resources/teacher - Get resources for current teacher
router.get('/teacher', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Teacher') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const resources = await Resource.find({ teacher: req.user.id })
      .populate('subject', 'name')
      .sort({ createdAt: -1 });

    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /resources/student/:classLevel/:subjectId - Get resources for student by class and subject
router.get('/student/:classLevel/:subjectId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Student') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { classLevel, subjectId } = req.params;

    const resources = await Resource.find({
      classLevel,
      subject: subjectId,
      isActive: true
    })
      .populate('subject', 'name')
      .populate('teacher', 'name')
      .sort({ createdAt: -1 });

    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /resources - Create a new resource
router.post('/', auth, upload.single('file'), async (req, res) => {
  try {
    if (req.user.role !== 'Teacher') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { title, description, type, subject, classLevel, linkUrl } = req.body;

    // Validate required fields
    if (!title || !type || !subject || !classLevel) {
      return res.status(400).json({ error: 'Title, type, subject, and class level are required' });
    }

    // Check if teacher is assigned to this subject in any class
    const assignmentExists = await Class.findOne({
      'teacherAssignments': {
        $elemMatch: {
          subject: subject,
          teacher: req.user.id
        }
      }
    });

    if (!assignmentExists) {
      return res.status(403).json({ error: 'You are not authorized to add resources for this subject' });
    }

    let resourceData = {
      title,
      description,
      type,
      subject,
      classLevel,
      teacher: req.user.id
    };

    if (type === 'link') {
      if (!linkUrl) {
        return res.status(400).json({ error: 'Link URL is required for link type resources' });
      }
      resourceData.linkUrl = linkUrl;
    } else {
      if (!req.file) {
        return res.status(400).json({ error: 'File is required for this resource type' });
      }
      resourceData.fileUrl = `/uploads/resources/${req.file.filename}`;
      resourceData.fileName = req.file.originalname;
      resourceData.fileSize = req.file.size;
      resourceData.mimeType = req.file.mimetype;
    }

    const resource = new Resource(resourceData);
    await resource.save();

    const populatedResource = await Resource.findById(resource._id)
      .populate('subject', 'name')
      .populate('teacher', 'name');

    res.status(201).json(populatedResource);
  } catch (err) {
    // Clean up uploaded file if error occurs
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(400).json({ error: err.message });
  }
});

// PUT /resources/:id - Update a resource
router.put('/:id', auth, upload.single('file'), async (req, res) => {
  try {
    if (req.user.role !== 'Teacher') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    if (resource.teacher.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Not authorized to edit this resource' });
    }

    const { title, description, linkUrl } = req.body;

    if (title) resource.title = title;
    if (description !== undefined) resource.description = description;

    if (resource.type === 'link' && linkUrl) {
      resource.linkUrl = linkUrl;
    } else if (req.file) {
      // Delete old file
      if (resource.fileUrl) {
        const oldFilePath = path.join(__dirname, '..', resource.fileUrl);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }

      resource.fileUrl = `/uploads/resources/${req.file.filename}`;
      resource.fileName = req.file.originalname;
      resource.fileSize = req.file.size;
      resource.mimeType = req.file.mimetype;
    }

    await resource.save();

    const populatedResource = await Resource.findById(resource._id)
      .populate('subject', 'name')
      .populate('teacher', 'name');

    res.json(populatedResource);
  } catch (err) {
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(400).json({ error: err.message });
  }
});

// DELETE /resources/:id - Delete a resource
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Teacher' && req.user.role !== 'Admin' && req.user.role !== 'Super Admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    if (req.user.role === 'Teacher' && resource.teacher.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Not authorized to delete this resource' });
    }

    // Delete file if it exists
    if (resource.fileUrl) {
      const filePath = path.join(__dirname, '..', resource.fileUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Resource.findByIdAndDelete(req.params.id);
    res.json({ message: 'Resource deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
