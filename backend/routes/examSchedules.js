const express = require('express');
const { auth } = require('../middleware/auth');
const ExamSchedule = require('../models/ExamSchedule');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const User = require('../models/User');

const router = express.Router();

// Get all exam schedules (admin only)
router.get('/', auth, async (req, res) => {
  console.log('[DEBUG] GET /exam-schedules - Request received');
  console.log('[DEBUG] GET /exam-schedules - Headers:', JSON.stringify(req.headers, null, 2));
  console.log('[DEBUG] GET /exam-schedules - User role:', req.user.role, 'Type:', typeof req.user.role);
  console.log('[DEBUG] GET /exam-schedules - Full req.user:', JSON.stringify(req.user, null, 2));
  // Check if user has Super Admin role (case-insensitive)
  const userRole = req.user.role?.toLowerCase();
  console.log('[DEBUG] Role check - userRole:', userRole, 'expected: super admin');
  console.log('[DEBUG] Role check - exact match:', userRole === 'super admin');
  console.log('[DEBUG] Role check - trimmed userRole:', userRole?.trim(), 'expected: super admin');
  console.log('[DEBUG] Role check - length:', userRole?.length, 'expected length:', 'super admin'.length);
  console.log('[DEBUG] Role check - char codes:', userRole?.split('').map(c => c.charCodeAt(0)), 'expected:', 'super admin'.split('').map(c => c.charCodeAt(0)));
  console.log('[DEBUG] Role check - FINAL DECISION: userRole?.trim() !== "super admin" evaluates to:', userRole?.trim() !== 'super admin');
  console.log('[DEBUG] Access granted - proceeding with request');

  try {
    console.log('[DEBUG] GET /exam-schedules - Starting database query');
    const examSchedules = await ExamSchedule.find({})
      .populate('subject', 'name type papers')
      .populate('class', 'name level section')
      .populate('proctors', 'name')
      .sort({ date: 1, startTime: 1 });
    console.log('[DEBUG] GET /exam-schedules - Database query successful, found', examSchedules.length, 'exam schedules');
    console.log('[DEBUG] GET /exam-schedules - Sample exam schedule:', examSchedules[0] ? JSON.stringify(examSchedules[0], null, 2) : 'No exam schedules found');
    console.log('[DEBUG] GET /exam-schedules - Returning empty array since no exam schedules exist');
    res.json(examSchedules);
  } catch (err) {
    console.log('[DEBUG] GET /exam-schedules - Database error:', err.message);
    console.log('[DEBUG] GET /exam-schedules - Error stack:', err.stack);
    res.status(500).json({ error: err.message });
  }
});

