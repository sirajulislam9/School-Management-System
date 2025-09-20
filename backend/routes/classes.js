const express = require('express');
const auth = require('../middleware/auth');
const Class = require('../models/Class');
const Subject = require('../models/Subject');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    let classes;
    if (req.user.role === 'admin') {
      classes = await Class.find({})
        .populate('teacher', 'name')
        .populate('students', 'name')
        .populate('subjects', 'name type papers');
    } else if (req.user.role === 'teacher') {
      classes = await Class.find({ teacher: req.user.id })
        .populate('students', 'name')
        .populate('subjects', 'name type papers');
    } else {
      classes = await Class.find({ students: req.user.id })
        .populate('teacher', 'name')
        .populate('subjects', 'name type papers');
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
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Not authorized' });
  const { name, level, subjects } = req.body;
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls || cls.teacher.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Class not found or not authorized' });
    }
    cls.name = name;
    cls.level = level;
    cls.subjects = subjects;
    await cls.save();
    await cls.populate('subjects', 'name type papers');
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