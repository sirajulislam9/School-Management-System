const express = require('express');
const { auth } = require('../middleware/auth');
const Grade = require('../models/Grade');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Result = require('../models/Result');

const router = express.Router();

// Get all grades (admin only)
router.get('/', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const { student, subject, class: classFilter, teacher, examType, academicYear, semester, isPublished } = req.query;

    let query = {};

    if (student) query.student = student;
    if (subject) query.subject = subject;
    if (classFilter) query.class = classFilter;
    if (teacher) query.teacher = teacher;
    if (examType) query.examType = examType;
    if (academicYear) query.academicYear = academicYear;
    if (semester) query.semester = semester;
    if (isPublished !== undefined) query.isPublished = isPublished === 'true';

    const grades = await Grade.find(query)
      .populate('student', 'name email')
      .populate('subject', 'name type')
      .populate('class', 'name level section')
      .populate('teacher', 'name email')
      .sort({ examDate: -1 });

    res.json(grades);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get grades for a specific student (admin, teacher, student themselves, or parent)
router.get('/student/:studentId', auth, async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.params.studentId });
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Check permissions
    const isAdmin = req.user.role === 'Super Admin';
    const isTeacher = req.user.role === 'teacher';
    const isStudent = req.user.role === 'student' && req.user.id === req.params.studentId;
    const isParent = req.user.role === 'parent';

    if (!isAdmin && !isTeacher && !isStudent && !isParent) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // For parents, check if they are associated with this student
    if (isParent) {
      const hasAccess = student.parents.some(parent => parent.parent.toString() === req.user.id);
      if (!hasAccess) {
        return res.status(403).json({ error: 'Not authorized to view this student\'s grades' });
      }
    }

    const grades = await Grade.find({ student: req.params.studentId })
      .populate('subject', 'name type')
      .populate('teacher', 'name email')
      .populate('class', 'name level section')
      .sort({ examDate: -1 });

    res.json(grades);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get grades by class (admin or teacher of that class)
