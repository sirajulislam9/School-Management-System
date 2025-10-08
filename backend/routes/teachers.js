const express = require('express');
const auth = require('../middleware/auth');
const Teacher = require('../models/Teacher');
const User = require('../models/User');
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

// Get all teachers (public)
router.get('/', async (req, res) => {
  try {
    const teachers = await Teacher.find({ isActive: true })
      .populate('user', 'name email')
      .select('-joiningDate') // Don't show joining date on public view
      .sort({ createdAt: -1 });
    res.json(teachers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all teachers for admin (including inactive)
router.get('/admin', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const teachers = await Teacher.find()
      .populate('user', 'name email')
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
      .select('-joiningDate'); // Don't show joining date on public view

    if (!teacher) {
      return res.status(404).json({ error: 'Teacher not found' });
    }

    res.json(teacher);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create teacher (admin only)
router.post('/', auth, upload.single('profilePhoto'), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const {
    name,
    email,
    password,
    educationQualification,
    researchSubject,
    researchProfileLinks,
    contactNumber,
    bio,
    subjects,
    experience,
    joiningDate,
    socialLinks,
    teacherId,
    rank
  } = req.body;

  console.log('Creating teacher with data:', { name, email, teacherId }); // Debug log

  try {
    // Create user account first
    const hashedPassword = await require('bcryptjs').hash(password, 10);
    console.log('Password hashed successfully'); // Debug log
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: 'teacher'
    });
    await user.save();
    console.log('User created with ID:', user._id); // Debug log

    // Handle teacher ID
    let finalTeacherId;
    if (teacherId) {
      // Validate format: JUFM-{4 uppercase letters separated by hyphens}
      const teacherIdRegex = /^JUFM-[A-Z]-[A-Z]-[A-Z]-[A-Z]$/;
      if (!teacherIdRegex.test(teacherId)) {
        return res.status(400).json({ error: 'Teacher ID must be in format JUFM-{4 uppercase letters} (e.g., JUFM-A-B-C-D)' });
      }

      // Check uniqueness
      const existingTeacher = await Teacher.findOne({ teacherId });
      if (existingTeacher) {
        return res.status(400).json({ error: 'Teacher ID already exists' });
      }

      finalTeacherId = teacherId;
    } else {
      // Generate unique teacher ID
      finalTeacherId = await generateUniqueTeacherId();
    }

    // Handle profile photo
    let profilePhoto = null;
    if (req.file) {
      profilePhoto = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path
      };
    }

    // Parse research profile links
    let parsedResearchLinks = [];
    if (researchProfileLinks) {
      try {
        parsedResearchLinks = JSON.parse(researchProfileLinks);
      } catch (e) {
        parsedResearchLinks = [];
      }
    }

    // Parse social links
    let parsedSocialLinks = {};
    if (socialLinks) {
      try {
        parsedSocialLinks = JSON.parse(socialLinks);
      } catch (e) {
        parsedSocialLinks = {};
      }
    }

    // Parse subjects
    let parsedSubjects = [];
    if (subjects) {
      try {
        parsedSubjects = JSON.parse(subjects);
      } catch (e) {
        parsedSubjects = subjects.split(',').map(s => s.trim());
      }
    }

    // Create teacher profile
    console.log('Creating teacher profile with teacherId:', finalTeacherId); // Debug log
    const teacher = new Teacher({
      user: user._id,
      teacherId: finalTeacherId,
      name,
      educationQualification,
      researchSubject,
      researchProfileLinks: parsedResearchLinks,
      joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
      socialLinks: parsedSocialLinks,
      contactNumber,
      bio,
      subjects: parsedSubjects,
      experience: parseInt(experience) || 0,
      rank,
      profilePhoto
    });

    await teacher.save();
    console.log('Teacher profile created with ID:', teacher._id); // Debug log
    await teacher.populate('user', 'name email');

    console.log('Teacher creation successful:', { teacherId: finalTeacherId, userId: user._id }); // Debug log
    res.status(201).json(teacher);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update teacher (admin only)
router.put('/:id', auth, upload.single('profilePhoto'), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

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

    // Parse subjects
    if (subjects) {
      try {
        teacher.subjects = JSON.parse(subjects);
      } catch (e) {
        teacher.subjects = subjects.split(',').map(s => s.trim());
      }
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
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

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
router.delete('/by-email/:email', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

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