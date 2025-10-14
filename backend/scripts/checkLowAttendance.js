const mongoose = require('mongoose');
const AttendanceReport = require('../models/AttendanceReport');
const User = require('../models/User');
const Parent = require('../models/Parent');
const Notice = require('../models/Notice');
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

    for (const report of lowAttendanceReports) {
      // Get student user details
      const student = await User.findById(report.student).populate('role');
      if (!student) continue;

      // Get parents of this student
      const parents = await Parent.find({ children: report.student }).populate('user', 'name email');

      // Create notification for student
      await Notice.create({
        title: `Low Attendance Alert - ${report.subject.name}`,
        content: `Your attendance in ${report.subject.name} is ${report.percentage}%, which is below 70%. Please improve your attendance to avoid academic penalties.`,
        type: 'academic',
        targetRoles: ['student'],
        createdBy: null, // System generated
        targetTeacher: null,
        published: true
      });

      // Create notifications for parents
      for (const parent of parents) {
        await Notice.create({
          title: `Low Attendance Alert for ${student.name} - ${report.subject.name}`,
          content: `Your child's (${student.name}) attendance in ${report.subject.name} is ${report.percentage}%, which is below 70%. Please ensure regular attendance.`,
          type: 'parent',
          targetRoles: ['parent'],
          createdBy: null, // System generated
          targetTeacher: null,
          published: true
        });
      }

      console.log(`Sent notifications for ${student.name} - ${report.subject.name}: ${report.percentage}%`);
    }

    return { success: true, notificationsSent: lowAttendanceReports.length };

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

    for (const report of veryLowAttendanceReports) {
      // Get student user details
      const student = await User.findById(report.student).populate('role');
      if (!student) continue;

      // Get parents of this student
      const parents = await Parent.find({ children: report.student }).populate('user', 'name email');

      // Create warning notification for student
      await Notice.create({
        title: `⚠️ Attendance Warning - ${report.subject.name}`,
        content: `WARNING: Your attendance in ${report.subject.name} is critically low at ${report.percentage}%. Immediate improvement is required to avoid severe academic consequences.`,
        type: 'academic',
        targetRoles: ['student'],
        createdBy: null, // System generated
        targetTeacher: null,
        published: true,
        pinned: true // Pin important warnings
      });

      // Create warning notifications for parents
      for (const parent of parents) {
        await Notice.create({
          title: `🚨 Critical Attendance Warning for ${student.name} - ${report.subject.name}`,
          content: `URGENT: Your child's (${student.name}) attendance in ${report.subject.name} is critically low at ${report.percentage}%. Immediate action is required.`,
          type: 'parent',
          targetRoles: ['parent'],
          createdBy: null, // System generated
          targetTeacher: null,
          published: true,
          pinned: true // Pin important warnings
        });
      }

      console.log(`Sent CRITICAL warnings for ${student.name} - ${report.subject.name}: ${report.percentage}%`);
    }

    return { success: true, warningsSent: veryLowAttendanceReports.length };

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