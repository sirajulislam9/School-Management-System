const express = require('express');
const auth = require('../middleware/auth');
const Class = require('../models/Class');
const Subject = require('../models/Subject');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    let classes;
    try {
      if (req.user.role === 'admin') {
        classes = await Class.find({})
          .populate('teacher', 'name')
          .populate('students', 'name')
          .populate('subjects', 'name type papers');
      } else if (req.user.role === 'teacher') {
        classes = await Class.find({ teachers: req.user.id })
          .populate('students', 'name')
          .populate('subjects', 'name type papers')
          .populate('teachers', 'name');
      } else {
        classes = await Class.find({ students: req.user.id })
          .populate('teachers', 'name')
          .populate('subjects', 'name type papers');
      }
    } catch (populateError) {
      console.error('Populate error:', populateError);
      // Fallback to basic query without populate
      if (req.user.role === 'admin') {
        classes = await Class.find({});
      } else if (req.user.role === 'teacher') {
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
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Not authorized' });
  const { name, level, subjects } = req.body;
  try {
    const newClass = new Class({ name, level, subjects, teacher: req.user.id });
    await newClass.save();
    await newClass.populate('subjects', 'name type papers');
    res.status(201).json(newClass);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  const { name, level, subjects, teachers } = req.body;
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check authorization: admin can update any class, teacher can only update their own
    if (req.user.role === 'teacher' && !cls.teachers.some(t => t.toString() === req.user.id)) {
      return res.status(403).json({ error: 'Not authorized to update this class' });
    }

    cls.name = name;
    cls.level = level;
    cls.subjects = subjects;
    if (req.user.role === 'admin' && teachers) {
      cls.teachers = teachers;
    }
    await cls.save();
    await cls.populate('subjects', 'name type papers');
    await cls.populate('teachers', 'name');
    res.json(cls);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Not authorized' });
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

module.exports = router;