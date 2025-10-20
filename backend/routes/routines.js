const express = require('express');
const { auth } = require('../middleware/auth');
const Routine = require('../models/Routine');

const router = express.Router();

// GET /routines - Get all routines
router.get('/', auth, async (req, res) => {
  try {
    const routines = await Routine.find()
      .populate('subject', 'name')
      .populate('teacher', 'name email');
    res.json(routines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /routines/by-class/:classLevel - Get routines for a specific class
router.get('/by-class/:classLevel', auth, async (req, res) => {
  try {
    const routines = await Routine.find({ classLevel: req.params.classLevel })
      .populate('subject', 'name')
      .populate('teacher', 'name email');
    res.json(routines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /routines/by-class/:classLevel/day/:day - Get routines for a specific class and day
router.get('/by-class/:classLevel/day/:day', auth, async (req, res) => {
  try {
    const routines = await Routine.find({
      classLevel: req.params.classLevel,
      dayOfWeek: req.params.day,
      isActive: true
    })
      .populate('subject', 'name')
      .populate('teacher', 'name email')
      .sort({ period: 1 });
    res.json(routines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /routines/by-teacher/:teacherId - Get routines for a specific teacher
router.get('/by-teacher/:teacherId', auth, async (req, res) => {
  try {
    const routines = await Routine.find({
      teacher: req.params.teacherId,
      isActive: true
    })
      .populate('subject', 'name')
      .populate('teacher', 'name email')
      .sort({ dayOfWeek: 1, period: 1 });
    res.json(routines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /routines/by-date/:date - Get routines for a specific date (handles weekly repetition)
router.get('/by-date/:date', auth, async (req, res) => {
  try {
    const date = new Date(req.params.date);
    const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' });

    // Get routines for this day of the week
    const routines = await Routine.find({
      dayOfWeek: dayOfWeek,
      isActive: true
    })
      .populate('subject', 'name')
      .populate('teacher', 'name email')
      .sort({ period: 1 });

    res.json(routines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /routines/by-teacher/:teacherId/date/:date - Get teacher's routines for a specific date
router.get('/by-teacher/:teacherId/date/:date', auth, async (req, res) => {
  try {
    const date = new Date(req.params.date);
    const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' });

    const routines = await Routine.find({
      teacher: req.params.teacherId,
      dayOfWeek: dayOfWeek,
      isActive: true
    })
      .populate('subject', 'name')
      .populate('teacher', 'name email')
      .sort({ period: 1 });

    res.json(routines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /routines/by-student/:studentId/date/:date - Get student's routines for a specific date
router.get('/by-student/:studentId/date/:date', auth, async (req, res) => {
  try {
    // First get the student's class
    const Student = require('../models/Student');
    const student = await Student.findById(req.params.studentId);
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const date = new Date(req.params.date);
    const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' });

    const routines = await Routine.find({
      classLevel: student.class,
      dayOfWeek: dayOfWeek,
      isActive: true
    })
      .populate('subject', 'name')
      .populate('teacher', 'name email')
      .sort({ period: 1 });

    res.json(routines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /routines/available-teachers - Get teachers available for a specific class and subject
router.get('/available-teachers', auth, async (req, res) => {
  const { classLevel, section, subject } = req.query;
  try {
    const Class = require('../models/Class');

    // First try to find class with exact level and section
    let cls = await Class.findOne({ level: classLevel, section })
      .populate('teacherAssignments.teacher', 'name')
      .populate('teacherAssignments.subject', 'name');

    // If not found, try to find any class with the level (ignoring section)
    if (!cls) {
      cls = await Class.findOne({ level: classLevel })
        .populate('teacherAssignments.teacher', 'name')
        .populate('teacherAssignments.subject', 'name');
    }

    if (!cls) {
      return res.json([]); // Return empty array instead of error
    }

    const availableTeachers = cls.teacherAssignments
      .filter(ta => ta.subject._id.toString() === subject)
      .map(ta => ta.teacher);

    res.json(availableTeachers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /routines/standard-schedule - Get standard schedule template
router.get('/standard-schedule', auth, async (req, res) => {
  try {
    const schedule = Routine.generateStandardSchedule();
    res.json(schedule);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /routines/check-conflicts - Check for scheduling conflicts
router.post('/check-conflicts', auth, async (req, res) => {
  // Allow teachers and admins to check conflicts
  if (!req.user || (req.user.role !== 'Admin' && req.user.role !== 'Super Admin' && req.user.role !== 'Teacher')) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { class: classValue, section, dayOfWeek, period, startTime, endTime, subject, teacher, room, excludeId } = req.body;

  console.log('[DEBUG] Checking conflicts for:', { classValue, section, dayOfWeek, period, startTime, endTime, subject, teacher, room, excludeId });

  try {
    const conflictData = {
      classLevel: classValue,
      section,
      dayOfWeek,
      period,
      startTime,
      endTime,
      subject,
      teacher,
      room,
      _id: excludeId
    };

    const conflicts = await Routine.checkConflicts(conflictData);

    console.log('[DEBUG] Found conflicts:', conflicts.length, conflicts.map(c => ({
      id: c._id,
      teacher: c.teacher,
      room: c.room,
      classLevel: c.classLevel,
      section: c.section,
      dayOfWeek: c.dayOfWeek,
      period: c.period,
      startTime: c.startTime
    })));

    res.json({
      hasConflicts: conflicts.length > 0,
      conflicts: conflicts.map(c => ({
        type: c.teacher.toString() === teacher ? 'Teacher conflict' :
              c.room === room ? 'Room conflict' : 'Class period conflict',
        routine: c
      }))
    });
  } catch (err) {
    console.error('[ERROR] Conflict check failed:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /routines - Create a new routine
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'Admin' && req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });
  const { class: classValue, section, dayOfWeek, period, startTime, endTime, subject, teacher, room } = req.body;

  console.log('[DEBUG] Creating routine with request body:', req.body);

  try {
    // Validate required fields
    if (!classValue || !section || !dayOfWeek || !period || !startTime || !endTime || !subject || !teacher || !room) {
      console.log('[ERROR] Missing required fields:', { classValue, section, dayOfWeek, period, startTime, endTime, subject, teacher, room });
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Validate class enum
    const validClasses = ['Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'];
    if (!validClasses.includes(classValue)) {
      console.log('[ERROR] Invalid class value:', classValue);
      return res.status(400).json({ error: `Invalid class value: ${classValue}` });
    }

    // Check for conflicts using static method
    const routineData = {
      classLevel: classValue,
      section,
      dayOfWeek,
      period,
      startTime,
      endTime,
      subject,
      teacher,
      room
    };

    console.log('[DEBUG] Checking conflicts for routine data:', routineData);
    const conflicts = await Routine.checkConflicts(routineData);
    console.log('[DEBUG] Conflicts found:', conflicts.length);
    if (conflicts.length > 0) {
      console.log('[DEBUG] Conflict details:', conflicts.map(c => ({
        teacher: c.teacher,
        room: c.room,
        classLevel: c.classLevel,
        section: c.section,
        dayOfWeek: c.dayOfWeek,
        period: c.period
      })));
      return res.status(400).json({
        error: 'Schedule conflict detected',
        conflicts: conflicts.map(c => ({
          type: c.teacher.toString() === teacher ? 'Teacher conflict' :
                c.room === room ? 'Room conflict' : 'Class period conflict',
          details: `${c.dayOfWeek} at ${c.startTime} - ${c.endTime}`
        }))
      });
    }

    // Create and save the routine
    console.log('[DEBUG] Creating routine with data:', routineData);
    const newRoutine = new Routine(routineData);
    console.log('[DEBUG] New routine object before save:', newRoutine);
    await newRoutine.save();
    console.log('[DEBUG] Routine saved successfully with ID:', newRoutine._id);

    const populatedRoutine = await Routine.findById(newRoutine._id)
      .populate('subject', 'name')
      .populate('teacher', 'name email');

    console.log('[DEBUG] Populated routine:', populatedRoutine);
    res.status(201).json(populatedRoutine);
  } catch (err) {
    console.error('[ERROR] Routine creation error:', err);
    console.error('[ERROR] Error details:', err.errors);
    console.error('[ERROR] Error stack:', err.stack);
    res.status(400).json({
      error: err.message,
      details: err.errors
    });
  }
});

// PUT /routines/:id - Update a routine
router.put('/:id', auth, async (req, res) => {
  if (req.user.role !== 'Admin' && req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });
  const { class: classValue, section, dayOfWeek, period, startTime, endTime, subject, teacher, room, isActive } = req.body;

  try {
    const routine = await Routine.findById(req.params.id);
    if (!routine) return res.status(404).json({ error: 'Routine not found' });
    if (req.user.role === 'Teacher' && routine.teacher.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Not authorized' });

    // Check for conflicts if any scheduling details changed
    if (classValue || section || dayOfWeek || period || startTime || endTime || teacher || room) {
      const conflictData = {
        classLevel: classValue || routine.classLevel,
        section: section || routine.section,
        dayOfWeek: dayOfWeek || routine.dayOfWeek,
        period: period || routine.period,
        startTime: startTime || routine.startTime,
        endTime: endTime || routine.endTime,
        subject: subject || routine.subject,
        teacher: teacher || routine.teacher,
        room: room || routine.room,
        _id: routine._id
      };

      const conflicts = await Routine.checkConflicts(conflictData);
      if (conflicts.length > 0) {
        return res.status(400).json({
          error: 'Schedule conflict detected',
          conflicts: conflicts.map(c => ({
            type: c.teacher.toString() === (teacher || routine.teacher.toString()) ? 'Teacher conflict' :
                  c.room === (room || routine.room) ? 'Room conflict' : 'Class period conflict',
            details: `${c.dayOfWeek} at ${c.startTime} - ${c.endTime}`
          }))
        });
      }
    }

    // Update fields
    if (classValue) routine.classLevel = classValue;
    if (section) routine.section = section;
    if (dayOfWeek) routine.dayOfWeek = dayOfWeek;
    if (period) routine.period = period;
    if (startTime) routine.startTime = startTime;
    if (endTime) routine.endTime = endTime;
    if (subject) routine.subject = subject;
    if (teacher) routine.teacher = teacher;
    if (room) routine.room = room;
    if (isActive !== undefined) routine.isActive = isActive;

    await routine.save();

    const populatedRoutine = await Routine.findById(routine._id)
      .populate('subject', 'name')
      .populate('teacher', 'name email');

    res.json(populatedRoutine);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /routines/:id - Delete a routine
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'Admin' && req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });
  try {
    const routine = await Routine.findById(req.params.id);
    if (!routine) return res.status(404).json({ error: 'Routine not found' });
    if (req.user.role === 'Teacher' && routine.teacher.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Not authorized' });

    await Routine.findByIdAndDelete(req.params.id);
    res.json({ message: 'Routine deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
