const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Student = require('../models/Student');

const router = express.Router();

// Get enrolled courses for a specific student
router.get('/student/:studentId', auth, async (req, res) => {
  try {
    const { studentId } = req.params;

    // Find the student by studentId to get the user ID
    const student = await Student.findOne({ studentId }).populate('user', 'name email');
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Check if user is authorized (student can only see their own enrollments, admin/teacher can see any)
    if (req.user.role === 'Student' && req.user.studentId !== studentId) {
      return res.status(403).json({ error: 'Not authorized to view other students\' enrollments' });
    }

    const enrollments = await Enrollment.find({ student: student.user._id })
      .populate({
        path: 'course',
        populate: [
          { path: 'subject', select: 'name type' },
          { path: 'teacher', select: 'name' },
          { path: 'class', select: 'name level section' }
        ]
      })
      .sort({ purchaseDate: -1 });

    // Return the courses from enrollments
    const enrolledCourses = enrollments.map(enrollment => ({
      ...enrollment.course.toObject(),
      enrollment: {
        _id: enrollment._id,
        purchaseDate: enrollment.purchaseDate,
        progress: enrollment.progress,
        isCompleted: enrollment.isCompleted,
        completedDate: enrollment.completedDate,
        certificate: enrollment.certificate,
        rating: enrollment.rating
      }
    }));

    res.json(enrolledCourses);
  } catch (err) {
    console.error('Error fetching enrolled courses:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get all enrollments (Admin only)
router.get('/', auth, requireRole('Admin'), async (req, res) => {
  try {
    const enrollments = await Enrollment.find()
      .populate('student', 'name email studentId')
      .populate({
        path: 'course',
        populate: [
          { path: 'subject', select: 'name' },
          { path: 'teacher', select: 'name' }
        ]
      })
      .sort({ purchaseDate: -1 });

    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get enrollment by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id)
      .populate('student', 'name email studentId')
      .populate({
        path: 'course',
        populate: [
          { path: 'subject', select: 'name type' },
          { path: 'teacher', select: 'name' },
          { path: 'class', select: 'name level section' }
        ]
      });

    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found' });
    }

    // Check permissions
    if (req.user.role === 'Student' && enrollment.student._id.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json(enrollment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;