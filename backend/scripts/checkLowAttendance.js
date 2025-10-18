const mongoose = require('mongoose');
const AttendanceReport = require('../models/AttendanceReport');
const User = require('../models/User');
const Parent = require('../models/Parent');
const Notice = require('../models/Notice');
const Student = require('../models/Student');
require('dotenv').config();

// Check for students with low attendance and send notifications
const checkLowAttendance = async () => {
  console.log('Checking for students with low attendance...');

  try {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // Find reports with attendance below 70%
    const lowAttendanceReports = await AttendanceReport.find({
      month: currentMonth,
      year: currentYear,
      percentage: { $lt: 70 }
    }).populate('student', 'name').populate('subject', 'name');

    console.log(`Found ${lowAttendanceReports.length} low attendance reports`);

    // Group by student to avoid duplicate notifications
    const studentNotifications = {};

    for (const report of lowAttendanceReports) {
      const studentId = report.student._id.toString();

      if (!studentNotifications[studentId]) {
        studentNotifications[studentId] = {
          student: report.student,
          subjects: [],
          parents: []
        };
      }

      studentNotifications[studentId].subjects.push({
        name: report.subject.name,
        percentage: report.percentage
      });
    }

    for (const studentId in studentNotifications) {
      const notification = studentNotifications[studentId];
      const student = await User.findById(studentId);
      if (!student) continue;

      // Get parents of this student
      const parents = await Parent.find({ children: studentId }).populate('user', 'name email');
      notification.parents = parents;

      // Create consolidated notification for student
      const subjectList = notification.subjects.map(s => `${s.name} (${s.percentage}%)`).join(', ');
      await Notice.create({
        title: `Low Attendance Alert - Multiple Subjects`,
        content: `Your attendance in the following subjects is below 70%: ${subjectList}. Please improve your attendance to avoid academic penalties.`,
        type: 'academic',
        targetRoles: ['student'],
        createdBy: null, // System generated
        targetTeacher: null,
        published: true
      });

      // Create notifications for parents
      for (const parent of parents) {
        await Notice.create({
          title: `Low Attendance Alert for ${student.name} - Multiple Subjects`,
          content: `Your child's (${student.name}) attendance in the following subjects is below 70%: ${subjectList}. Please ensure regular attendance.`,
          type: 'parent',
          targetRoles: ['parent'],
          createdBy: null, // System generated
          targetTeacher: null,
          published: true
        });
      }

      console.log(`Sent consolidated notifications for ${student.name}: ${notification.subjects.length} subjects`);
    }

    return { success: true, notificationsSent: Object.keys(studentNotifications).length };

  } catch (error) {
    console.error('Error checking low attendance:', error);
    return { success: false, error: error.message };
  }
};

// Check for students with very low attendance (< 50%) and send warnings
const checkVeryLowAttendance = async () => {
  console.log('Checking for students with very low attendance (< 50%)...');

  try {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // Find reports with attendance below 50%
    const veryLowAttendanceReports = await AttendanceReport.find({
      month: currentMonth,
      year: currentYear,
      percentage: { $lt: 50 }
    }).populate('student', 'name').populate('subject', 'name');

    console.log(`Found ${veryLowAttendanceReports.length} very low attendance reports`);

    // Group by student to avoid duplicate warnings
    const studentWarnings = {};

    for (const report of veryLowAttendanceReports) {
      const studentId = report.student._id.toString();

      if (!studentWarnings[studentId]) {
        studentWarnings[studentId] = {
          student: report.student,
          subjects: [],
          parents: []
        };
      }

      studentWarnings[studentId].subjects.push({
        name: report.subject.name,
        percentage: report.percentage
      });
    }

    for (const studentId in studentWarnings) {
      const warning = studentWarnings[studentId];
      const student = await User.findById(studentId);
      if (!student) continue;

      // Get parents of this student
      const parents = await Parent.find({ children: studentId }).populate('user', 'name email');
      warning.parents = parents;

      // Create consolidated warning notification for student
      const subjectList = warning.subjects.map(s => `${s.name} (${s.percentage}%)`).join(', ');
      await Notice.create({
        title: `🚨 CRITICAL Attendance Warning - Multiple Subjects`,
        content: `URGENT WARNING: Your attendance in the following subjects is critically low: ${subjectList}. Immediate improvement is required to avoid severe academic consequences including potential suspension.`,
        type: 'academic',
        targetRoles: ['student'],
        createdBy: null, // System generated
        targetTeacher: null,
        published: true,
        pinned: true // Pin critical warnings
      });

      // Create warning notifications for parents
      for (const parent of parents) {
        await Notice.create({
          title: `🚨 CRITICAL Attendance Warning for ${student.name}`,
          content: `EMERGENCY: Your child's (${student.name}) attendance in the following subjects is critically low: ${subjectList}. Immediate action is required to prevent severe academic consequences.`,
          type: 'parent',
          targetRoles: ['parent'],
          createdBy: null, // System generated
          targetTeacher: null,
          published: true,
          pinned: true // Pin critical warnings
        });
      }

      console.log(`Sent CRITICAL consolidated warnings for ${student.name}: ${warning.subjects.length} subjects`);
    }

    return { success: true, warningsSent: Object.keys(studentWarnings).length };

  } catch (error) {
    console.error('Error checking very low attendance:', error);
    return { success: false, error: error.message };
  }
};

// Main execution
if (require.main === module) {
  // Connect to MongoDB
  mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(async () => {
    console.log('Connected to MongoDB');

    // Run both checks
    const lowResult = await checkLowAttendance();
    const veryLowResult = await checkVeryLowAttendance();

    console.log('Low attendance check result:', lowResult);
    console.log('Very low attendance check result:', veryLowResult);

    await mongoose.connection.close();
    process.exit((lowResult.success && veryLowResult.success) ? 0 : 1);
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  });
}

module.exports = {
  checkLowAttendance,
  checkVeryLowAttendance
};