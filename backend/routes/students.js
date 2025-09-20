const express = require('express');
const auth = require('../middleware/auth');
const Student = require('../models/Student');
const User = require('../models/User');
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
    cb(null, 'student-' + uniqueSuffix + path.extname(file.originalname));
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

// Get all students (admin only)
router.get('/', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const students = await Student.find()
      .populate('user', 'name email')
      .populate('subjects.subject')
      .sort({ createdAt: -1 });
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get students by class (admin only)
router.get('/class/:className', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const students = await Student.find({
      class: req.params.className,
      isActive: true
    })
      .populate('user', 'name email')
      .populate('subjects.subject')
      .sort({ rollNumber: 1 });
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get next student ID for a class
router.get('/next-id/:className', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const studentId = await Student.generateNextId(req.params.className);
    res.json({ studentId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single student by ID
router.get('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const student = await Student.findById(req.params.id)
      .populate('user', 'name email')
      .populate('subjects.subject');

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    res.json(student);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get student by studentId (for students to get their own data)
router.get('/student/:studentId', auth, async (req, res) => {
  try {
    // Allow admin or the student themselves
    if (req.user.role !== 'admin' && req.user.role !== 'student') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const student = await Student.findOne({ studentId: req.params.studentId })
      .populate('user', 'name email')
      .populate('subjects.subject');

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // If student, only allow access to their own data
    if (req.user.role === 'student' && student.user._id.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json(student);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create student (admin only)
router.post('/', auth, upload.single('profilePhoto'), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  // Parse subjects array from FormData
  const subjects = [];
  Object.keys(req.body).forEach(key => {
    const match = key.match(/^subjects\[(\d+)\]\[(\w+)\]$/);
    if (match) {
      const index = parseInt(match[1]);
      const field = match[2];
      if (!subjects[index]) subjects[index] = {};
      subjects[index][field] = req.body[key];
    }
  });

  const {
    name,
    email,
    password,
    class: studentClass,
    section,
    rollNumber,
    dateOfBirth,
    gender,
    address,
    contactNumber,
    parentContact,
    admissionDate
  } = req.body;

  try {
    // Check if email already exists
    console.log('Checking email:', email);
    const existingUser = await User.findOne({ email });
    console.log('Existing user found:', !!existingUser);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Generate unique student ID
    const studentId = await Student.generateNextId(studentClass);

    // Generate login code
    const loginCode = Student.generateLoginCode();

    // Create user account first
    const hashedPassword = await require('bcryptjs').hash(password, 10);
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: 'student'
    });
    await user.save();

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

    // Create student profile
    const student = new Student({
      user: user._id,
      studentId,
      name,
      class: studentClass,
      section: section || 'A',
      rollNumber,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      gender,
      address,
      contactNumber,
      parentContact,
      email,
      admissionDate: admissionDate ? new Date(admissionDate) : new Date(),
      subjects: subjects ? subjects.map(s => ({ subject: s.subject, paper: s.paper })) : [],
      loginCode,
      profilePhoto
    });

    await student.save();

    const populatedStudent = await Student.findById(student._id)
      .populate('user', 'name email')
      .populate('subjects.subject');

    res.status(201).json({
      ...populatedStudent.toObject(),
      loginCode // Include login code in response for admin
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update student (admin only)
router.put('/:id', auth, upload.single('profilePhoto'), async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }


  // Parse subjects array from FormData
  const subjects = [];
  Object.keys(req.body).forEach(key => {
    const match = key.match(/^subjects\[(\d+)\]\[(\w+)\]$/);
    if (match) {
      const index = parseInt(match[1]);
      const field = match[2];
      if (!subjects[index]) subjects[index] = {};
      subjects[index][field] = req.body[key];
    }
  });

  const {
    name,
    email,
    class: studentClass,
    section,
    rollNumber,
    dateOfBirth,
    gender,
    address,
    contactNumber,
    parentContact,
    isActive
  } = req.body;

  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Handle profile photo
    if (req.file) {
      // Delete old photo if exists
      if (student.profilePhoto && student.profilePhoto.filename) {
        const oldPath = path.join(uploadsDir, student.profilePhoto.filename);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      student.profilePhoto = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path
      };
    }

    // Update fields
    student.name = name || student.name;
    student.email = email || student.email;
    student.class = studentClass || student.class;
    student.section = section || student.section;
    student.rollNumber = rollNumber || student.rollNumber;
    student.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : student.dateOfBirth;
    student.gender = gender || student.gender;
    student.address = address || student.address;
    student.contactNumber = contactNumber || student.contactNumber;
    student.parentContact = parentContact || student.parentContact;
    student.isActive = isActive !== undefined ? isActive === 'true' : student.isActive;
    student.subjects = subjects ? subjects.map(s => ({ subject: s.subject, paper: s.paper })) : student.subjects;

    await student.save();
    await student.populate('user', 'name email').populate('subjects.subject');

    res.json(student);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete student (admin only)
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Delete profile photo if exists
    if (student.profilePhoto && student.profilePhoto.filename) {
      const photoPath = path.join(uploadsDir, student.profilePhoto.filename);
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }

    // Delete student profile
    await Student.findByIdAndDelete(req.params.id);

    res.json({ message: 'Student deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Generate new login code for student
router.post('/:id/generate-code', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const newLoginCode = Student.generateLoginCode();
    student.loginCode = newLoginCode;
    student.loginCodeExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await student.save();

    res.json({
      studentId: student.studentId,
      loginCode: newLoginCode,
      expiresAt: student.loginCodeExpires
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Download student profile photo
router.get('/photo/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsDir, filename);

  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

module.exports = router;