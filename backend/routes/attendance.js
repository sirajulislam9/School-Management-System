const express = require('express');
const Attendance = require('../models/Attendance');
const AttendanceReport = require('../models/AttendanceReport');
const Holiday = require('../models/Holiday');
const User = require('../models/User');
const Student = require('../models/Student');
const Parent = require('../models/Parent');
const Class = require('../models/Class');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Helper function to check if date is weekend or holiday
const isExcludedDay = async (date) => {
  const dayOfWeek = date.getDay(); // 0 = Sunday, 5 = Friday, 6 = Saturday
  if (dayOfWeek === 5 || dayOfWeek === 6) return true; // Friday and Saturday

  const holiday = await Holiday.findOne({
    date: {
      $gte: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
      $lt: new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
    }
  });
  return !!holiday;
};

// Mark attendance - Teachers only
router.post('/mark', auth, async (req, res) => {
  if (req.user.role !== 'Teacher') {
    return res.status(403).json({ error: 'Only teachers can mark attendance' });
  }

  const { class: classId, subject: subjectId, date, records } = req.body;

  try {
    // Check if attendance already exists for this date, class, and subject
    const existingAttendance = await Attendance.findOne({
      class: classId,
      subject_id: subjectId,
      date: new Date(date)
    });

    if (existingAttendance) {
      return res.status(400).json({ error: 'Attendance already marked for this date, class, and subject' });
    }

    const attendance = new Attendance({
      class: classId,
      subject_id: subjectId,
      date: new Date(date),
      records,
      markedBy: req.user.id
    });

    await attendance.save();
    res.status(201).json(attendance);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update attendance - Teachers only (within 24 hours)
router.put('/:id', auth, async (req, res) => {
  if (req.user.role !== 'Teacher') {
    return res.status(403).json({ error: 'Only teachers can update attendance' });
  }

  try {
    const attendance = await Attendance.findById(req.params.id);
    if (!attendance) {
      return res.status(404).json({ error: 'Attendance record not found' });
    }

    // Check if still editable
    if (new Date() > attendance.editableUntil) {
      return res.status(403).json({ error: 'Attendance record is no longer editable' });
    }

    const { records } = req.body;
    attendance.records = records;
    await attendance.save();

    res.json(attendance);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get attendance for a student - Students and Parents
router.get('/:studentId', auth, async (req, res) => {
  try {
    let studentId = req.params.studentId;

    // If parent, verify they have access to this child
    if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ user: req.user.id });
      if (!parent || !parent.children.includes(studentId)) {
        return res.status(403).json({ error: 'Access denied' });
      }
    } else if (req.user.role === 'student') {
      // Students can only view their own attendance
      const student = await Student.findOne({ user: req.user.id });
      if (!student || student._id.toString() !== studentId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    const { month, year } = req.query;
    let query = { 'records.student': studentId };

    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 1);
      query.date = { $gte: startDate, $lt: endDate };
    }

    const attendance = await Attendance.find(query)
      .populate('subject', 'name')
      .populate('class', 'name')
      .sort({ date: -1 });

    // Format response with visual indicators
    const formattedAttendance = attendance.map(record => ({
      ...record.toObject(),
      records: record.records.filter(r => r.student.toString() === studentId).map(r => ({
        ...r.toObject(),
        indicator: r.status === 'present' ? '✅' : '❌',
        backgroundColor: r.status === 'present' ? 'bg-green-100' : 'bg-red-100'
      }))
    }));

    res.json(formattedAttendance);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get monthly report for a student
router.get('/report/:studentId', auth, async (req, res) => {
  try {
    let studentId = req.params.studentId;

    // Access control
    if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ user: req.user.id });
      if (!parent || !parent.children.includes(studentId)) {
        return res.status(403).json({ error: 'Access denied' });
      }
    } else if (req.user.role === 'student') {
      const student = await Student.findOne({ user: req.user.id });
      if (!student || student._id.toString() !== studentId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    const { month, year } = req.query;
    const currentMonth = month ? parseInt(month) : new Date().getMonth() + 1;
    const currentYear = year ? parseInt(year) : new Date().getFullYear();

    const reports = await AttendanceReport.find({
      student: studentId,
      month: currentMonth,
      year: currentYear
    }).populate('subject', 'name');

    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate monthly reports - Admin and Teachers
router.post('/generate-reports', auth, async (req, res) => {
  if (!['admin', 'Teacher'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Only admins and teachers can generate reports' });
  }

  const { month, year } = req.body;
  const targetMonth = month ? parseInt(month) : new Date().getMonth();
  const targetYear = year ? parseInt(year) : new Date().getFullYear();

  try {
    let students;

    if (req.user.role === 'Teacher') {
      // For teachers, only generate reports for their assigned classes and subjects
      const teacherClasses = await Class.find({
        'teacherAssignments.teacher': req.user.id
      }).populate('students', 'user name rollNumber');

      // Get unique students from teacher's classes
      const studentIds = new Set();
      teacherClasses.forEach(cls => {
        cls.students?.forEach(student => studentIds.add(student._id.toString()));
      });

      students = await Student.find({
        _id: { $in: Array.from(studentIds) }
      }).populate('user', 'name');
    } else {
      // For admins, get all students
      students = await Student.find().populate('user', 'name');
    }

    for (const student of students) {
      // Get all subjects for this student's class
      const studentClass = await Class.findById(student.class).populate('teacherAssignments.subject');
      if (!studentClass) continue;

      // Filter subjects based on teacher role
      let subjectsToProcess = studentClass.teacherAssignments.map(ta => ta.subject);

      if (req.user.role === 'Teacher') {
        // For teachers, only process subjects they teach
        subjectsToProcess = studentClass.teacherAssignments
          .filter(ta => ta.teacher.toString() === req.user.id.toString())
          .map(ta => ta.subject);
      }

      for (const subject of subjectsToProcess) {
        // Count attendance for this student and subject
        const startDate = new Date(targetYear, targetMonth, 1);
        const endDate = new Date(targetYear, targetMonth + 1, 1);

        const attendanceRecords = await Attendance.find({
          class: student.class,
          subject_id: subject._id,
          date: { $gte: startDate, $lt: endDate },
          'records.student': student._id
        });

        let totalPresent = 0;
        let totalDays = 0;

        // Calculate attendance excluding holidays and weekends
        for (let d = new Date(startDate); d < endDate; d.setDate(d.getDate() + 1)) {
          const isExcluded = await isExcludedDay(new Date(d));
          if (isExcluded) continue;

          totalDays++;
          const record = attendanceRecords.find(r =>
            r.date.toDateString() === d.toDateString() &&
            r.records.some(rec => rec.student.toString() === student._id.toString() && rec.status === 'present')
          );
          if (record) totalPresent++;
        }

        const percentage = totalDays > 0 ? (totalPresent / totalDays) * 100 : 0;
        let feedback = 'Average';
        if (percentage >= 90) feedback = 'Outstanding';
        else if (percentage >= 71) feedback = 'Good';
        else if (percentage >= 51) feedback = 'Average';
        else feedback = 'Warned';

        // Save or update report
        await AttendanceReport.findOneAndUpdate(
          {
            student: student._id,
            subject: subject._id,
            class: student.class,
            month: targetMonth + 1,
            year: targetYear
          },
          {
            totalPresent,
            totalAbsent: totalDays - totalPresent,
            totalDays,
            workingDays: totalDays,
            percentage: Math.round(percentage * 100) / 100,
            feedback,
            summary: `Attendance for ${new Date(targetYear, targetMonth).toLocaleString('default', { month: 'long' })} ${targetYear}`
          },
          { upsert: true, new: true }
        );
      }
    }

    res.json({ message: 'Monthly reports generated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get attendance for teacher's classes - Teachers only
router.get('/teacher/classes', auth, async (req, res) => {
  if (req.user.role !== 'Teacher') {
    return res.status(403).json({ error: 'Only teachers can access this' });
  }

  try {
    // Get teacher's assigned classes and subjects from Class model
    const classes = await Class.find({
      'teacherAssignments.teacher': req.user.id
    }).populate('teacherAssignments.teacher', 'name')
      .populate('teacherAssignments.subject', 'name');

    if (!classes || classes.length === 0) {
      return res.json([]); // Return empty array if no classes assigned
    }

    const { date } = req.query;
    const queryDate = date ? new Date(date) : new Date();

    // Get attendance for classes where teacher is assigned
    const attendance = await Attendance.find({
      class: { $in: classes.map(c => c._id) },
      date: {
        $gte: new Date(queryDate.getFullYear(), queryDate.getMonth(), queryDate.getDate()),
        $lt: new Date(queryDate.getFullYear(), queryDate.getMonth(), queryDate.getDate() + 1)
      }
    })
    .populate('class', 'name level section')
    .populate('subject_id', 'name')
    .populate('records.student', 'name rollNumber');

    res.json(attendance);
  } catch (err) {
    console.error('Error fetching teacher attendance:', err);
    res.status(500).json({ error: err.message });
  }
});

// Export attendance reports as CSV - Admin and Teachers
router.get('/export/csv', auth, async (req, res) => {
  if (!['admin', 'Teacher'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  try {
    const { month, year, classId, subjectId } = req.query;
    const query = {};

    if (month && year) {
      query.month = parseInt(month);
      query.year = parseInt(year);
    }

    if (classId) query.class = classId;
    if (subjectId) query.subject = subjectId;

    // If teacher, limit to their subjects and classes
    if (req.user.role === 'Teacher') {
      // Get teacher's assigned classes and subjects
      const classes = await Class.find({
        'teacherAssignments.teacher': req.user.id
      }).populate('teacherAssignments.subject');

      if (classes.length === 0) {
        return res.status(404).json({ error: 'No classes assigned to this teacher' });
      }

      // Get unique subjects and classes for this teacher
      const teacherSubjectIds = new Set();
      const teacherClassIds = new Set();

      classes.forEach(cls => {
        teacherClassIds.add(cls._id.toString());
        cls.teacherAssignments.forEach(ta => {
          if (ta.teacher.toString() === req.user.id) {
            teacherSubjectIds.add(ta.subject._id.toString());
          }
        });
      });

      // Filter reports to only include teacher's subjects and classes
      query.class = { $in: Array.from(teacherClassIds) };
      query.subject = { $in: Array.from(teacherSubjectIds) };
    }

    const reports = await AttendanceReport.find(query)
      .populate('student', 'name')
      .populate('subject', 'name')
      .populate('class', 'level section')
      .sort({ student: 1, subject: 1 });

    // Generate CSV content
    let csv = 'Student Name,Subject,Class,Section,Month,Year,Days Present,Total Days,Percentage,Feedback\n';

    reports.forEach(report => {
      csv += `"${report.student?.name || 'Unknown'}","${report.subject?.name || 'Unknown'}","${report.class?.level || 'Unknown'}","${report.class?.section || 'Unknown'}",${report.month},${report.year},${report.totalPresent},${report.totalDays},${report.percentage},"${report.feedback}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="attendance-reports-${month || 'all'}-${year || 'all'}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error('Error exporting CSV:', err);
    res.status(500).json({ error: err.message });
  }
});

// Export attendance reports as PDF - Admin and Teachers
router.get('/export/pdf', auth, async (req, res) => {
  if (!['admin', 'Teacher'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  try {
    const { month, year, classId, subjectId } = req.query;
    const query = {};

    if (month && year) {
      query.month = parseInt(month);
      query.year = parseInt(year);
    }

    if (classId) query.class = classId;
    if (subjectId) query.subject = subjectId;

    // If teacher, limit to their subjects
    if (req.user.role === 'Teacher') {
      const Teacher = require('../models/Teacher');
      const teacher = await Teacher.findOne({ user: req.user.id }).populate('classes');
      if (teacher) {
        query.class = { $in: teacher.classes.map(c => c._id) };
      }
    }

    const reports = await AttendanceReport.find(query)
      .populate('student', 'name')
      .populate('subject', 'name')
      .sort({ student: 1, subject: 1 });

    // Generate HTML for PDF
    let html = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h1 { color: #333; text-align: center; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .outstanding { background-color: #d4edda; }
            .good { background-color: #cce5ff; }
            .average { background-color: #fff3cd; }
            .warned { background-color: #f8d7da; }
          </style>
        </head>
        <body>
          <h1>Attendance Reports ${month ? ` - ${new Date(year, month - 1).toLocaleString('default', { month: 'long' })}` : ''} ${year || ''}</h1>
          <table>
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Subject</th>
                <th>Month</th>
                <th>Year</th>
                <th>Days Present</th>
                <th>Total Days</th>
                <th>Percentage</th>
                <th>Feedback</th>
              </tr>
            </thead>
            <tbody>
    `;

    reports.forEach(report => {
      const feedbackClass = report.feedback.toLowerCase();
      html += `
        <tr class="${feedbackClass}">
          <td>${report.student?.name || 'Unknown'}</td>
          <td>${report.subject?.name || 'Unknown'}</td>
          <td>${report.month}</td>
          <td>${report.year}</td>
          <td>${report.totalPresent}</td>
          <td>${report.totalDays}</td>
          <td>${report.percentage}%</td>
          <td>${report.feedback}</td>
        </tr>
      `;
    });

    html += `
            </tbody>
          </table>
        </body>
      </html>
    `;

    // For now, return HTML. In production, you'd use a PDF library like puppeteer
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="attendance-reports-${month || 'all'}-${year || 'all'}.html"`);
    res.send(html);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// QR Code attendance marking
router.post('/qr-mark', auth, async (req, res) => {
  if (req.user.role !== 'student') {
    return res.status(403).json({ error: 'Only students can mark attendance via QR' });
  }

  const { qrData } = req.body;
  let parsedData;

  try {
    parsedData = JSON.parse(qrData);
  } catch (error) {
    return res.status(400).json({ error: 'Invalid QR code data' });
  }

  const { class: classId, subject: subjectId, date, teacher: teacherId } = parsedData;

  try {
    // Check if attendance already exists for this student on this date
    const existingAttendance = await Attendance.findOne({
      class: classId,
      subject_id: subjectId,
      date: new Date(date),
      'records.student': req.user.id
    });

    if (existingAttendance) {
      return res.status(400).json({ error: 'Attendance already marked for this session' });
    }

    // Find or create attendance record
    let attendance = await Attendance.findOne({
      class: classId,
      subject_id: subjectId,
      date: new Date(date)
    });

    if (!attendance) {
      attendance = new Attendance({
        class: classId,
        subject_id: subjectId,
        date: new Date(date),
        records: [],
        markedBy: teacherId
      });
    }

    // Add student record
    attendance.records.push({
      student: req.user.id,
      status: 'present'
    });

    await attendance.save();
    res.json({ message: 'Attendance marked successfully via QR code' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Biometric attendance marking
router.post('/biometric-mark', auth, async (req, res) => {
  if (req.user.role !== 'student') {
    return res.status(403).json({ error: 'Only students can mark attendance via biometric' });
  }

  const { biometricData, classId, subjectId, date } = req.body;

  try {
    // Verify biometric data (simplified - in production, integrate with biometric hardware)
    const isVerified = biometricData && biometricData.fingerprint; // Placeholder verification

    if (!isVerified) {
      return res.status(400).json({ error: 'Biometric verification failed' });
    }

    // Check if attendance already exists for this student on this date
    const existingAttendance = await Attendance.findOne({
      class: classId,
      subject_id: subjectId,
      date: new Date(date),
      'records.student': req.user.id
    });

    if (existingAttendance) {
      return res.status(400).json({ error: 'Attendance already marked for this session' });
    }

    // Find or create attendance record
    let attendance = await Attendance.findOne({
      class: classId,
      subject_id: subjectId,
      date: new Date(date)
    });

    if (!attendance) {
      attendance = new Attendance({
        class: classId,
        subject_id: subjectId,
        date: new Date(date),
        records: [],
        markedBy: req.body.teacherId || req.user.id // Fallback
      });
    }

    // Add student record
    attendance.records.push({
      student: req.user.id,
      status: 'present'
    });

    await attendance.save();
    res.json({ message: 'Attendance marked successfully via biometric' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get attendance statistics for dashboard
router.get('/stats/:studentId', auth, async (req, res) => {
  try {
    let studentId = req.params.studentId;

    // Access control
    if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ user: req.user.id });
      if (!parent || !parent.children.includes(studentId)) {
        return res.status(403).json({ error: 'Access denied' });
      }
    } else if (req.user.role === 'student') {
      const student = await Student.findOne({ user: req.user.id });
      if (!student || student._id.toString() !== studentId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    const { month, year } = req.query;
    const currentMonth = month ? parseInt(month) : new Date().getMonth() + 1;
    const currentYear = year ? parseInt(year) : new Date().getFullYear();

    const startDate = new Date(currentYear, currentMonth - 1, 1);
    const endDate = new Date(currentYear, currentMonth, 1);

    const attendanceRecords = await Attendance.find({
      'records.student': studentId,
      date: { $gte: startDate, $lt: endDate }
    }).populate('subject', 'name');

    let totalPresent = 0;
    let totalDays = 0;
    const subjectStats = {};

    attendanceRecords.forEach(record => {
      const studentRecord = record.records.find(r => r.student.toString() === studentId);
      if (studentRecord) {
        totalDays++;
        if (studentRecord.status === 'present') totalPresent++;

        const subjectName = record.subject?.name || 'Unknown';
        if (!subjectStats[subjectName]) {
          subjectStats[subjectName] = { present: 0, total: 0 };
        }
        subjectStats[subjectName].total++;
        if (studentRecord.status === 'present') {
          subjectStats[subjectName].present++;
        }
      }
    });

    const percentage = totalDays > 0 ? Math.round((totalPresent / totalDays) * 100) : 0;

    res.json({
      totalPresent,
      totalAbsent: totalDays - totalPresent,
      totalDays,
      percentage,
      subjectBreakdown: subjectStats
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
