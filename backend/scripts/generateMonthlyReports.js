const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const AttendanceReport = require('../models/AttendanceReport');
const Holiday = require('../models/Holiday');
const Student = require('../models/Student');
const Class = require('../models/Class');
const User = require('../models/User');
require('dotenv').config();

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

// Generate monthly reports for a specific month and year
const generateMonthlyReports = async (targetMonth, targetYear) => {
  console.log(`Generating monthly attendance reports for ${targetMonth}/${targetYear}...`);

  try {
    // Get all students
    const students = await Student.find().populate('user', 'name').populate('class');

    let reportCount = 0;

    for (const student of students) {
      // Get all subjects for this student's class
      const studentClass = await Class.findById(student.class).populate('subjects');
      if (!studentClass) {
        console.log(`No class found for student ${student.user.name}`);
        continue;
      }

      for (const subject of studentClass.subjects) {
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

        reportCount++;
        console.log(`Generated report for ${student.user.name} - ${subject.name}: ${totalPresent}/${totalDays} (${percentage.toFixed(1)}%) - ${feedback}`);
      }
    }

    console.log(`Successfully generated ${reportCount} monthly attendance reports`);
    return { success: true, reportCount };

  } catch (error) {
    console.error('Error generating monthly reports:', error);
    return { success: false, error: error.message };
  }
};

// Generate reports for the previous month
const generatePreviousMonthReports = async () => {
  const now = new Date();
  const targetMonth = now.getMonth() - 1; // Previous month (0-based)
  const targetYear = now.getFullYear();

  // If it's January, go to December of previous year
  const actualMonth = targetMonth < 0 ? 11 : targetMonth;
  const actualYear = targetMonth < 0 ? targetYear - 1 : targetYear;

  return await generateMonthlyReports(actualMonth, actualYear);
};

// Generate reports for current month (up to current date)
const generateCurrentMonthReports = async () => {
  const now = new Date();
  return await generateMonthlyReports(now.getMonth(), now.getFullYear());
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

    // Check command line arguments
    const args = process.argv.slice(2);
    let targetMonth, targetYear;

    if (args.length >= 2) {
      targetMonth = parseInt(args[0]) - 1; // Convert to 0-based
      targetYear = parseInt(args[1]);
    } else {
      // Generate for previous month by default
      const result = await generatePreviousMonthReports();
      await mongoose.connection.close();
      process.exit(result.success ? 0 : 1);
      return;
    }

    const result = await generateMonthlyReports(targetMonth, targetYear);
    await mongoose.connection.close();
    process.exit(result.success ? 0 : 1);
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  });
}

module.exports = {
  generateMonthlyReports,
  generatePreviousMonthReports,
  generateCurrentMonthReports
};