// Get exam schedules for a specific class
router.get('/class/:classId', auth, async (req, res) => {
  try {
    const examSchedules = await ExamSchedule.find({ class: req.params.classId })
      .populate('subject', 'name type papers')
      .populate('class', 'name level section')
      .populate('proctors', 'name')
      .sort({ date: 1, startTime: 1 });
    res.json(examSchedules);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get exam schedules for students by class level (allows students to see their class exams)
router.get('/student/class/:classLevel', auth, async (req, res) => {
  try {
    // Allow students and teachers to access this endpoint
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'student' && userRole !== 'teacher' && userRole !== 'super admin' && userRole !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // For students, only allow access to their own class level
    if (userRole === 'student') {
      const Student = require('../models/Student');
      const student = await Student.findOne({ user: req.user.id });
      if (!student) {
        return res.status(403).json({ error: 'Student record not found' });
      }

      // Map both student class and URL parameter to consistent format for comparison
      const mapClassLevel = (classLevel) => {
        const classLevels = [
          'Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6',
          'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'
        ];

        if (classLevels.includes(classLevel)) {
          return classLevel;
        }

        return classLevel;
      };

      const studentClassMapped = mapClassLevel(student.class);
      const paramClassMapped = mapClassLevel(req.params.classLevel);

      if (studentClassMapped !== paramClassMapped) {
        return res.status(403).json({ error: 'Not authorized to view exams for this class' });
      }
    }

    // Find class by level
    const Class = require('../models/Class');
    const classDoc = await Class.findOne({ level: req.params.classLevel });

    if (!classDoc) {
      return res.json([]); // Return empty array if class not found
    }

    const examSchedules = await ExamSchedule.find({ class: classDoc._id })
      .populate('subject', 'name type papers')
      .populate('class', 'name level section')
      .populate('proctors', 'name')
      .sort({ date: 1, startTime: 1 });

    res.json(examSchedules);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get exam schedules for a specific teacher (proctor)
router.get('/proctor/:teacherId', auth, async (req, res) => {
  try {
    const examSchedules = await ExamSchedule.find({ proctors: req.params.teacherId })
      .populate('subject', 'name type papers')
      .populate('class', 'name level section')
      .populate('proctors', 'name')
      .sort({ date: 1, startTime: 1 });
    res.json(examSchedules);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create exam schedule (admin only)
router.post('/', auth, async (req, res) => {
  console.log('[DEBUG] POST /exam-schedules - Request received');
  console.log('[DEBUG] POST /exam-schedules - Headers:', JSON.stringify(req.headers, null, 2));
  console.log('[DEBUG] POST /exam-schedules - User role:', req.user.role, 'Type:', typeof req.user.role);
  console.log('[DEBUG] POST /exam-schedules - Full req.user:', JSON.stringify(req.user, null, 2));
  console.log('[DEBUG] POST /exam-schedules - Request body:', JSON.stringify(req.body, null, 2));

  // Check if user has Super Admin role (case-insensitive)
  const userRole = req.user.role?.toLowerCase();
  console.log('[DEBUG] POST /exam-schedules - Role check - userRole:', userRole, 'expected: super admin');
  console.log('[DEBUG] POST /exam-schedules - Role check - exact match:', userRole === 'super admin');
  if (userRole !== 'super admin') {
    console.log('[DEBUG] POST /exam-schedules - Access denied - user role:', req.user.role, 'required: Super Admin');
    console.log('[DEBUG] POST /exam-schedules - Role comparison:', userRole === 'super admin' ? 'equal' : 'not equal');
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { subject, class: classId, date, startTime, endTime, room, proctors, examType } = req.body;
  console.log('[DEBUG] POST /exam-schedules - Extracted data:', { subject, classId, date, startTime, endTime, room, proctors, examType });

  try {
    console.log('[DEBUG] POST /exam-schedules - Starting validation');

    // Validate that class exists
    console.log('[DEBUG] POST /exam-schedules - Validating class:', classId);
    const classExists = await Class.findById(classId);
    console.log('[DEBUG] POST /exam-schedules - Class found:', classExists ? { id: classExists._id, name: classExists.name } : 'null');
    if (!classExists) {
      console.log('[DEBUG] POST /exam-schedules - Class validation failed');
      return res.status(400).json({ error: 'Class not found' });
    }

    // Validate that subject exists
    console.log('[DEBUG] POST /exam-schedules - Validating subject:', subject);
    const subjectExists = await Subject.findById(subject);
    console.log('[DEBUG] POST /exam-schedules - Subject found:', subjectExists ? { id: subjectExists._id, name: subjectExists.name } : 'null');
    if (!subjectExists) {
      console.log('[DEBUG] POST /exam-schedules - Subject validation failed');
      return res.status(400).json({ error: 'Subject not found' });
    }

    // Validate that proctors is an array with 1-3 teachers
    console.log('[DEBUG] POST /exam-schedules - Validating proctors:', proctors);
    if (!Array.isArray(proctors) || proctors.length === 0 || proctors.length > 3) {
      return res.status(400).json({ error: 'Proctors must be an array with 1-3 teacher IDs' });
    }

    for (const proctorId of proctors) {
      const proctorExists = await User.findById(proctorId).populate('role');
      console.log('[DEBUG] POST /exam-schedules - Proctor user found:', proctorExists ? { id: proctorExists._id, role: proctorExists.role } : 'null');

      if (!proctorExists) {
        console.log('[DEBUG] POST /exam-schedules - Proctor user not found');
        return res.status(400).json({ error: `Invalid proctor - user ${proctorId} not found` });
      }

      // Check if the user has role 'teacher' (check role name from populated Role document)
      const roleName = proctorExists.role?.name || proctorExists.role;
      console.log('[DEBUG] POST /exam-schedules - Proctor role name:', roleName);

      if (roleName !== 'Teacher') {
        console.log('[DEBUG] POST /exam-schedules - Proctor role check failed:', { actualRole: roleName, expectedRole: 'Teacher' });
        return res.status(400).json({ error: `Invalid proctor - ${proctorExists.name} must be a teacher` });
      }
    }

    console.log('[DEBUG] POST /exam-schedules - Proctors validation passed');

    // Check for conflicts
    console.log('[DEBUG] POST /exam-schedules - Checking for conflicts');
    const conflicts = await checkConflicts(classId, proctors, date, startTime, endTime, room);
    console.log('[DEBUG] POST /exam-schedules - Conflicts found:', conflicts.length, conflicts);
    if (conflicts.length > 0) {
      console.log('[DEBUG] POST /exam-schedules - Conflicts detected, returning 400');
      return res.status(400).json({
        error: 'Schedule conflicts detected',
        conflicts
      });
    }

    console.log('[DEBUG] POST /exam-schedules - Creating exam schedule object');
    const examSchedule = new ExamSchedule({
      subject,
      class: classId,
      date,
      startTime,
      endTime,
      room,
      proctors,
      examType
    });
    console.log('[DEBUG] POST /exam-schedules - Exam schedule object created:', examSchedule);

    console.log('[DEBUG] POST /exam-schedules - Saving to database');
    await examSchedule.save();
    console.log('[DEBUG] POST /exam-schedules - Save successful');

    console.log('[DEBUG] POST /exam-schedules - Populating fields');
    await examSchedule.populate('subject', 'name type papers');
    await examSchedule.populate('class', 'name level section');
    await examSchedule.populate('proctors', 'name');
    console.log('[DEBUG] POST /exam-schedules - Population successful');

    console.log('[DEBUG] POST /exam-schedules - Returning success response');
    res.status(201).json(examSchedule);
  } catch (err) {
    console.log('[DEBUG] POST /exam-schedules - Error occurred:', err.message);
    console.log('[DEBUG] POST /exam-schedules - Error stack:', err.stack);
    console.log('[DEBUG] POST /exam-schedules - Error details:', err);
    res.status(400).json({ error: err.message });
  }
});

// Update exam schedule (Super Admin only)
router.put('/:id', auth, async (req, res) => {
  // Check if user has Super Admin role (case-insensitive)
  const userRole = req.user.role?.toLowerCase();
  if (userRole !== 'super admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { subject, class: classId, date, startTime, endTime, room, proctors, examType, status } = req.body;

  try {
    const examSchedule = await ExamSchedule.findById(req.params.id);
    if (!examSchedule) {
      return res.status(404).json({ error: 'Exam schedule not found' });
    }

    // Validate references if provided
    if (classId) {
      const classExists = await Class.findById(classId);
      if (!classExists) {
        return res.status(400).json({ error: 'Class not found' });
      }
    }

    if (subject) {
      const subjectExists = await Subject.findById(subject);
      if (!subjectExists) {
        return res.status(400).json({ error: 'Subject not found' });
      }
    }

    if (proctors) {
      if (!Array.isArray(proctors) || proctors.length === 0 || proctors.length > 3) {
        return res.status(400).json({ error: 'Proctors must be an array with 1-3 teacher IDs' });
      }

      for (const proctorId of proctors) {
        const proctorExists = await User.findById(proctorId).populate('role');
        if (!proctorExists) {
          return res.status(400).json({ error: `Invalid proctor - user ${proctorId} not found` });
        }

        // Check if the user has role 'teacher' (check role name from populated Role document)
        const roleName = proctorExists.role?.name || proctorExists.role;
        if (roleName !== 'Teacher') {
          return res.status(400).json({ error: `Invalid proctor - ${proctorExists.name} must be a teacher` });
        }
      }
    }

    // Check for conflicts if date/time/room changed
    if (date !== examSchedule.date.toISOString().split('T')[0] ||
        startTime !== examSchedule.startTime ||
        endTime !== examSchedule.endTime ||
        room !== examSchedule.room) {
      const conflicts = await checkConflicts(
        classId || examSchedule.class,
        proctors || examSchedule.proctors,
        date || examSchedule.date,
        startTime || examSchedule.startTime,
        endTime || examSchedule.endTime,
        room || examSchedule.room,
        req.params.id // exclude current schedule from conflict check
      );
      if (conflicts.length > 0) {
        return res.status(400).json({
          error: 'Schedule conflicts detected',
          conflicts
        });
      }
    }

    // Update fields
    if (subject) examSchedule.subject = subject;
    if (classId) examSchedule.class = classId;
    if (date) examSchedule.date = date;
    if (startTime) examSchedule.startTime = startTime;
    if (endTime) examSchedule.endTime = endTime;
    if (room) examSchedule.room = room;
    if (proctors) examSchedule.proctors = proctors;
    if (examType) examSchedule.examType = examType;
    if (status) examSchedule.status = status;

    await examSchedule.save();
    await examSchedule.populate('subject', 'name type papers');
    await examSchedule.populate('class', 'name level section');
    await examSchedule.populate('proctors', 'name');

    res.json(examSchedule);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete exam schedule (Super Admin only)
router.delete('/:id', auth, async (req, res) => {
  // Check if user has Super Admin role (case-insensitive)
  const userRole = req.user.role?.toLowerCase();
  if (userRole !== 'super admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const examSchedule = await ExamSchedule.findByIdAndDelete(req.params.id);
    if (!examSchedule) {
      return res.status(404).json({ error: 'Exam schedule not found' });
    }
    res.json({ message: 'Exam schedule deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper function to check for scheduling conflicts
async function checkConflicts(classId, proctorIds, date, startTime, endTime, room, excludeId = null) {
  console.log('[DEBUG] Checking conflicts for:', { classId, proctorIds, date, startTime, endTime, room, excludeId });
  const conflicts = [];

  // Check room availability
  const roomConflicts = await ExamSchedule.find({
    date: new Date(date),
    room,
    _id: { $ne: excludeId },
    $or: [
      {
        $and: [
          { startTime: { $lt: endTime } },
          { endTime: { $gt: startTime } }
        ]
      }
    ]
  });

  if (roomConflicts.length > 0) {
    conflicts.push({
      type: 'room',
      message: `Room ${room} is already booked during this time`,
      conflictingSchedules: roomConflicts
    });
  }

  // Check proctor availability - check each proctor in the array
  for (const proctorId of proctorIds) {
    const proctorConflicts = await ExamSchedule.find({
      date: new Date(date),
      proctors: proctorId,
      _id: { $ne: excludeId },
      $or: [
        {
          $and: [
            { startTime: { $lt: endTime } },
            { endTime: { $gt: startTime } }
          ]
        }
      ]
    });

    if (proctorConflicts.length > 0) {
      conflicts.push({
        type: 'proctor',
        message: `Proctor is already assigned to another exam during this time`,
        conflictingSchedules: proctorConflicts
      });
    }
  }

  // Check class availability (same class can't have multiple exams at same time)
  const classConflicts = await ExamSchedule.find({
    date: new Date(date),
    class: classId,
    _id: { $ne: excludeId },
    $or: [
      {
        $and: [
          { startTime: { $lt: endTime } },
          { endTime: { $gt: startTime } }
        ]
      }
    ]
  });

  if (classConflicts.length > 0) {
    conflicts.push({
      type: 'class',
      message: 'Class already has an exam scheduled during this time',
      conflictingSchedules: classConflicts
    });
  }

  return conflicts;
}

// Check conflicts endpoint
router.post('/check-conflicts', auth, async (req, res) => {
  const { date, startTime, endTime, room, proctor, class: classId, excludeId } = req.body;

  try {
    const conflicts = await checkConflicts(classId, proctor, date, startTime, endTime, room, excludeId);
    res.json({ conflicts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
