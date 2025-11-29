const express = require('express');
const mongoose = require('mongoose');
const { auth, requireRole } = require('../middleware/auth');
const Parent = require('../models/Parent');
const Student = require('../models/Student');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Grade = require('../models/Grade');
const Assignment = require('../models/Assignment');
const Fee = require('../models/Fee');
const Message = require('../models/Message');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const multer = require('multer');
const path = require('path');

// Map class levels from student format to class level format
const mapClassLevel = (classLevel) => {
  const mapping = {
    'Reception': 'Reception',
    'Year 1': 'Year 1',
    'Year 2': 'Year 2',
    'Year 3': 'Year 3',
    'Year 4': 'Year 4',
    'Year 5': 'Year 5',
    'Year 6': 'Year 6',
    'Year 7': 'Year 7',
    'Year 8': 'Year 8',
    'Year 9': 'Year 9',
    'Year 10': 'Year 10',
    'Year 11': 'Year 11',
    'Year 12': 'Year 12',
    'Year 13': 'Year 13'
  };
  return mapping[classLevel] || classLevel;
};

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'backend/uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'parent-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// Get all parents (Admin only)
router.get('/', auth, requireRole('Super Admin'), async (req, res) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    let query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { parentId: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // Get total count for pagination
    const total = await Parent.countDocuments(query);

    const parents = await Parent.find(query)
      .populate('user', 'name email')
      .populate('children', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      parents,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalParents: total,
        hasNextPage: pageNum * limitNum < total,
        hasPrevPage: pageNum > 1
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create new parent (Admin only)
router.post('/', auth, requireRole('Super Admin'), async (req, res) => {
  try {

    const { name, email, password, phone, address, occupation, relationship, children } = req.body;

    // Validate required fields
    if (!children || children.length === 0) {
      return res.status(400).json({ error: 'At least one child must be assigned to create a parent account' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Verify all children exist as students
    const students = await Student.find({ user: { $in: children } });
    if (students.length !== children.length) {
      return res.status(400).json({ error: 'One or more specified children do not exist as students' });
    }

    // Check if any of the children are already assigned to another parent
    if (children && children.length > 0) {
      const existingParents = await Parent.find({
        children: { $in: children }
      });

      if (existingParents.length > 0) {
        // Get student details to provide better error message
        const students = await Student.find({ user: { $in: children } });
        const conflictingStudents = students.map(student =>
          `${student.name} (ID: ${student.studentId}, Roll: ${student.rollNumber})`
        ).join(', ');

        return res.status(400).json({
          error: `The following students are already assigned to another parent: ${conflictingStudents}. Each student can only have one parent account.`
        });
      }
    }

    // Generate unique parent ID
    const { generateUniqueParentId } = require('../utils/idGenerator');
    const parentId = await generateUniqueParentId();

    // Create user account
    const hashedPassword = require('bcryptjs').hashSync(password, 10);

    // Find the Parent role by name
    const Role = require('../models/Role');
    const parentRole = await Role.findOne({ name: 'Parent' });
    if (!parentRole) {
      return res.status(400).json({ error: 'Parent role not configured' });
    }

    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: parentRole._id
    });

    await user.save();

    // Create parent profile
    const parent = new Parent({
      user: user._id,
      parentId,
      name,
      email,
      phone,
      address,
      occupation,
      relationship,
      children: children || []
    });

    await parent.save();
    console.log('Created parent with parentId:', parentId);

    const populatedParent = await Parent.findById(parent._id)
      .populate('user', 'name email')
      .populate('children', 'name email');

    res.status(201).json(populatedParent);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update parent (Admin only)
router.put('/:id', auth, requireRole('Super Admin'), async (req, res) => {
  try {

    const { name, email, phone, address, occupation, relationship, children } = req.body;

    const parent = await Parent.findById(req.params.id);
    if (!parent) {
      return res.status(404).json({ error: 'Parent not found' });
    }

    // Check if any of the children are already assigned to another parent (excluding current parent)
    if (children && children.length > 0) {
      const existingParents = await Parent.find({
        _id: { $ne: req.params.id }, // Exclude current parent
        children: { $in: children }
      });

      if (existingParents.length > 0) {
        // Get student details to provide better error message
        const students = await Student.find({ user: { $in: children } });
        const conflictingStudents = students.map(student =>
          `${student.name} (ID: ${student.studentId}, Roll: ${student.rollNumber})`
        ).join(', ');

        return res.status(400).json({
          error: `The following students are already assigned to another parent: ${conflictingStudents}. Each student can only have one parent account.`
        });
      }
    }

    // Update user info if name or email changed
    if (name || email) {
      const updateUserData = {};
      if (name) updateUserData.name = name;
      if (email) updateUserData.email = email;
      await User.findByIdAndUpdate(parent.user, updateUserData);
    }

    // Update parent profile
    const updateData = {};
    if (phone !== undefined) updateData.phone = phone;
    if (address !== undefined) updateData.address = address;
    if (occupation !== undefined) updateData.occupation = occupation;
    if (relationship !== undefined) updateData.relationship = relationship;
    if (children !== undefined) updateData.children = children;

    const updatedParent = await Parent.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    )
      .populate('user', 'name email')
      .populate('children', 'name email');

    res.json(updatedParent);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete parent (Admin only)
router.delete('/:id', auth, requireRole('Super Admin'), async (req, res) => {
  try {

    const parent = await Parent.findById(req.params.id);
    if (!parent) {
      return res.status(404).json({ error: 'Parent not found' });
    }

    // Delete user account
    await User.findByIdAndDelete(parent.user);
    // Delete parent profile
    await Parent.findByIdAndDelete(req.params.id);

    res.json({ message: 'Parent deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get parent profile
router.get('/profile', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id })
      .populate('children', 'name email')
      .populate('user', 'name email');

    if (!parent) {
      return res.status(404).json({ error: 'Parent profile not found' });
    }

    res.json(parent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update parent profile
router.put('/profile', auth, upload.single('profilePhoto'), async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent) {
      return res.status(404).json({ error: 'Parent profile not found' });
    }

    const { name, phone, address, occupation, relationship, emergencyContact } = req.body;

    // Update user basic info
    if (name) {
      await User.findByIdAndUpdate(req.user.id, { name });
    }

    // Update parent profile
    const updateData = {};
    if (phone !== undefined) updateData.phone = phone;
    if (address !== undefined) updateData.address = address;
    if (occupation !== undefined) updateData.occupation = occupation;
    if (relationship !== undefined) updateData.relationship = relationship;

    if (emergencyContact) {
      updateData.emergencyContact = JSON.parse(emergencyContact);
    }

    if (req.file) {
      updateData.profilePhoto = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        uploadedAt: new Date()
      };
    }

    const updatedParent = await Parent.findByIdAndUpdate(
      parent._id,
      updateData,
      { new: true }
    ).populate('children', 'name email');

    res.json(updatedParent);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get children information
router.get('/children', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent || !parent.children.length) {
      return res.json([]);
    }

    const children = await Student.find({ user: { $in: parent.children } })
      .populate('user', 'name email')
      .select('studentId name class section rollNumber dateOfBirth profilePhoto');

    res.json(children);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get child's attendance
router.get('/children/:studentId/attendance', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent || !parent.children.some(child => child.toString() === req.params.studentId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { month, year } = req.query;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    // Find attendance records where the student is in the records array
    const attendanceDocs = await Attendance.find({
      'records.student': req.params.studentId,
      date: { $gte: startDate, $lte: endDate }
    })
    .populate('class', 'level')
    .populate('subject_id', 'name')
    .sort({ date: 1 });

    // Transform the data to return attendance records for the specific student
    const attendance = attendanceDocs.map(doc => {
      const record = doc.records.find(r => r.student.toString() === req.params.studentId);
      return {
        date: doc.date,
        status: record ? record.status : 'absent',
        class: doc.class,
        subject: doc.subject_id
      };
    });

    res.json(attendance);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get child's grades
router.get('/children/:studentId/grades', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent || !parent.children.some(child => child.toString() === req.params.studentId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const grades = await Grade.find({
      student: req.params.studentId,
      isPublished: true
    })
    .populate('subject', 'name type')
    .populate('teacher', 'name')
    .populate('class', 'level')
    .sort({ examDate: -1 });

    res.json(grades);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get child's assignments
router.get('/children/:studentId/assignments', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent || !parent.children.some(child => child.toString() === req.params.studentId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const student = await Student.findOne({ user: req.params.studentId });
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const mappedLevel = mapClassLevel(student.class);
    const classDoc = await Class.findOne({ level: mappedLevel });
    if (!classDoc) {
      return res.json([]);
    }

    const assignments = await Assignment.find({
      class: classDoc._id,
      status: 'published',
      $or: [
        { subject: { $in: student.subjects.map(s => s.subject || s) } },
        { 'submissions.student': req.params.studentId }
      ]
    })
    .populate('subject', 'name type')
    .populate('teacher', 'name')
    .populate('class', 'level')
    .sort({ dueDate: 1 });

    res.json(assignments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get child's fees
router.get('/children/:studentId/fees', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent || !parent.children.some(child => child.toString() === req.params.studentId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const student = await Student.findOne({ user: req.params.studentId });
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const fees = await Fee.find({
      student: student._id
    })
    .populate('class', 'name')
    .sort({ dueDate: 1 });

    res.json(fees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get child's subjects
router.get('/children/:studentId/subjects', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent || !parent.children.some(child => child.toString() === req.params.studentId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const student = await Student.findOne({ user: req.params.studentId });
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Handle both old and new subject structure
    const subjectIds = student.subjects.map(s => {
      if (typeof s === 'object' && s.subject) {
        return s.subject;
      }
      return s;
    }).filter(id => id); // Filter out any null/undefined values

    if (subjectIds.length === 0) {
      return res.json([]);
    }

    const subjects = await Subject.find({
      _id: { $in: subjectIds }
    }).populate('teachers', 'name');

    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Pay fee online
router.post('/fees/:feeId/pay', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const fee = await Fee.findById(req.params.feeId);
    if (!fee) {
      return res.status(404).json({ error: 'Fee not found' });
    }

    // Get the student to check access
    const student = await Student.findById(fee.student);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Check if parent has access to this student's fee
    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent || !parent.children.some(child => child.toString() === student.user.toString())) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (fee.status === 'paid') {
      return res.status(400).json({ error: 'Fee already paid' });
    }

    // In a real application, integrate with payment gateway
    // For now, simulate payment
    fee.status = 'paid';
    fee.paymentDate = new Date();
    fee.paymentMethod = 'online';
    fee.transactionId = 'TXN_' + Date.now();

    await fee.save();

    // Send notification to admins
    const Notification = require('../models/Notification');
    const User = require('../models/User');

    // Find all admin users
    const adminUsers = await User.find({ role: { $in: ['Super Admin', 'Admin'] } });

    // Create notifications for each admin
    const notifications = adminUsers.map(admin => ({
      recipient: admin._id,
      title: 'Fee Payment Received',
      message: `Payment of $${fee.totalAmount || fee.amount} received for ${fee.feeItems && fee.feeItems.length > 0 ? fee.feeItems[0].feeType : fee.feeType} fee from parent ${req.user.name} for student ${student.name}`,
      type: 'payment',
      priority: 'medium'
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    res.json({ message: 'Payment successful', fee });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get messages for parent
router.get('/messages', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const messages = await Message.find({
      $or: [
        { sender: req.user.id },
        { receiver: req.user.id }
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

// Send message
router.post('/messages', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { receiver, subject, content, messageType } = req.body;

    const message = new Message({
      sender: req.user.id,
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

// Get news/notices relevant to parent's children
router.get('/news-notices', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent || !parent.children.length) {
      return res.json({ news: [], notices: [] });
    }

    // Get news and notices (general only for now)
    const News = require('../models/News');
    const Notice = require('../models/Notice');

    const news = await News.find({
      type: 'general',
      published: true
    }).sort({ createdAt: -1 }).limit(10);

    const notices = await Notice.find({
      type: 'general',
      published: true
    }).sort({ createdAt: -1 }).limit(10);

    res.json({ news, notices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get notifications for parent
router.get('/notifications', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const Notification = require('../models/Notification');
    const notifications = await Notification.find({
      recipient: req.user.id
    })
    .sort({ createdAt: -1 })
    .limit(50); // Limit to last 50 notifications

    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark notification as read
router.put('/notifications/:id/read', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const Notification = require('../models/Notification');
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    if (notification.recipient.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    res.json(notification);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get contacts (teachers of children) for messaging
router.get('/contacts', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parent = await Parent.findOne({ user: req.user.id });
    if (!parent || !parent.children.length) {
      return res.json([]);
    }

    // Get students
    const students = await Student.find({ user: { $in: parent.children } });

    // Get unique teachers from students' subjects
    const teacherIds = [];
    students.forEach(student => {
      student.subjects.forEach(sub => {
        if (sub.teacher && !teacherIds.includes(sub.teacher.toString())) {
          teacherIds.push(sub.teacher.toString());
        }
      });
    });

    const teachers = await User.find({ _id: { $in: teacherIds } }).select('name');

    const contacts = teachers.map(teacher => ({
      user: { _id: teacher._id, name: teacher.name },
      relationship: 'Teacher'
    }));

    res.json(contacts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get unread notification count
router.get('/notifications/unread-count', auth, async (req, res) => {
  try {
    if (req.user.role !== 'Parent') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const Notification = require('../models/Notification');
    const count = await Notification.countDocuments({
      recipient: req.user.id,
      isRead: false
    });

    res.json({ count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create notification (Admin/Teacher only - for sending to parents)
router.post('/notifications', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { recipients, title, message, type, priority, expiresAt } = req.body;
    const Notification = require('../models/Notification');

    const notifications = recipients.map(recipientId => ({
      recipient: recipientId,
      title,
      message,
      type: type || 'general',
      priority: priority || 'medium',
      expiresAt: expiresAt ? new Date(expiresAt) : undefined
    }));

    const createdNotifications = await Notification.insertMany(notifications);

    res.status(201).json(createdNotifications);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
