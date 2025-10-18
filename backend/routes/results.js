const express = require('express');
const { auth } = require('../middleware/auth');
const Result = require('../models/Result');
const Grade = require('../models/Grade');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Subject = require('../models/Subject');

const router = express.Router();

// Get all results (admin only)
router.get('/', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const { student, class: classFilter, academicYear, semester, isPublished } = req.query;

    let query = {};

    if (student) query.student = student;
    if (classFilter) query.class = classFilter;
    if (academicYear) query.academicYear = academicYear;
    if (semester) query.semester = semester;
    if (isPublished !== undefined) query.isPublished = isPublished === 'true';

    const results = await Result.find(query)
      .populate('student', 'name email')
      .populate('class', 'name level section')
      .populate('subjectResults.subject', 'name type')
      .populate('subjectResults.teacher', 'name email')
      .populate('publishedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get results for a specific student (admin, teacher, student themselves, or parent)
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
        return res.status(403).json({ error: 'Not authorized to view this student\'s results' });
      }
    }

    const results = await Result.find({ student: req.params.studentId })
      .populate('class', 'name level section')
      .populate('subjectResults.subject', 'name type')
      .populate('subjectResults.teacher', 'name email')
      .populate('publishedBy', 'name email')
      .sort({ academicYear: -1, semester: -1 });

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get results by class (admin or teacher of that class)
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

    const results = await Result.find({ class: req.params.classId })
      .populate('student', 'name email')
      .populate('subjectResults.subject', 'name type')
      .populate('subjectResults.teacher', 'name email')
      .populate('publishedBy', 'name email')
      .sort({ academicYear: -1, semester: -1 });

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate results for a class/semester (admin only)
router.post('/generate', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { classId, academicYear, semester } = req.body;

  if (!classId || !academicYear || !semester) {
    return res.status(400).json({ error: 'Class ID, academic year, and semester are required' });
  }

  try {
    const classDoc = await Class.findById(classId).populate('students');
    if (!classDoc) {
      return res.status(404).json({ error: 'Class not found' });
    }

    const students = classDoc.students;
    const generatedResults = [];
    const errors = [];

    for (const student of students) {
      try {
        // Check if result already exists
        const existingResult = await Result.findOne({
          student: student._id,
          class: classId,
          academicYear,
          semester
        });

        if (existingResult) {
          errors.push({ student: student.name, error: 'Result already exists' });
          continue;
        }

        // Get all grades for this student in this semester
        const grades = await Grade.find({
          student: student._id,
          class: classId,
          academicYear,
          semester
        }).populate('subject').populate('teacher');

        if (grades.length === 0) {
          errors.push({ student: student.name, error: 'No grades found for this semester' });
          continue;
        }

        // Group grades by subject
        const subjectGrades = {};
        grades.forEach(grade => {
          const subjectId = grade.subject._id.toString();
          if (!subjectGrades[subjectId]) {
            subjectGrades[subjectId] = {
              subject: grade.subject,
              teacher: grade.teacher,
              grades: []
            };
          }
          subjectGrades[subjectId].grades.push({
            examType: grade.examType,
            marksObtained: grade.marksObtained,
            totalMarks: grade.totalMarks,
            percentage: grade.percentage,
            grade: grade.grade,
            weightage: grade.weightage,
            examDate: grade.examDate
          });
        });

        // Create subject results
        const subjectResults = Object.values(subjectGrades).map(subjectData => {
          const result = {
            subject: subjectData.subject._id,
            teacher: subjectData.teacher._id,
            grades: subjectData.grades
          };

          // Calculate final grade and percentage
          let weightedSum = 0;
          let totalWeight = 0;

          subjectData.grades.forEach(grade => {
            const weight = grade.weightage || 100;
            weightedSum += (grade.percentage * weight);
            totalWeight += weight;
          });

          result.finalPercentage = totalWeight > 0 ? weightedSum / totalWeight : 0;

          // Determine final grade based on percentage
          if (result.finalPercentage >= 90) result.finalGrade = 'A+';
          else if (result.finalPercentage >= 85) result.finalGrade = 'A';
          else if (result.finalPercentage >= 80) result.finalGrade = 'A-';
          else if (result.finalPercentage >= 75) result.finalGrade = 'B+';
          else if (result.finalPercentage >= 70) result.finalGrade = 'B';
          else if (result.finalPercentage >= 65) result.finalGrade = 'B-';
          else if (result.finalPercentage >= 60) result.finalGrade = 'C+';
          else if (result.finalPercentage >= 55) result.finalGrade = 'C';
          else if (result.finalPercentage >= 50) result.finalGrade = 'C-';
          else if (result.finalPercentage >= 45) result.finalGrade = 'D+';
          else if (result.finalPercentage >= 40) result.finalGrade = 'D';
          else result.finalGrade = 'F';

          // Calculate GPA
          const gradePoints = {
            'A+': 4.0, 'A': 4.0, 'A-': 3.7,
            'B+': 3.3, 'B': 3.0, 'B-': 2.7,
            'C+': 2.3, 'C': 2.0, 'C-': 1.7,
            'D+': 1.3, 'D': 1.0, 'F': 0.0
          };
          result.gpa = gradePoints[result.finalGrade] || 0.0;

          return result;
        });

        // Calculate overall results
        const totalSubjects = subjectResults.length;
        const passedSubjects = subjectResults.filter(sr => sr.finalGrade !== 'F').length;
        const failedSubjects = totalSubjects - passedSubjects;

        let totalGPA = 0;
        let totalPercentage = 0;

        subjectResults.forEach(sr => {
          totalGPA += sr.gpa;
          totalPercentage += sr.finalPercentage;
        });

        const overallGPA = totalGPA / totalSubjects;
        const overallPercentage = totalPercentage / totalSubjects;

        // Determine overall grade
        let overallGrade;
        if (overallGPA >= 3.7) overallGrade = 'A+';
        else if (overallGPA >= 3.3) overallGrade = 'A';
        else if (overallGPA >= 3.0) overallGrade = 'A-';
        else if (overallGPA >= 2.7) overallGrade = 'B+';
        else if (overallGPA >= 2.3) overallGrade = 'B';
        else if (overallGPA >= 2.0) overallGrade = 'B-';
        else if (overallGPA >= 1.7) overallGrade = 'C+';
        else if (overallGPA >= 1.3) overallGrade = 'C';
        else if (overallGPA >= 1.0) overallGrade = 'C-';
        else if (overallGPA >= 0.7) overallGrade = 'D+';
        else if (overallGPA >= 0.3) overallGrade = 'D';
        else overallGrade = 'F';

        const status = failedSubjects === 0 ? 'pass' : 'fail';

        // Create result document
        const result = new Result({
          student: student._id,
          class: classId,
          academicYear,
          semester,
          subjectResults,
          overallGPA,
          overallPercentage,
          overallGrade,
          totalSubjects,
          passedSubjects,
          failedSubjects,
          status
        });

        await result.save();
        generatedResults.push(result);
      } catch (err) {
        errors.push({ student: student.name, error: err.message });
      }
    }

    res.status(201).json({
      message: `Generated results for ${generatedResults.length} students`,
      generated: generatedResults.length,
      errors: errors.length,
      errorDetails: errors
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Publish results for a class/semester (admin only)
router.post('/publish', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { classId, academicYear, semester } = req.body;

  if (!classId || !academicYear || !semester) {
    return res.status(400).json({ error: 'Class ID, academic year, and semester are required' });
  }

  try {
    const result = await Result.updateMany(
      { class: classId, academicYear, semester, isPublished: false },
      {
        isPublished: true,
        publishedAt: new Date(),
        publishedBy: req.user.id
      }
    );

    res.json({
      message: `Published ${result.modifiedCount} results`,
      modifiedCount: result.modifiedCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update result (admin only)
router.put('/:id', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const {
    comments,
    attendancePercentage,
    conductGrade,
    isPublished
  } = req.body;

  try {
    const result = await Result.findById(req.params.id);
    if (!result) {
      return res.status(404).json({ error: 'Result not found' });
    }

    // Update fields
    if (comments !== undefined) result.comments = comments;
    if (attendancePercentage !== undefined) result.attendancePercentage = attendancePercentage;
    if (conductGrade) result.conductGrade = conductGrade;
    if (isPublished !== undefined) {
      result.isPublished = isPublished;
      if (isPublished && !result.publishedAt) {
        result.publishedAt = new Date();
        result.publishedBy = req.user.id;
      }
    }

    await result.save();

    const populatedResult = await Result.findById(result._id)
      .populate('student', 'name email')
      .populate('class', 'name level section')
      .populate('subjectResults.subject', 'name type')
      .populate('subjectResults.teacher', 'name email')
      .populate('publishedBy', 'name email');

    res.json(populatedResult);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete result (admin only)
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const result = await Result.findById(req.params.id);
    if (!result) {
      return res.status(404).json({ error: 'Result not found' });
    }

    await Result.findByIdAndDelete(req.params.id);
    res.json({ message: 'Result deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get class ranking (admin or teacher)
router.get('/ranking/:classId/:academicYear/:semester', auth, async (req, res) => {
  try {
    const { classId, academicYear, semester } = req.params;

    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check permissions
    const isAdmin = req.user.role === 'Super Admin';
    const isTeacher = req.user.role === 'teacher' && classDoc.teacherAssignments.some(ta => ta.teacher.toString() === req.user.id);

    if (!isAdmin && !isTeacher) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const results = await Result.find({
      class: classId,
      academicYear,
      semester,
      isPublished: true
    })
    .populate('student', 'name email')
    .sort({ overallGPA: -1, overallPercentage: -1 });

    // Assign ranks
    results.forEach((result, index) => {
      result.rank = index + 1;
    });

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