router.get('/class/:classId', auth, async (req, res) => {
  try {
    const classDoc = await Class.findById(req.params.classId);
    if (!classDoc) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check permissions
    const isAdmin = req.user.role === 'Super Admin';
    const isTeacher = req.user.role === 'teacher' && classDoc.teacherAssignments.some(ta => ta.teacher.toString() === req.user.id);

    if (!isAdmin && !isTeacher) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const grades = await Grade.find({ class: req.params.classId })
      .populate('student', 'name email')
      .populate('subject', 'name type')
      .populate('teacher', 'name email')
      .sort({ examDate: -1 });

    res.json(grades);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get grades by subject (admin or teacher of that subject)
router.get('/subject/:subjectId', auth, async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.subjectId);
    if (!subject) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    // Check permissions
    const isAdmin = req.user.role === 'Super Admin';
    const isTeacher = req.user.role === 'teacher';

    if (!isAdmin && !isTeacher) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const grades = await Grade.find({ subject: req.params.subjectId })
      .populate('student', 'name email')
      .populate('subject', 'name type')
      .populate('class', 'name level section')
      .populate('teacher', 'name email')
      .sort({ examDate: -1 });

    res.json(grades);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create grade (admin or teacher)
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin' && req.user.role !== 'teacher') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const {
    student,
    subject,
    class: classId,
    teacher,
    examType,
    examName,
    marksObtained,
    totalMarks,
    grade,
    remarks,
    examDate,
    academicYear,
    semester,
    weightage
  } = req.body;

  try {
    // Validate required fields
    if (!student || !subject || !classId || !teacher || !examType || !examName ||
        marksObtained === undefined || !totalMarks || !grade || !examDate ||
        !academicYear || !semester) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    // Validate marks
    if (marksObtained > totalMarks) {
      return res.status(400).json({ error: 'Marks obtained cannot exceed total marks' });
    }

    // Check if teacher is assigned to this subject/class
    if (req.user.role === 'teacher') {
      const classDoc = await Class.findById(classId);
      if (!classDoc) {
        return res.status(404).json({ error: 'Class not found' });
      }

      const isAssigned = classDoc.teacherAssignments.some(ta =>
        ta.subject.toString() === subject && ta.teacher.toString() === req.user.id
      );

      if (!isAssigned) {
        return res.status(403).json({ error: 'Not authorized to add grades for this subject' });
      }
    }

    const newGrade = new Grade({
      student,
      subject,
      class: classId,
      teacher: teacher || req.user.id,
      examType,
      examName,
      marksObtained: Number(marksObtained),
      totalMarks: Number(totalMarks),
      grade,
      remarks,
      examDate: new Date(examDate),
      academicYear,
      semester,
      weightage: weightage || 100
    });

    await newGrade.save();

    const populatedGrade = await Grade.findById(newGrade._id)
      .populate('student', 'name email')
      .populate('subject', 'name type')
      .populate('class', 'name level section')
      .populate('teacher', 'name email');

    res.status(201).json(populatedGrade);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update grade (admin or teacher who created it)
router.put('/:id', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin' && req.user.role !== 'teacher') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const {
    marksObtained,
    totalMarks,
    grade,
    remarks,
    examDate,
    weightage,
    isPublished
  } = req.body;

  try {
    const gradeDoc = await Grade.findById(req.params.id);
    if (!gradeDoc) {
      return res.status(404).json({ error: 'Grade not found' });
    }

    // Check permissions
    if (req.user.role === 'teacher' && gradeDoc.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this grade' });
    }

    // Update fields
    if (marksObtained !== undefined) gradeDoc.marksObtained = Number(marksObtained);
    if (totalMarks !== undefined) gradeDoc.totalMarks = Number(totalMarks);
    if (grade) gradeDoc.grade = grade;
    if (remarks !== undefined) gradeDoc.remarks = remarks;
    if (examDate) gradeDoc.examDate = new Date(examDate);
    if (weightage !== undefined) gradeDoc.weightage = Number(weightage);
    if (isPublished !== undefined && req.user.role === 'Super Admin') {
      gradeDoc.isPublished = isPublished;
      if (isPublished) {
        gradeDoc.publishedAt = new Date();
      }
    }

    // Recalculate percentage
    if (gradeDoc.marksObtained && gradeDoc.totalMarks) {
      gradeDoc.percentage = (gradeDoc.marksObtained / gradeDoc.totalMarks) * 100;
    }

    await gradeDoc.save();

    const populatedGrade = await Grade.findById(gradeDoc._id)
      .populate('student', 'name email')
      .populate('subject', 'name type')
      .populate('class', 'name level section')
      .populate('teacher', 'name email');

    res.json(populatedGrade);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete grade (admin only)
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const grade = await Grade.findById(req.params.id);
    if (!grade) {
      return res.status(404).json({ error: 'Grade not found' });
    }

    await Grade.findByIdAndDelete(req.params.id);
    res.json({ message: 'Grade deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Bulk create grades (admin or teacher)
router.post('/bulk', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin' && req.user.role !== 'teacher') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { grades } = req.body;

  if (!Array.isArray(grades) || grades.length === 0) {
    return res.status(400).json({ error: 'Grades array is required' });
  }

  try {
    const createdGrades = [];
    const errors = [];

    for (const gradeData of grades) {
      try {
        const {
          student,
          subject,
          class: classId,
          teacher,
          examType,
          examName,
          marksObtained,
          totalMarks,
          grade,
          remarks,
          examDate,
          academicYear,
          semester,
          weightage
        } = gradeData;

        // Validate required fields
        if (!student || !subject || !classId || !examType || !examName ||
            marksObtained === undefined || !totalMarks || !grade || !examDate ||
            !academicYear || !semester) {
          errors.push({ gradeData, error: 'Missing required fields' });
          continue;
        }

        // Check permissions for teachers
        if (req.user.role === 'teacher') {
          const classDoc = await Class.findById(classId);
          if (!classDoc) {
            errors.push({ gradeData, error: 'Class not found' });
            continue;
          }

          const isAssigned = classDoc.teacherAssignments.some(ta =>
            ta.subject.toString() === subject && ta.teacher.toString() === req.user.id
          );

          if (!isAssigned) {
            errors.push({ gradeData, error: 'Not authorized for this subject' });
            continue;
          }
        }

        const newGrade = new Grade({
          student,
          subject,
          class: classId,
          teacher: teacher || req.user.id,
          examType,
          examName,
          marksObtained: Number(marksObtained),
          totalMarks: Number(totalMarks),
          grade,
          remarks,
          examDate: new Date(examDate),
          academicYear,
          semester,
          weightage: weightage || 100
        });

        await newGrade.save();
        createdGrades.push(newGrade);
      } catch (err) {
        errors.push({ gradeData, error: err.message });
      }
    }

    res.status(201).json({
      message: `Successfully created ${createdGrades.length} grades`,
      created: createdGrades.length,
      errors: errors.length,
      errorDetails: errors
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Publish grades for a class/semester (admin only)
router.post('/publish', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { classId, academicYear, semester } = req.body;

  if (!classId || !academicYear || !semester) {
    return res.status(400).json({ error: 'Class ID, academic year, and semester are required' });
  }

  try {
    const result = await Grade.updateMany(
      { class: classId, academicYear, semester, isPublished: false },
      {
        isPublished: true,
        publishedAt: new Date()
      }
    );

    res.json({
      message: `Published ${result.modifiedCount} grades`,
      modifiedCount: result.modifiedCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
