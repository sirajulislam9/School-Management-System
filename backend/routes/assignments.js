const express = require('express');
const auth = require('../middleware/auth');
const Assignment = require('../models/Assignment');

const router = express.Router();

// GET /assignments - Get all assignments, filter by status if provided
router.get('/', auth, async (req, res) => {
  try {
    const query = {};
    if (req.query.status) {
      query.status = req.query.status;
    }
    try {
      const assignments = await Assignment.find(query)
        .populate('class', 'name')
        .populate('subject', 'name')
        .populate('teacher', 'name email');
      res.json(assignments);
    } catch (populateError) {
      console.error('Assignments populate error:', populateError);
      // Fallback to basic query without populate
      const assignments = await Assignment.find(query);
      res.json(assignments);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /assignments - Create a new assignment
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Not authorized' });
  const { title, description, subject, class: classId, dueDate, scheduledReleaseDate } = req.body;
  try {
    const status = scheduledReleaseDate && new Date(scheduledReleaseDate) > new Date() ? 'draft' : 'published';
    const newAssignment = new Assignment({
      title,
      description,
      subject,
      class: classId,
      teacher: req.user.id,
      dueDate,
      scheduledReleaseDate,
      status
    });
    await newAssignment.save();

    // Populate assignment data for notification
    await newAssignment.populate([
      { path: 'class', select: 'name' },
      { path: 'subject', select: 'name' },
      { path: 'teacher', select: 'name' }
    ]);

    // Create automatic notification for students if assignment is published
    if (status === 'published') {
      const Notice = require('../models/Notice');
      const assignmentNotice = new Notice({
        title: `New Assignment: ${title}`,
        content: `A new assignment "${title}" has been posted for ${newAssignment.subject.name}. Due date: ${new Date(dueDate).toLocaleDateString()}. Please check your assignments section for details.`,
        type: 'assignment',
        targetRoles: ['student'],
        published: true,
        pinned: false
      });
      await assignmentNotice.save();
    }

    res.status(201).json(newAssignment);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /assignments/:id - Update an assignment
router.put('/:id', auth, async (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Not authorized' });
  const { title, description, subject, class: classId, dueDate, scheduledReleaseDate, status } = req.body;
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });
    if (assignment.teacher.toString() !== req.user.id.toString()) return res.status(403).json({ error: 'Not authorized' });

    assignment.title = title || assignment.title;
    assignment.description = description || assignment.description;
    assignment.subject = subject || assignment.subject;
    assignment.class = classId || assignment.class;
    assignment.dueDate = dueDate || assignment.dueDate;
    assignment.scheduledReleaseDate = scheduledReleaseDate || assignment.scheduledReleaseDate;
    assignment.status = status || assignment.status;

    await assignment.save();
    res.json(assignment);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /assignments/:id - Delete an assignment
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Not authorized' });
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });
    if (assignment.teacher.toString() !== req.user.id.toString()) return res.status(403).json({ error: 'Not authorized' });

    await assignment.remove();
    res.json({ message: 'Assignment deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;