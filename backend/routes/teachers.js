const express = require('express');
const { auth, requireRole, requirePermission } = require('../middleware/auth');
const Teacher = require('../models/Teacher');
const User = require('../models/User');
const Subject = require('../models/Subject'); // Make sure Subject model is imported
const Role = require('../models/Role'); // Add Role model import
const { generateUniqueTeacherId } = require('../utils/idGenerator');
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
    cb(null, 'teacher-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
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

// GET all teachers for admin view
router.get('/admin', auth, requirePermission('teachers', 'read'), async (req, res) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    let query = { isActive: true };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { teacherId: { $regex: search, $options: 'i' } }
      ];
    }

    // Get total count for pagination
    const total = await Teacher.countDocuments(query);

    // Ensure you are populating 'subjects' here
    const teachers = await Teacher.find(query)
      .populate('user', 'name email')
      .populate('subjects') // <-- THIS LINE IS CRUCIAL
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      teachers,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalTeachers: total,
        hasNextPage: pageNum * limitNum < total,
        hasPrevPage: pageNum > 1
      }
    });
  } catch (err) {
    console.error('Error fetching teachers for admin:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET all teachers (public route for homepage)
router.get('/', async (req, res) => {
  try {
    const teachers = await Teacher.find({ isActive: true })
      .populate('user', 'name email')
      .select('-joiningDate')
      .sort({ createdAt: -1 });

    res.json(teachers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single teacher by ID
router.get('/:id', async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate('user', 'name email')
      .select('-joiningDate');

    if (!teacher) {
      return res.status(404).json({ error: 'Teacher not found' });
    }

    res.json(teacher);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new teacher
router.post('/', auth, requirePermission('teachers', 'create'), upload.single('profilePhoto'), async (req, res) => {
  const {
    name, email, password, educationQualification, researchSubject,
    researchProfileLinks, joiningDate, contactNumber, bio, subjects,
    experience, rank, socialLinks
  } = req.body;

  try {
    // Check if a user with this email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'This email address is already in use.' });
    }

    // Find the 'Teacher' role
    const teacherRole = await Role.findOne({ name: 'Teacher' });
    if (!teacherRole) {
      return res.status(400).json({ error: 'Teacher role not configured' });
    }

    // Create user account first
    const hashedPassword = await require('bcryptjs').hash(password, 10);
    const newUser = new User({ name, email, password: hashedPassword, role: teacherRole._id });
    await newUser.save();

    // Get subject names from the request body
    let subjectNames = [];
    if (subjects && typeof subjects === 'string') {
      subjectNames = subjects.split(',').map(s => s.trim()).filter(s => s);
    } else if (Array.isArray(subjects)) {
      subjectNames = subjects;
    }

    // Find the Subject documents to get their ObjectIds
    const subjectDocs = await Subject.find({ name: { $in: subjectNames } });
    const subjectIds = subjectDocs.map(doc => doc._id);

    // Handle teacher ID
    const teacherId = req.body.teacherId || await generateUniqueTeacherId();

    // Handle file upload - store as object for consistency
    const profilePhoto = req.file ? {
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: req.file.path
    } : null;

    // Parse JSON strings for links
    const parsedResearchLinks = researchProfileLinks ? JSON.parse(researchProfileLinks) : [];
    const parsedSocialLinks = socialLinks ? JSON.parse(socialLinks) : {};

    const newTeacher = new Teacher({
      user: newUser._id,
      teacherId,
      name,
      educationQualification,
      researchSubject,
      researchProfileLinks: parsedResearchLinks,
      joiningDate: joiningDate ? new Date(joiningDate) : new Date(), // Default to current date if not provided
      contactNumber,
      bio,
      subjects: subjectIds, // 3. Use the array of ObjectIds here
      experience,
      rank,
      isActive: true,
      profilePhoto: profilePhoto,
      socialLinks: parsedSocialLinks,
    });

    await newTeacher.save();

    res.status(201).json(newTeacher);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update teacher (admin only)
router.put('/:id', auth, requirePermission('teachers', 'update'), upload.single('profilePhoto'), async (req, res) => {

  // Prevent updating password and teacherId after account creation
  const {
    name,
    email,
    educationQualification,
    researchSubject,
    researchProfileLinks,
    contactNumber,
    bio,
    subjects,
    experience,
    socialLinks,
    isActive,
    rank
  } = req.body;

  // Explicitly prevent password and teacherId updates
  if (req.body.password || req.body.teacherId) {
    return res.status(400).json({
      error: 'Password and Teacher ID cannot be updated after account creation. These fields are immutable for security reasons.'
    });
  }

  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ error: 'Teacher not found' });
    }

    // Update associated User document if name or email changed
    if (name || email) {
      const userUpdate = {};
      if (name) userUpdate.name = name;
      if (email) userUpdate.email = email;
      await User.findByIdAndUpdate(teacher.user, userUpdate);
    }

    // Handle profile photo
    if (req.file) {
      // Delete old photo if exists
      if (teacher.profilePhoto && teacher.profilePhoto.filename) {
        const oldPath = path.join(uploadsDir, teacher.profilePhoto.filename);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      teacher.profilePhoto = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path
      };
    }

    // Parse research profile links
    if (researchProfileLinks) {
      try {
        teacher.researchProfileLinks = JSON.parse(researchProfileLinks);
      } catch (e) {
        teacher.researchProfileLinks = [];
      }
    }

    // Parse social links
    if (socialLinks) {
      try {
        teacher.socialLinks = JSON.parse(socialLinks);
      } catch (e) {
        teacher.socialLinks = {};
      }
    }

    // Parse subjects - make it optional and handle empty values gracefully
    if (subjects && subjects.trim()) {
      try {
        let subjectNames = [];
        if (typeof subjects === 'string') {
          // Handle string that might look like "[ 'Subject1', 'Subject2' ]"
          const trimmed = subjects.trim();
          if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
            // Try to parse as JSON array string
            try {
              const parsed = JSON.parse(trimmed);
              if (Array.isArray(parsed)) {
                subjectNames = parsed;
              }
            } catch (jsonError) {
              // If JSON parsing fails, extract subjects from string representation
              const matches = trimmed.match(/'([^']+)'/g);
              if (matches) {
                subjectNames = matches.map(match => match.slice(1, -1));
              }
            }
          } else {
            // Treat as comma-separated string
            subjectNames = trimmed.split(',').map(s => s.trim()).filter(s => s);
          }
        } else if (Array.isArray(subjects)) {
          subjectNames = subjects;
        }

        // Convert subject names to ObjectIds
        if (subjectNames.length > 0) {
          const subjectDocs = await Subject.find({ name: { $in: subjectNames } });
          teacher.subjects = subjectDocs.map(doc => doc._id);
        } else {
          teacher.subjects = [];
        }
      } catch (e) {
        console.error('Error parsing subjects:', e);
        teacher.subjects = [];
      }
    } else {
      // If no subjects provided, keep existing subjects or set to empty array
      teacher.subjects = teacher.subjects || [];
    }

    // Update fields
    teacher.name = name || teacher.name;
    teacher.educationQualification = educationQualification || teacher.educationQualification;
    teacher.researchSubject = researchSubject || teacher.researchSubject;
    teacher.contactNumber = contactNumber || teacher.contactNumber;
    teacher.bio = bio || teacher.bio;
    teacher.experience = experience ? parseInt(experience) : teacher.experience;
    teacher.rank = rank || teacher.rank;
    teacher.isActive = isActive !== undefined ? (isActive === 'true' || isActive === true) : teacher.isActive;

    await teacher.save();
    await teacher.populate('user', 'name email');

    res.json(teacher);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete teacher (admin only)
router.delete('/:id', auth, requirePermission('teachers', 'delete'), async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ error: 'Teacher not found' });
    }

    // Delete profile photo if exists
    if (teacher.profilePhoto && teacher.profilePhoto.filename) {
      const photoPath = path.join(uploadsDir, teacher.profilePhoto.filename);
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }

    // Delete teacher profile
    await Teacher.findByIdAndDelete(req.params.id);

    // Delete associated user account
    await User.findByIdAndDelete(teacher.user);

    res.json({ message: 'Teacher deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete teacher by email (admin only)
router.delete('/by-email/:email', auth, requirePermission('teachers', 'delete'), async (req, res) => {
  try {
    // Find user by email
    const user = await User.findOne({ email: req.params.email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Find teacher profile
    const teacher = await Teacher.findOne({ user: user._id });
    if (!teacher) {
      return res.status(404).json({ error: 'Teacher profile not found' });
    }

    // Delete profile photo if exists
    if (teacher.profilePhoto && teacher.profilePhoto.filename) {
      const photoPath = path.join(uploadsDir, teacher.profilePhoto.filename);
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }

    // Delete teacher profile
    await Teacher.findByIdAndDelete(teacher._id);

    // Delete user account
    await User.findByIdAndDelete(user._id);

    res.json({ message: 'Teacher deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Download teacher profile photo
router.get('/photo/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsDir, filename);

  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

// Get messages for teacher
router.get('/:id/messages', auth, async (req, res) => {
  try {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // If not admin, ensure teacher can only access their own messages
    if (req.user.role === 'teacher' && req.params.id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const Message = require('../models/Message');
    const messages = await Message.find({
      $or: [
        { sender: req.params.id },
        { receiver: req.params.id }
      ]
    })
    .populate('sender', 'name role')
    .populate('receiver', 'name role')
    .sort({ createdAt: -1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send message from teacher
router.post('/:id/messages', auth, async (req, res) => {
  try {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // If not admin, ensure teacher can only send from their own account
    if (req.user.role === 'teacher' && req.params.id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { receiver, subject, content, messageType } = req.body;
    const Message = require('../models/Message');

    const message = new Message({
      sender: req.params.id,
      receiver,
      subject,
      content,
      messageType: messageType || 'general'
    });

    await message.save();
    await message.populate('sender', 'name role');
    await message.populate('receiver', 'name role');

    res.status(201).json(message);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Mark message as read
router.put('/:teacherId/messages/:messageId/read', auth, async (req, res) => {
  try {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // If not admin, ensure teacher can only access their own messages
    if (req.user.role === 'teacher' && req.params.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const Message = require('../models/Message');
    const message = await Message.findById(req.params.messageId);

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    // Ensure the message belongs to this teacher
    if (message.sender.toString() !== req.params.teacherId && message.receiver.toString() !== req.params.teacherId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    message.isRead = true;
    message.readAt = new Date();
    await message.save();

    res.json(message);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get parents of students in teacher's classes
router.get('/:id/parents', auth, async (req, res) => {
  try {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // If not admin, ensure teacher can only access their own parents
    if (req.user.role === 'teacher' && req.params.id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const Class = require('../models/Class');
    const Parent = require('../models/Parent');

    // Get all classes taught by this teacher
    const classes = await Class.find({ teacher: req.params.id }).populate('students');

    // Get all unique student IDs
    const studentIds = [...new Set(classes.flatMap(cls => cls.students.map(s => s._id)))];

    // Get parents of these students
    const parents = await Parent.find({ children: { $in: studentIds } })
      .populate('user', 'name email')
      .populate('children', 'name email');

    res.json(parents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
