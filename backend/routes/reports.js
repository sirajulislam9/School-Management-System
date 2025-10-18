const express = require('express');
const { auth } = require('../middleware/auth');
const Result = require('../models/Result');
const Grade = require('../models/Grade');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const puppeteer = require('puppeteer');

const router = express.Router();

// Generate report card PDF
router.get('/report-card/:resultId', auth, async (req, res) => {
  try {
    const result = await Result.findById(req.params.resultId)
      .populate('student', 'name email')
      .populate('class', 'name level section')
      .populate('subjectResults.subject', 'name type')
      .populate('subjectResults.teacher', 'name email')
      .populate('publishedBy', 'name email');

    if (!result) {
      return res.status(404).json({ error: 'Result not found' });
    }

    // Check permissions
    const isAdmin = req.user.role === 'Super Admin';
    const isTeacher = req.user.role === 'teacher';
    const isStudent = req.user.role === 'student' && result.student._id.toString() === req.user.id;
    const isParent = req.user.role === 'parent';

    if (!isAdmin && !isTeacher && !isStudent && !isParent) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // For parents, check if they are associated with this student
    if (isParent) {
      const studentDoc = await Student.findOne({ user: result.student._id });
      const hasAccess = studentDoc.parents.some(parent => parent.parent.toString() === req.user.id);
      if (!hasAccess) {
        return res.status(403).json({ error: 'Not authorized to view this student\'s report' });
      }
    }

    // Only show published results to students and parents
    if ((isStudent || isParent) && !result.isPublished) {
      return res.status(403).json({ error: 'Result not yet published' });
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();

    // Generate HTML content for report card
    const htmlContent = generateReportCardHTML(result);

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
    res.setHeader('Content-Disposition', `attachment; filename="report-card-${result.student.name}-${result.academicYear}-${result.semester}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate transcript PDF
router.get('/transcript/:studentId', auth, async (req, res) => {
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
        return res.status(403).json({ error: 'Not authorized to view this student\'s transcript' });
      }
    }

    const results = await Result.find({
      student: req.params.studentId,
      isPublished: true
    })
    .populate('class', 'name level section')
    .populate('subjectResults.subject', 'name type')
    .populate('subjectResults.teacher', 'name email')
    .sort({ academicYear: -1, semester: -1 });

    if (results.length === 0) {
      return res.status(404).json({ error: 'No published results found' });
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();

    // Generate HTML content for transcript
    const htmlContent = generateTranscriptHTML(student, results);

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
    res.setHeader('Content-Disposition', `attachment; filename="transcript-${student.name}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate class report PDF (admin/teacher only)
router.get('/class-report/:classId/:academicYear/:semester', auth, async (req, res) => {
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
    .populate('subjectResults.subject', 'name type')
    .sort({ overallGPA: -1 });

    if (results.length === 0) {
      return res.status(404).json({ error: 'No published results found for this class' });
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();

    // Generate HTML content for class report
    const htmlContent = generateClassReportHTML(classDoc, results, academicYear, semester);

    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      landscape: true,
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
    res.setHeader('Content-Disposition', `attachment; filename="class-report-${classDoc.name}-${academicYear}-${semester}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper function to generate report card HTML
function generateReportCardHTML(result) {
  const student = result.student;
  const classInfo = result.class;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Report Card</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 0;
          padding: 20px;
          color: #333;
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #333;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .school-name {
          font-size: 24px;
          font-weight: bold;
          margin-bottom: 10px;
        }
        .report-title {
          font-size: 18px;
          margin-bottom: 20px;
        }
        .student-info {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 30px;
        }
        .info-section {
          background: #f5f5f5;
          padding: 15px;
          border-radius: 5px;
        }
        .info-title {
          font-weight: bold;
          margin-bottom: 10px;
          color: #666;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
        }
        th {
          background-color: #f2f2f2;
          font-weight: bold;
        }
        .summary {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          margin-bottom: 30px;
        }
        .summary-item {
          text-align: center;
          padding: 15px;
          background: #f9f9f9;
          border-radius: 5px;
        }
        .summary-value {
          font-size: 24px;
          font-weight: bold;
          color: #007bff;
        }
        .summary-label {
          font-size: 12px;
          color: #666;
          margin-top: 5px;
        }
        .footer {
          margin-top: 50px;
          text-align: center;
          font-size: 12px;
          color: #666;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="school-name">Jahangirnagar University Faculty of Mathematical and Physical Sciences</div>
        <div class="report-title">Academic Report Card</div>
      </div>

      <div class="student-info">
        <div class="info-section">
          <div class="info-title">Student Information</div>
          <p><strong>Name:</strong> ${student.name}</p>
          <p><strong>Email:</strong> ${student.email}</p>
          <p><strong>Class:</strong> ${classInfo.name}</p>
          <p><strong>Academic Year:</strong> ${result.academicYear}</p>
          <p><strong>Semester:</strong> ${result.semester}</p>
        </div>
        <div class="info-section">
          <div class="info-title">Academic Summary</div>
          <p><strong>Overall GPA:</strong> ${result.overallGPA?.toFixed(2) || 'N/A'}</p>
          <p><strong>Overall Grade:</strong> ${result.overallGrade || 'N/A'}</p>
          <p><strong>Status:</strong> ${result.status}</p>
          <p><strong>Rank:</strong> ${result.rank || 'N/A'}</p>
          <p><strong>Published:</strong> ${result.isPublished ? new Date(result.publishedAt).toLocaleDateString() : 'Not Published'}</p>
        </div>
      </div>

      <h3>Subject Results</h3>
      <table>
        <thead>
          <tr>
            <th>Subject</th>
            <th>Teacher</th>
            <th>Final Grade</th>
            <th>Percentage</th>
            <th>GPA</th>
          </tr>
        </thead>
        <tbody>
          ${result.subjectResults.map(sr => `
            <tr>
              <td>${sr.subject.name}</td>
              <td>${sr.teacher.name}</td>
              <td>${sr.finalGrade}</td>
              <td>${sr.finalPercentage?.toFixed(2)}%</td>
              <td>${sr.gpa?.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="summary">
        <div class="summary-item">
          <div class="summary-value">${result.totalSubjects}</div>
          <div class="summary-label">Total Subjects</div>
        </div>
        <div class="summary-item">
          <div class="summary-value">${result.passedSubjects}</div>
          <div class="summary-label">Passed</div>
        </div>
        <div class="summary-item">
          <div class="summary-value">${result.failedSubjects}</div>
          <div class="summary-label">Failed</div>
        </div>
        <div class="summary-item">
          <div class="summary-value">${result.attendancePercentage || 0}%</div>
          <div class="summary-label">Attendance</div>
        </div>
      </div>

      ${result.comments ? `<p><strong>Comments:</strong> ${result.comments}</p>` : ''}

      <div class="footer">
        <p>This report card was generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
        <p>Jahangirnagar University Faculty of Mathematical and Physical Sciences</p>
      </div>
    </body>
    </html>
  `;
}

// Helper function to generate transcript HTML
function generateTranscriptHTML(student, results) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Academic Transcript</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 0;
          padding: 20px;
          color: #333;
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #333;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .school-name {
          font-size: 24px;
          font-weight: bold;
          margin-bottom: 10px;
        }
        .transcript-title {
          font-size: 20px;
          margin-bottom: 20px;
        }
        .student-info {
          background: #f5f5f5;
          padding: 15px;
          border-radius: 5px;
          margin-bottom: 30px;
        }
        .semester-section {
          margin-bottom: 40px;
          page-break-inside: avoid;
        }
        .semester-header {
          background: #e9ecef;
          padding: 10px;
          margin-bottom: 15px;
          font-weight: bold;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 6px;
          text-align: left;
          font-size: 12px;
        }
        th {
          background-color: #f2f2f2;
          font-weight: bold;
        }
        .summary-row {
          background: #fff3cd;
          font-weight: bold;
        }
        .footer {
          margin-top: 50px;
          text-align: center;
          font-size: 12px;
          color: #666;
          border-top: 1px solid #ddd;
          padding-top: 20px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="school-name">Jahangirnagar University Faculty of Mathematical and Physical Sciences</div>
        <div class="transcript-title">Academic Transcript</div>
      </div>

      <div class="student-info">
        <h3>${student.name}</h3>
        <p><strong>Student ID:</strong> ${student.studentId}</p>
        <p><strong>Email:</strong> ${student.email}</p>
        <p><strong>Class:</strong> ${student.class}</p>
      </div>

      ${results.map(result => `
        <div class="semester-section">
          <div class="semester-header">
            ${result.academicYear} - ${result.semester} Semester
          </div>

          <table>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Teacher</th>
                <th>Grade</th>
                <th>Percentage</th>
                <th>GPA</th>
              </tr>
            </thead>
            <tbody>
              ${result.subjectResults.map(sr => `
                <tr>
                  <td>${sr.subject.name}</td>
                  <td>${sr.teacher.name}</td>
                  <td>${sr.finalGrade}</td>
                  <td>${sr.finalPercentage?.toFixed(2)}%</td>
                  <td>${sr.gpa?.toFixed(2)}</td>
                </tr>
              `).join('')}
              <tr class="summary-row">
                <td colspan="2"><strong>Semester Summary</strong></td>
                <td><strong>${result.overallGrade}</strong></td>
                <td><strong>${result.overallPercentage?.toFixed(2)}%</strong></td>
                <td><strong>${result.overallGPA?.toFixed(2)}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      `).join('')}

      <div class="footer">
        <p>This transcript was generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
        <p>Jahangirnagar University Faculty of Mathematical and Physical Sciences</p>
      </div>
    </body>
    </html>
  `;
}

// Helper function to generate class report HTML
function generateClassReportHTML(classDoc, results, academicYear, semester) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Class Report</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 0;
          padding: 20px;
          color: #333;
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #333;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .school-name {
          font-size: 24px;
          font-weight: bold;
          margin-bottom: 10px;
        }
        .report-title {
          font-size: 18px;
          margin-bottom: 20px;
        }
        .class-info {
          background: #f5f5f5;
          padding: 15px;
          border-radius: 5px;
          margin-bottom: 30px;
          text-align: center;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
          font-size: 12px;
        }
        th {
          background-color: #f2f2f2;
          font-weight: bold;
          position: sticky;
          top: 0;
        }
        .pass {
          background-color: #d4edda;
        }
        .fail {
          background-color: #f8d7da;
        }
        .footer {
          margin-top: 50px;
          text-align: center;
          font-size: 12px;
          color: #666;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="school-name">Jahangirnagar University Faculty of Mathematical and Physical Sciences</div>
        <div class="report-title">Class Academic Report</div>
      </div>

      <div class="class-info">
        <h3>Class: ${classDoc.name}</h3>
        <p><strong>Academic Year:</strong> ${academicYear} | <strong>Semester:</strong> ${semester}</p>
        <p><strong>Total Students:</strong> ${results.length}</p>
      </div>

      <table>
        <thead>
          <tr>
            <th>Rank</th>
            <th>Student Name</th>
            <th>Overall GPA</th>
            <th>Overall Grade</th>
            <th>Overall %</th>
            <th>Status</th>
            <th>Subjects Passed</th>
            <th>Subjects Failed</th>
            <th>Attendance %</th>
          </tr>
        </thead>
        <tbody>
          ${results.map(result => `
            <tr class="${result.status === 'pass' ? 'pass' : 'fail'}">
              <td>${result.rank}</td>
              <td>${result.student.name}</td>
              <td>${result.overallGPA?.toFixed(2)}</td>
              <td>${result.overallGrade}</td>
              <td>${result.overallPercentage?.toFixed(2)}%</td>
              <td>${result.status}</td>
              <td>${result.passedSubjects}</td>
              <td>${result.failedSubjects}</td>
              <td>${result.attendancePercentage || 0}%</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="footer">
        <p>This class report was generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
        <p>Jahangirnagar University Faculty of Mathematical and Physical Sciences</p>
      </div>
    </body>
    </html>
  `;
}

module.exports = router;
