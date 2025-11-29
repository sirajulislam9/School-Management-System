const express = require('express');
const { auth, requireRole, requirePermission } = require('../middleware/auth');
const Student = require('../models/Student');
const User = require('../models/User');
const Class = require('../models/Class');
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

// Get all students (admin only) or students by class/section (teachers allowed for their classes)
router.get('/', auth, async (req, res) => {
  try {
    const { class: classLevel, section, page = 1, limit = 50, search } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    if (req.user.role === 'Super Admin') {
      // Super Admin can see all
      let query = {};
      if (classLevel) query.class = classLevel;
      if (section) query.section = section;
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { studentId: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }

      // Get total count for pagination
      const total = await Student.countDocuments(query);

      const students = await Student.find(query)
        .populate('user', 'name email')
        .populate('subjects.subject')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum);

      res.json({
        students,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(total / limitNum),
          totalStudents: total,
          hasNextPage: pageNum * limitNum < total,
          hasPrevPage: pageNum > 1
        }
      });
    } else if (req.user.role === 'Teacher') {
      // Teacher can only see students in their assigned classes
      console.log('Teacher student fetch - Params:', { classLevel, section });
      console.log('Teacher student fetch - User ID:', req.user.id);

      if (!classLevel || !section) {
        return res.status(400).json({ error: 'Class and section required for teachers' });
      }

      // Check if teacher is assigned to this class
      const classDoc = await Class.findOne({ level: classLevel, section });
      console.log('Teacher student fetch - Class doc found:', !!classDoc);
      if (classDoc) {
        console.log('Teacher student fetch - Class doc:', {
          level: classDoc.level,
          section: classDoc.section,
          teacherAssignments: classDoc.teacherAssignments?.map(ta => ({
            teacher: ta.teacher.toString(),
            subject: ta.subject?.name || ta.subject
          }))
        });
      }

      if (!classDoc) {
        return res.status(404).json({ error: 'Class not found' });
      }

      const isAssigned = classDoc.teacherAssignments.some(ta =>
        ta.teacher.toString() === req.user.id
      );
      console.log('Teacher student fetch - Is assigned:', isAssigned);

      if (!isAssigned) {
        return res.status(403).json({ error: 'Not authorized to view students in this class' });
      }

      const students = await Student.find({ class: classLevel, section, isActive: true })
        .populate('user', 'name email')
        .populate('subjects.subject')
        .sort({ rollNumber: 1 });
      res.json(students);
    } else if (req.user.role === 'librarian') {
      // Librarian can see all active students for borrowing purposes
      let query = { isActive: true };
      if (classLevel) query.class = classLevel;
      if (section) query.section = section;

      const students = await Student.find(query)
        .populate('user', 'name email')
        .populate('subjects.subject')
        .sort({ name: 1 });
      res.json(students);
    } else {
      return res.status(403).json({ error: 'Not authorized' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get students by class (admin only)
router.get('/class/:className', auth, requirePermission('students', 'read'), async (req, res) => {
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
router.get('/next-id/:className', auth, requirePermission('students', 'create'), async (req, res) => {
  try {
    const studentId = await Student.generateNextId(req.params.className);
    res.json({ studentId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single student by ID
router.get('/:id', auth, requirePermission('students', 'read'), async (req, res) => {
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
router.post('/', auth, requirePermission('students', 'create'), upload.single('profilePhoto'), async (req, res) => {
  // Temporarily disable detailed logging for production
  // console.log('=== STUDENT CREATION REQUEST ===');
  // console.log('Headers:', req.headers);
  // console.log('Body keys:', Object.keys(req.body));
  // console.log('Body values:', req.body);
  // console.log('File:', req.file);

  // Parse subjects array from FormData - handle both old and new formats
  let subjects = [];
  if (req.body.subjects) {
    try {
      // Try to parse as JSON first (new format)
      subjects = JSON.parse(req.body.subjects);
    } catch (e) {
      // Fall back to old format parsing
      Object.keys(req.body).forEach(key => {
        const match = key.match(/^subjects\[(\d+)\]\[(\w+)\]$/);
        if (match) {
          const index = parseInt(match[1]);
          const field = match[2];
          if (!subjects[index]) subjects[index] = {};
          subjects[index][field] = req.body[key];
        }
      });
    }
  }
  // console.log('Parsed subjects:', subjects);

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

  // console.log('Extracted fields:', {
  //   name,
  //   email,
  //   password: password ? '[REDACTED]' : undefined,
  //   studentClass,
  //   section,
  //   rollNumber,
  //   dateOfBirth,
  //   gender,
  //   address,
  //   contactNumber,
  //   parentContact,
  //   admissionDate
  // });

  try {
    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Generate unique student ID
    const studentId = await Student.generateNextId(studentClass);

    // Generate login code
    const loginCode = Student.generateLoginCode();

    // Create user account first
    const hashedPassword = await require('bcryptjs').hash(password, 10);

    // Find the Student role by name
    const Role = require('../models/Role');
    const studentRole = await Role.findOne({ name: 'Student' });
    if (!studentRole) {
      return res.status(500).json({ error: 'Student role not configured' });
    }

    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: studentRole._id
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

    // Add student to the corresponding class
    const classDoc = await Class.findOne({
      level: studentClass,
      section: section || 'A'
    });

    if (classDoc) {
      if (!classDoc.students.includes(user._id)) {
        classDoc.students.push(user._id);
        await classDoc.save();
      }
    }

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
router.put('/:id', auth, requirePermission('students', 'update'), upload.single('profilePhoto'), async (req, res) => {


  // Parse subjects array from FormData - handle both old and new formats
  let subjects = [];
  if (req.body.subjects) {
    try {
      // Try to parse as JSON first (new format)
      subjects = JSON.parse(req.body.subjects);
    } catch (e) {
      // Fall back to old format parsing
      Object.keys(req.body).forEach(key => {
        const match = key.match(/^subjects\[(\d+)\]\[(\w+)\]$/);
        if (match) {
          const index = parseInt(match[1]);
          const field = match[2];
          if (!subjects[index]) subjects[index] = {};
          subjects[index][field] = req.body[key];
        }
      });
    }
  }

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

    // Handle class/section changes
    const oldClass = student.class;
    const oldSection = student.section;
    const newClass = studentClass || student.class;
    const newSection = section || student.section;

    // If class or section changed, update class documents
    if (oldClass !== newClass || oldSection !== newSection) {
      // Remove from old class
      const oldClassDoc = await Class.findOne({
        level: oldClass,
        section: oldSection
      });
      if (oldClassDoc) {
        oldClassDoc.students = oldClassDoc.students.filter(id => id.toString() !== student.user.toString());
        await oldClassDoc.save();
      }

      // Add to new class
      const newClassDoc = await Class.findOne({
        level: newClass,
        section: newSection
      });
      if (newClassDoc && !newClassDoc.students.includes(student.user)) {
        newClassDoc.students.push(student.user);
        await newClassDoc.save();
      }
    }

    // Update fields
    student.name = name || student.name;
    student.email = email || student.email;
    student.class = newClass;
    student.section = newSection;
    student.rollNumber = rollNumber || student.rollNumber;
    student.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : student.dateOfBirth;
    student.gender = gender || student.gender;
    student.address = address || student.address;
    student.contactNumber = contactNumber || student.contactNumber;
    student.parentContact = parentContact || student.parentContact;
    student.isActive = isActive !== undefined ? isActive === 'true' : student.isActive;
    student.subjects = subjects ? subjects.map(s => ({ subject: s.subject, paper: s.paper })) : student.subjects;

    await student.save();
    const populatedStudent = await Student.findById(student._id)
      .populate('user', 'name email')
      .populate('subjects.subject');

    res.json(populatedStudent);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete student (admin only)
router.delete('/:id', auth, requirePermission('students', 'delete'), async (req, res) => {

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

    // Remove student from class
    const classDoc = await Class.findOne({
      level: student.class,
      section: student.section
    });
    if (classDoc) {
      classDoc.students = classDoc.students.filter(id => id.toString() !== student.user.toString());
      await classDoc.save();
    }

    // Delete student profile
    await Student.findByIdAndDelete(req.params.id);

    res.json({ message: 'Student deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Generate new login code for student
router.post('/:id/generate-code', auth, requirePermission('students', 'update'), async (req, res) => {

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

// Clear all students (admin only)
router.delete('/clear-all', auth, requirePermission('students', 'delete'), async (req, res) => {

  try {
    const result = await Student.deleteMany({});
    res.json({
      message: `Successfully cleared all ${result.deletedCount} students`,
      deletedCount: result.deletedCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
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
