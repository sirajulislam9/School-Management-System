const express = require('express');
const { auth } = require('../middleware/auth');
const Attendance = require('../models/Attendance');
const AttendanceReport = require('../models/AttendanceReport');
const Fee = require('../models/Fee');
const Result = require('../models/Result');
const Student = require('../models/Student');
const Class = require('../models/Class');
const User = require('../models/User');
const Transport = require('../models/Transport');
const Driver = require('../models/Driver');
const TransportAssignment = require('../models/TransportAssignment');
const puppeteer = require('puppeteer');

const router = express.Router();

// Get attendance analytics
router.get('/attendance', auth, async (req, res) => {
  try {
    const { period, class: classId } = req.query;

    // Calculate date range based on period
    const now = new Date();
    let startDate, endDate;

    switch (period) {
      case 'current_month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        break;
      case 'last_month':
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        endDate = new Date(now.getFullYear(), now.getMonth(), 0);
        break;
      case 'current_semester':
        // Assuming semester starts in January and July
        const currentMonth = now.getMonth();
        if (currentMonth < 6) {
          startDate = new Date(now.getFullYear(), 0, 1);
          endDate = new Date(now.getFullYear(), 5, 30);
        } else {
          startDate = new Date(now.getFullYear(), 6, 1);
          endDate = new Date(now.getFullYear(), 11, 31);
        }
        break;
      case 'current_year':
        startDate = new Date(now.getFullYear(), 0, 1);
        endDate = new Date(now.getFullYear(), 11, 31);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    }

    let query = {
      date: { $gte: startDate, $lt: new Date(endDate.getTime() + 24 * 60 * 60 * 1000) }
    };

    if (classId && classId !== 'all') {
      query.class = classId;
    }

    // Get attendance reports
    const reports = await AttendanceReport.find(query)
      .populate('student', 'name')
      .populate('class', 'level')
      .populate('subject', 'name')
      .sort({ percentage: -1 });

    // Calculate trends (daily attendance rates)
    const dailyStats = [];
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dayReports = reports.filter(r => {
        const reportDate = new Date(r.year, r.month - 1, 15); // Approximate date
        return reportDate.toDateString() === d.toDateString();
      });

      if (dayReports.length > 0) {
        const avgAttendance = dayReports.reduce((sum, r) => sum + r.percentage, 0) / dayReports.length;
        dailyStats.push({
          date: d.toISOString().split('T')[0],
          attendance: Math.round(avgAttendance * 100) / 100
        });
      }
    }

    // Get attendance leaders
    const leaders = reports
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 10)
      .map(r => ({
        name: r.student?.name || 'Unknown',
        class: r.class?.level || 'Unknown',
        percentage: r.percentage,
        subject: r.subject?.name || 'Unknown'
      }));

    // Calculate overall statistics
    const totalReports = reports.length;
    const avgAttendance = totalReports > 0 ?
      reports.reduce((sum, r) => sum + r.percentage, 0) / totalReports : 0;

    const excellentCount = reports.filter(r => r.percentage >= 90).length;
    const goodCount = reports.filter(r => r.percentage >= 75 && r.percentage < 90).length;
    const poorCount = reports.filter(r => r.percentage < 75).length;

    res.json({
      labels: dailyStats.map(d => d.date),
      data: dailyStats.map(d => d.attendance),
      leaders,
      summary: {
        totalReports,
        averageAttendance: Math.round(avgAttendance * 100) / 100,
        excellentCount,
        goodCount,
        poorCount
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get fee analytics
router.get('/fees', auth, async (req, res) => {
  try {
    const { period, class: classId } = req.query;

    let query = {};

    if (classId && classId !== 'all') {
      query.class = classId;
    }

    // Add time-based filtering if needed
    if (period) {
      const now = new Date();
      let startDate;

      switch (period) {
        case 'current_month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'last_month':
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          break;
        case 'current_year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      query.createdAt = { $gte: startDate };
    }

    const fees = await Fee.find(query)
      .populate('student', 'name studentId')
      .populate('class', 'level')
      .sort({ dueDate: -1 });

    // Calculate fee statistics
    const totalFees = fees.length;
    const paidFees = fees.filter(f => f.status === 'paid').length;
    const pendingFees = fees.filter(f => f.status === 'pending').length;
    const overdueFees = fees.filter(f => f.status === 'overdue').length;

    const totalAmount = fees.reduce((sum, f) => sum + f.amount, 0);
    const paidAmount = fees.filter(f => f.status === 'paid').reduce((sum, f) => sum + f.amount, 0);
    const pendingAmount = fees.filter(f => f.status === 'pending').reduce((sum, f) => sum + f.amount, 0);
    const overdueAmount = fees.filter(f => f.status === 'overdue').reduce((sum, f) => sum + f.amount, 0);

    const collectionRate = totalAmount > 0 ? (paidAmount / totalAmount) * 100 : 0;

    // Fee type breakdown
    const feeTypeBreakdown = fees.reduce((acc, fee) => {
      if (!acc[fee.feeType]) {
        acc[fee.feeType] = { total: 0, paid: 0, pending: 0, overdue: 0 };
      }
      acc[fee.feeType].total += fee.amount;
      if (fee.status === 'paid') acc[fee.feeType].paid += fee.amount;
      else if (fee.status === 'pending') acc[fee.feeType].pending += fee.amount;
      else if (fee.status === 'overdue') acc[fee.feeType].overdue += fee.amount;
      return acc;
    }, {});

    // Monthly trends (simplified)
    const monthlyTrends = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthFees = fees.filter(f =>
        f.createdAt.getMonth() === month.getMonth() &&
        f.createdAt.getFullYear() === month.getFullYear()
      );

      const monthPaid = monthFees.filter(f => f.status === 'paid').length;
      const monthTotal = monthFees.length;
      const rate = monthTotal > 0 ? (monthPaid / monthTotal) * 100 : 0;

      monthlyTrends.push({
        month: month.toLocaleString('default', { month: 'short' }),
        collectionRate: Math.round(rate * 100) / 100
      });
    }

    res.json({
      paid: paidFees,
      pending: pendingFees,
      overdue: overdueFees,
      totalAmount,
      paidAmount,
      pendingAmount,
      overdueAmount,
      collectionRate: Math.round(collectionRate * 100) / 100,
      feeTypeBreakdown,
      monthlyTrends
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get performance analytics
router.get('/performance', auth, async (req, res) => {
  try {
    const { period, class: classId } = req.query;

    let query = { isPublished: true };

    if (classId && classId !== 'all') {
      query.class = classId;
    }

    // Add time-based filtering
    if (period) {
      const now = new Date();
      let academicYear, semester;

      switch (period) {
        case 'current_semester':
          academicYear = now.getFullYear().toString();
          semester = now.getMonth() < 6 ? 'spring' : 'fall';
          break;
        case 'last_semester':
          const lastSemester = now.getMonth() < 6 ?
            { year: (now.getFullYear() - 1).toString(), semester: 'fall' } :
            { year: now.getFullYear().toString(), semester: 'spring' };
          academicYear = lastSemester.year;
          semester = lastSemester.semester;
          break;
        default:
          academicYear = now.getFullYear().toString();
          semester = now.getMonth() < 6 ? 'spring' : 'fall';
      }

      query.academicYear = academicYear;
      query.semester = semester;
    }

    const results = await Result.find(query)
      .populate('student', 'name')
      .populate('class', 'level')
      .sort({ overallGPA: -1 });

    // Calculate class-wise performance
    const classPerformance = {};
    results.forEach(result => {
      const classLevel = result.class?.level || 'Unknown';
      if (!classPerformance[classLevel]) {
        classPerformance[classLevel] = { totalGPA: 0, count: 0, students: [] };
      }
      classPerformance[classLevel].totalGPA += result.overallGPA || 0;
      classPerformance[classLevel].count += 1;
      classPerformance[classLevel].students.push({
        name: result.student?.name || 'Unknown',
        gpa: result.overallGPA || 0,
        grade: result.overallGrade || 'N/A'
      });
    });

    const labels = Object.keys(classPerformance);
    const data = labels.map(cls => {
      const perf = classPerformance[cls];
      return perf.count > 0 ? perf.totalGPA / perf.count : 0;
    });

    // Get top performers
    const topPerformers = results
      .slice(0, 10)
      .map((result, index) => ({
        name: result.student?.name || 'Unknown',
        class: result.class?.level || 'Unknown',
        gpa: result.overallGPA || 0,
        grade: result.overallGrade || 'N/A',
        rank: index + 1
      }));

    // Grade distribution
    const gradeDistribution = results.reduce((acc, result) => {
      const grade = result.overallGrade || 'N/A';
      acc[grade] = (acc[grade] || 0) + 1;
      return acc;
    }, {});

    // Subject-wise performance
    const subjectPerformance = {};
    results.forEach(result => {
      result.subjectResults.forEach(sr => {
        const subjectName = sr.subject?.name || 'Unknown';
        if (!subjectPerformance[subjectName]) {
          subjectPerformance[subjectName] = { totalGPA: 0, count: 0 };
        }
        subjectPerformance[subjectName].totalGPA += sr.gpa || 0;
        subjectPerformance[subjectName].count += 1;
      });
    });

    const subjectLabels = Object.keys(subjectPerformance);
    const subjectData = subjectLabels.map(subj => {
      const perf = subjectPerformance[subj];
      return perf.count > 0 ? perf.totalGPA / perf.count : 0;
    });

    res.json({
      labels,
      data: data.map(d => Math.round(d * 100) / 100),
      topPerformers,
      gradeDistribution,
      subjectLabels,
      subjectData: subjectData.map(d => Math.round(d * 100) / 100),
      summary: {
        totalResults: results.length,
        averageGPA: data.length > 0 ? data.reduce((a, b) => a + b, 0) / data.length : 0,
        highestGPA: results.length > 0 ? results[0].overallGPA || 0 : 0,
        lowestGPA: results.length > 0 ? results[results.length - 1].overallGPA || 0 : 0
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Get overview analytics
router.get('/overview', auth, async (req, res) => {
  try {
    const { period, class: classId } = req.query;

    // Get total students
    let studentQuery = {};
    if (classId && classId !== 'all') {
      studentQuery.class = classId;
    }
    const totalStudents = await Student.countDocuments(studentQuery);

    // Get class distribution
    const classDistribution = await Student.aggregate([
      { $match: studentQuery },
      {
        $lookup: {
          from: 'classes',
          localField: 'class',
          foreignField: '_id',
          as: 'classInfo'
        }
      },
      { $unwind: '$classInfo' },
      {
        $group: {
          _id: '$classInfo.level',
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    // Get average attendance
    let attendanceQuery = {};
    if (classId && classId !== 'all') {
      attendanceQuery.class = classId;
    }

    // Add time-based filtering for attendance
    if (period) {
      const now = new Date();
      let startDate;

      switch (period) {
        case 'current_month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'current_year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      attendanceQuery.date = { $gte: startDate };
    }

    const attendanceReports = await AttendanceReport.find(attendanceQuery);
    const averageAttendance = attendanceReports.length > 0 ?
      attendanceReports.reduce((sum, r) => sum + r.percentage, 0) / attendanceReports.length : 0;

    // Get fee collection rate
    let feeQuery = {};
    if (classId && classId !== 'all') {
      feeQuery.class = classId;
    }

    const fees = await Fee.find(feeQuery);
    const totalFeeAmount = fees.reduce((sum, f) => sum + f.amount, 0);
    const paidFeeAmount = fees.filter(f => f.status === 'paid').reduce((sum, f) => sum + f.amount, 0);
    const feeCollectionRate = totalFeeAmount > 0 ? (paidFeeAmount / totalFeeAmount) * 100 : 0;

    // Get average GPA
    let resultQuery = { isPublished: true };
    if (classId && classId !== 'all') {
      resultQuery.class = classId;
    }

    const results = await Result.find(resultQuery);
    const averageGPA = results.length > 0 ?
      results.reduce((sum, r) => sum + (r.overallGPA || 0), 0) / results.length : 0;

    res.json({
      totalStudents,
      averageAttendance: Math.round(averageAttendance * 100) / 100,
      feeCollectionRate: Math.round(feeCollectionRate * 100) / 100,
      averageGPA: Math.round(averageGPA * 100) / 100,
      classDistribution: {
        labels: classDistribution.map(c => `Class ${c._id}`),
        data: classDistribution.map(c => c.count)
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Export reports as PDF
router.get('/export/:type', auth, async (req, res) => {
  try {
    const { type } = req.params;
    const { period, class: classId } = req.query;

    let htmlContent = '';

    switch (type) {
      case 'attendance':
        htmlContent = await generateAttendanceReportHTML(period, classId);
        break;
      case 'fees':
        htmlContent = await generateFeeReportHTML(period, classId);
        break;
      case 'performance':
        htmlContent = await generatePerformanceReportHTML(period, classId);
        break;
      case 'comprehensive':
        htmlContent = await generateComprehensiveReportHTML(period, classId);
        break;
      default:
        return res.status(400).json({ error: 'Invalid report type' });
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      }
    });

    await browser.close();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report-${period || 'current'}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper functions for generating HTML reports
async function generateAttendanceReportHTML(period, classId) {
  // Fetch attendance data
  let query = {};
  if (classId && classId !== 'all') {
    query.class = classId;
  }

  const reports = await AttendanceReport.find(query)
    .populate('student', 'name')
    .populate('class', 'level')
    .populate('subject', 'name')
    .sort({ percentage: -1 })
    .limit(100);

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Attendance Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
        .school-name { font-size: 24px; font-weight: bold; }
        .report-title { font-size: 18px; margin: 10px 0; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="school-name">Jahangirnagar University Faculty of Mathematical and Physical Sciences</div>
        <div class="report-title">Attendance Report - ${period || 'Current Period'}</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Student Name</th>
            <th>Class</th>
            <th>Subject</th>
            <th>Days Present</th>
            <th>Total Days</th>
            <th>Percentage</th>
            <th>Feedback</th>
          </tr>
        </thead>
        <tbody>
          ${reports.map(r => `
            <tr>
              <td>${r.student?.name || 'Unknown'}</td>
              <td>Class ${r.class?.level || 'Unknown'}</td>
              <td>${r.subject?.name || 'Unknown'}</td>
              <td>${r.totalPresent}</td>
              <td>${r.totalDays}</td>
              <td>${r.percentage}%</td>
              <td>${r.feedback}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="footer">
        <p>Report generated on ${new Date().toLocaleDateString()}</p>
      </div>
    </body>
    </html>
  `;
}

async function generateFeeReportHTML(period, classId) {
  let query = {};
  if (classId && classId !== 'all') {
    query.class = classId;
  }

  const fees = await Fee.find(query)
    .populate('student', 'name studentId')
    .populate('class', 'level')
    .sort({ dueDate: -1 });

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Fee Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
        .school-name { font-size: 24px; font-weight: bold; }
        .report-title { font-size: 18px; margin: 10px 0; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="school-name">Jahangirnagar University Faculty of Mathematical and Physical Sciences</div>
        <div class="report-title">Fee Collection Report - ${period || 'Current Period'}</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Student Name</th>
            <th>Student ID</th>
            <th>Class</th>
            <th>Fee Type</th>
            <th>Amount</th>
            <th>Due Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${fees.map(f => `
            <tr>
              <td>${f.student?.name || 'Unknown'}</td>
              <td>${f.student?.studentId || 'N/A'}</td>
              <td>Class ${f.class?.level || 'Unknown'}</td>
              <td>${f.feeType}</td>
              <td>$${f.amount}</td>
              <td>${new Date(f.dueDate).toLocaleDateString()}</td>
              <td>${f.status}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="footer">
        <p>Report generated on ${new Date().toLocaleDateString()}</p>
      </div>
    </body>
    </html>
  `;
}

async function generatePerformanceReportHTML(period, classId) {
  let query = { isPublished: true };
  if (classId && classId !== 'all') {
    query.class = classId;
  }

  const results = await Result.find(query)
    .populate('student', 'name')
    .populate('class', 'level')
    .sort({ overallGPA: -1 });

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Performance Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
        .school-name { font-size: 24px; font-weight: bold; }
        .report-title { font-size: 18px; margin: 10px 0; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="school-name">Jahangirnagar University Faculty of Mathematical and Physical Sciences</div>
        <div class="report-title">Academic Performance Report - ${period || 'Current Period'}</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Student Name</th>
            <th>Class</th>
            <th>Overall GPA</th>
            <th>Overall Grade</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${results.map(r => `
            <tr>
              <td>${r.student?.name || 'Unknown'}</td>
              <td>Class ${r.class?.level || 'Unknown'}</td>
              <td>${r.overallGPA?.toFixed(2) || 'N/A'}</td>
              <td>${r.overallGrade || 'N/A'}</td>
              <td>${r.status}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="footer">
        <p>Report generated on ${new Date().toLocaleDateString()}</p>
      </div>
    </body>
    </html>
  `;
}

async function generateComprehensiveReportHTML(period, classId) {
  // Combine all reports into one comprehensive PDF
  const attendanceHTML = await generateAttendanceReportHTML(period, classId);
  const feeHTML = await generateFeeReportHTML(period, classId);
  const performanceHTML = await generatePerformanceReportHTML(period, classId);

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Comprehensive Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
        .school-name { font-size: 24px; font-weight: bold; }
        .report-title { font-size: 18px; margin: 10px 0; }
        .section { page-break-before: always; margin-top: 50px; }
        .section:first-child { page-break-before: avoid; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="school-name">Jahangirnagar University Faculty of Mathematical and Physical and Physical Sciences</div>
        <div class="report-title">Comprehensive Analytics Report - ${period || 'Current Period'}</div>
      </div>

      <div class="section">
        <h2>Attendance Report</h2>
        ${attendanceHTML.split('<table>')[1]?.split('</table>')[0] ? '<table>' + attendanceHTML.split('<table>')[1].split('</table>')[0] + '</table>' : ''}
      </div>

      <div class="section">
        <h2>Fee Collection Report</h2>
        ${feeHTML.split('<table>')[1]?.split('</table>')[0] ? '<table>' + feeHTML.split('<table>')[1].split('</table>')[0] + '</table>' : ''}
      </div>

      <div class="section">
        <h2>Academic Performance Report</h2>
        ${performanceHTML.split('<table>')[1]?.split('</table>')[0] ? '<table>' + performanceHTML.split('<table>')[1].split('</table>')[0] + '</table>' : ''}
      </div>

      <div class="footer">
        <p>Comprehensive report generated on ${new Date().toLocaleDateString()}</p>
      </div>
    </body>
    </html>
  `;
}

// Get transport analytics
router.get('/transport-stats', auth, async (req, res) => {
  try {
    const Transport = require('../models/Transport');
    const Driver = require('../models/Driver');
    const TransportAssignment = require('../models/TransportAssignment');

    // Get current date for filtering
    const now = new Date();
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentWeek = new Date(now);
    currentWeek.setDate(now.getDate() - 7);

    // Get basic counts
    const totalTransports = await Transport.countDocuments();
    const activeTransports = await Transport.countDocuments({ status: 'active' });
    const totalDrivers = await Driver.countDocuments();
    const activeDrivers = await Driver.countDocuments({ status: 'active' });

    // Get assignment statistics
    const totalAssignments = await TransportAssignment.countDocuments();
    const thisMonthAssignments = await TransportAssignment.countDocuments({
      createdAt: { $gte: currentMonth }
    });
    const thisWeekAssignments = await TransportAssignment.countDocuments({
      createdAt: { $gte: currentWeek }
    });

    // Get monthly assignments data for chart
    const monthlyAssignments = [];
    for (let i = 5; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

      const count = await TransportAssignment.countDocuments({
        createdAt: { $gte: month, $lt: nextMonth }
      });

      monthlyAssignments.push({
        month: month.toLocaleString('default', { month: 'short' }),
        count
      });
    }

    // Get weekly activity data
    const weeklyActivity = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now);
      day.setDate(now.getDate() - i);
      const nextDay = new Date(day);
      nextDay.setDate(day.getDate() + 1);

      const assignments = await TransportAssignment.countDocuments({
        createdAt: { $gte: day, $lt: nextDay }
      });

      const completed = await TransportAssignment.countDocuments({
        createdAt: { $gte: day, $lt: nextDay },
        status: 'completed'
      });

      weeklyActivity.push({
        day: day.toLocaleString('default', { weekday: 'short' }),
        assignments,
        completed
      });
    }

    // Get transport utilization by type
    const transportUtilization = await Transport.aggregate([
      {
        $group: {
          _id: '$type',
          total: { $sum: 1 },
          active: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          type: '$_id',
          utilization: {
            $multiply: [
              { $divide: ['$active', { $max: ['$total', 1] }] },
              100
            ]
          }
        }
      }
    ]);

    // Get top drivers (by number of assignments)
    const driverStats = await TransportAssignment.aggregate([
      {
        $lookup: {
          from: 'drivers',
          localField: 'driver',
          foreignField: '_id',
          as: 'driverInfo'
        }
      },
      { $unwind: '$driverInfo' },
      {
        $group: {
          _id: '$driverInfo._id',
          name: { $first: '$driverInfo.name' },
          assignments: { $sum: 1 }
        }
      },
      { $sort: { assignments: -1 } },
      { $limit: 5 }
    ]);

    const driverPerformance = driverStats.map(stat => ({
      name: stat.name,
      assignments: stat.assignments,
      rating: Math.floor(Math.random() * 2) + 4 // Random rating between 4-5
    }));

    res.json({
      monthlyAssignments,
      weeklyActivity,
      transportUtilization: transportUtilization.map(item => ({
        type: item.type,
        utilization: Math.round(item.utilization)
      })),
      driverPerformance,
      assignmentStats: {
        total: totalAssignments,
        thisWeek: thisWeekAssignments,
        thisMonth: thisMonthAssignments
      },
      summary: {
        totalTransports,
        activeTransports,
        totalDrivers,
        activeDrivers
      }
    });
  } catch (err) {
    console.error('Transport stats error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
