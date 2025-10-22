const express = require('express');
const { auth } = require('../middleware/auth');
const Assignment = require('../models/Assignment');
const multer = require('multer');
const path = require('path');

// Configure multer for assignment submissions
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/assignments/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'assignment-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPG, PNG, DOC, and DOCX files are allowed.'), false);
    }
  }
});

const router = express.Router();

// GET /assignments - Get all assignments, filter by status if provided
router.get('/', auth, async (req, res) => {
  if (req.user.role !== 'Teacher' && req.user.role !== 'Student' && req.user.role !== 'Parent') return res.status(403).json({ error: 'Not authorized' });

  try {
    const query = {};
    if (req.query.status) {
      query.status = req.query.status;
    }
    // Filter by teacher for teachers
    if (req.user.role === 'Teacher') {
      query.teacher = req.user.id;
    }
    try {
      const assignments = await Assignment.find(query)
        .populate('class', 'name')
        .populate('subject', 'name')
        .populate('teacher', 'name email')
        .populate('submissions.student', 'name studentId');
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
  if (req.user.role !== 'Teacher') return res.status(403).json({ error: 'Not authorized' });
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
  if (req.user.role !== 'Teacher') return res.status(403).json({ error: 'Not authorized' });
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
  if (req.user.role !== 'Teacher') return res.status(403).json({ error: 'Not authorized' });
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

// POST /assignments/:id/submit - Submit assignment (students only)
router.post('/:id/submit', auth, upload.single('file'), async (req, res) => {
  if (req.user.role !== 'Student') return res.status(403).json({ error: 'Only students can submit assignments' });

  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });

    // Check if student already submitted
    const existingSubmission = assignment.submissions.find(sub =>
      sub.student.toString() === req.user.id.toString()
    );

    if (existingSubmission) {
      return res.status(400).json({ error: 'You have already submitted this assignment' });
    }

    // Add submission
    const submission = {
      student: req.user.id,
      submittedAt: new Date(),
      content: req.body.content || '',
      status: 'submitted'
    };

    // Handle file upload if present
    if (req.file) {
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg',
                           'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

      if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({ error: 'Invalid file type. Only PDF, JPG, PNG, DOC, and DOCX files are allowed.' });
      }

      submission.file = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path
      };
      submission.fileUrl = `/uploads/assignments/${req.file.filename}`;
    }

    assignment.submissions.push(submission);
    await assignment.save();

    res.json({ message: 'Assignment submitted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /assignments/:id/submissions/:submissionId/grade - Grade submission (teachers only)
router.put('/:id/submissions/:submissionId/grade', auth, async (req, res) => {
  if (req.user.role !== 'Teacher') return res.status(403).json({ error: 'Only teachers can grade assignments' });

  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });

    if (assignment.teacher.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Not authorized to grade this assignment' });
    }

    const submission = assignment.submissions.id(req.params.submissionId);
    if (!submission) return res.status(404).json({ error: 'Submission not found' });

    submission.grade = req.body.grade;
    submission.feedback = req.body.feedback;
    submission.status = 'graded';
    submission.gradedAt = new Date();

    await assignment.save();
    res.json({ message: 'Submission graded successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
