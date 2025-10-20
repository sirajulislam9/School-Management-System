const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const Class = require('../models/Class');
const Subject = require('../models/Subject');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    let classes;
    try {
      if (req.user.role === 'Super Admin') {
        classes = await Class.find({})
          .populate('teachers', 'name')
          .populate('students', 'name')
          .populate('subjects', 'name type papers')
          .populate('teacherAssignments.teacher', 'name')
          .populate('teacherAssignments.subject', 'name');
      } else if (req.user.role === 'Teacher') {
        classes = await Class.find({
          $or: [
            { teachers: req.user.id },
            { 'teacherAssignments.teacher': req.user.id }
          ]
        })
        .populate('students', 'name rollNumber')
        .populate('subjects', 'name type papers')
        .populate('teachers', 'name')
        .populate('teacherAssignments.teacher', 'name')
        .populate('teacherAssignments.subject', 'name');
      } else {
        // For students, find classes by their class level (since students aren't directly in students array)
        const Student = require('../models/Student');
        const student = await Student.findOne({ user: req.user.id });
        if (student) {
          classes = await Class.find({ level: student.class })
            .populate('teachers', 'name')
            .populate('subjects', 'name type papers')
            .populate('teacherAssignments.teacher', 'name')
            .populate('teacherAssignments.subject', 'name');
        } else {
          classes = [];
        }
      }
    } catch (populateError) {
      console.error('Populate error:', populateError);
      // Fallback to basic query without populate
      if (req.user.role === 'Super Admin') {
        classes = await Class.find({});
      } else if (req.user.role === 'Teacher') {
        classes = await Class.find({ teacher: req.user.id });
      } else {
        classes = await Class.find({ students: req.user.id });
      }
    }
    res.json(classes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'Teacher') return res.status(403).json({ error: 'Not authorized' });
  const { name, level, subjects } = req.body;
  try {
    // Get applicable subjects for this class level
    const applicableSubjects = await Subject.find({
      applicableClassLevels: level
    }).select('_id');

    const subjectIds = applicableSubjects.map(s => s._id);

    const newClass = new Class({
      name,
      level,
      subjects: subjectIds,
      teachers: [req.user.id]
    });
    await newClass.save();
    await newClass.populate('subjects', 'name type papers');
    await newClass.populate('teachers', 'name');
    res.status(201).json(newClass);
  } catch (err) {
    console.error('Error creating class:', err);
    res.status(400).json({ error: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  const { name, level, section, subjects, teachers, teacherAssignments } = req.body;
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check authorization: admin can update any class, teacher can only update their own
    if (req.user.role === 'Teacher' && !cls.teachers.some(t => t.toString() === req.user.id)) {
      return res.status(403).json({ error: 'Not authorized to update this class' });
    }

    cls.name = name;
    cls.level = level;
    cls.section = section || cls.section;
    cls.subjects = subjects;
    if (req.user.role === 'Super Admin' && teachers) {
      cls.teachers = teachers;
    }
    if (req.user.role === 'Super Admin' && teacherAssignments) {
      cls.teacherAssignments = teacherAssignments;
    }
    await cls.save();
    await cls.populate('subjects', 'name type papers');
    await cls.populate('teachers', 'name');
    await cls.populate('teacherAssignments.teacher', 'name');
    await cls.populate('teacherAssignments.subject', 'name');
    res.json(cls);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'Teacher') return res.status(403).json({ error: 'Not authorized' });
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls || cls.teacher.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Class not found or not authorized' });
    }
    await Class.findByIdAndDelete(req.params.id);
    res.json({ message: 'Class deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Teacher Appointment endpoints
router.get('/:id/teacher-appointments', auth, async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id)
      .populate('teacherAssignments.teacher', 'name')
      .populate('teacherAssignments.subject', 'name');
    if (!cls) {
      return res.status(404).json({ error: 'Class not found' });
    }
    res.json(cls.teacherAssignments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/teacher-appointments', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });
  const { subject, teacher } = req.body;

  try {
    const cls = await Class.findById(req.params.id);
    if (!cls) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check if appointment already exists for this subject
    const existingIndex = cls.teacherAssignments.findIndex(ta => ta.subject.toString() === subject);

    if (existingIndex !== -1) {
      // Update existing appointment
      cls.teacherAssignments[existingIndex].teacher = teacher;
    } else {
      // Add new appointment
      cls.teacherAssignments.push({ subject, teacher });
    }

    // Add teacher to teachers array if not already present
    if (!cls.teachers.includes(teacher)) {
      cls.teachers.push(teacher);
    }

    await cls.save();

    await cls.populate('teacherAssignments.teacher', 'name');
    await cls.populate('teacherAssignments.subject', 'name');

    res.status(201).json(cls.teacherAssignments);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id/teacher-appointments/:appointmentId', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls) {
      return res.status(404).json({ error: 'Class not found' });
    }

    cls.teacherAssignments = cls.teacherAssignments.filter(ta => ta._id.toString() !== req.params.appointmentId);
    await cls.save();
    res.json({ message: 'Teacher appointment removed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all classes for admin view
router.get('/admin', auth, requireRole('admin', 'super admin'), async (req, res) => {
  try {
    const classes = await Class.find({})
      .populate({
        path: 'subjects',
        select: 'name'
      })
      .populate({
        path: 'teacherAssignments.teacher',
        select: 'name rank'
      })
      .populate({
        path: 'teacherAssignments.subject',
        select: 'name'
      });
    res.json(classes);
  } catch (err) {
    console.error('Error fetching all classes for admin:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET individual class by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id)
      .populate('students', 'name rollNumber')
      .populate('subjects', 'name type papers')
      .populate('teachers', 'name')
      .populate('teacherAssignments.teacher', 'name')
      .populate('teacherAssignments.subject', 'name');

    if (!cls) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check authorization: admin can view any class, teacher can only view their own
    if (req.user.role === 'Teacher' &&
        !cls.teachers.some(t => t._id.toString() === req.user.id) &&
        !cls.teacherAssignments.some(ta => ta.teacher._id.toString() === req.user.id)) {
      return res.status(403).json({ error: 'Not authorized to view this class' });
    }

    res.json(cls);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
