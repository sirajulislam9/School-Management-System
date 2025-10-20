const express = require('express');
const { auth } = require('../middleware/auth');
const Question = require('../models/Question');
const Class = require('../models/Class');

const router = express.Router();

// Map class levels from student format to subject format
const mapClassLevel = (classLevel) => {
  // No mapping needed for new class level system
  return classLevel;
};

// POST /questions - Ask a question (students only)
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'student' && req.user.role !== 'Student') return res.status(403).json({ error: 'Only students can ask questions' });

  const { subject, question } = req.body;

  try {
    // Find teacher for this subject and student's class
    const mappedClassLevel = mapClassLevel(req.user.class);
    const studentClass = await Class.findOne({
      level: mappedClassLevel,
      'teacherAssignments.subject': subject
    }).populate('teacherAssignments.teacher');

    if (!studentClass) {
      return res.status(404).json({ error: 'No teacher found for this subject in your class' });
    }

    const teacherAssignment = studentClass.teacherAssignments.find(ta =>
      ta.subject.toString() === subject
    );

    if (!teacherAssignment) {
      return res.status(404).json({ error: 'No teacher assigned to this subject' });
    }

    const newQuestion = new Question({
      student: req.user.id,
      teacher: teacherAssignment.teacher._id,
      subject: subject,
      question: question,
      status: 'pending'
    });

    await newQuestion.save();
    await newQuestion.populate(['student', 'teacher', 'subject']);

    res.status(201).json(newQuestion);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /questions - Get questions (different for students and teachers)
router.get('/', auth, async (req, res) => {
  try {
    let questions;

    if (req.user.role === 'student' || req.user.role === 'Student') {
      // Students see their own questions
      questions = await Question.find({ student: req.user.id })
        .populate('teacher', 'name')
        .populate('subject', 'name')
        .sort({ createdAt: -1 });
    } else if (req.user.role === 'Teacher') {
      // Teachers see questions asked to them
      questions = await Question.find({ teacher: req.user.id })
        .populate('student', 'name')
        .populate('subject', 'name')
        .populate('teacher', 'name')
        .sort({ createdAt: -1 });

      // Add class information to each question by finding the Student record
      questions = await Promise.all(questions.map(async (question) => {
        const questionObj = question.toObject();
        try {
          const Student = require('../models/Student');
          const studentRecord = await Student.findOne({ user: question.student._id });
          if (studentRecord) {
            questionObj.class = { level: studentRecord.class };
          } else {
            questionObj.class = { level: 'Unknown' };
          }
        } catch (error) {
          console.error('Error fetching student class:', error);
          questionObj.class = { level: 'Unknown' };
        }
        return questionObj;
      }));
    } else {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /questions/:id/answer - Answer a question (teachers only)
router.put('/:id/answer', auth, async (req, res) => {
  if (req.user.role !== 'Teacher') return res.status(403).json({ error: 'Only teachers can answer questions' });

  const { answer } = req.body;

  try {
    const question = await Question.findById(req.params.id);

    if (!question) return res.status(404).json({ error: 'Question not found' });
    if (question.teacher.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Not authorized to answer this question' });
    }

    question.answer = answer;
    question.answeredAt = new Date();
    question.status = 'answered';
    question.isReadByStudent = false;

    await question.save();
    await question.populate(['student', 'teacher', 'subject']);

    res.json(question);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /questions/:id/read - Mark question as read by student
router.put('/:id/read', auth, async (req, res) => {
  if (req.user.role !== 'student' && req.user.role !== 'Student') return res.status(403).json({ error: 'Only students can mark questions as read' });

  try {
    const question = await Question.findById(req.params.id);

    if (!question) return res.status(404).json({ error: 'Question not found' });
    if (question.student.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    question.isReadByStudent = true;
    await question.save();

    res.json({ message: 'Question marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
