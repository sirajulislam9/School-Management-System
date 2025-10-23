const express = require('express');
const router = express.Router();
const Fee = require('../models/Fee');
const User = require('../models/User');
const Class = require('../models/Class');
const { auth, requirePermission } = require('../middleware/auth');

// Get all fees with filters
router.get('/', auth, async (req, res) => {
  try {
    const { student, class: classId, status, academicYear, semester, overdue } = req.query;

    let query = {};

    if (student) query.student = student;
    if (classId) query.class = classId;
    if (status) query.status = status;
    if (academicYear) query.academicYear = academicYear;
    if (semester) query.semester = semester;

    if (overdue === 'true') {
      query.status = { $in: ['pending', 'overdue'] };
      query.dueDate = { $lt: new Date() };
    }

    const fees = await Fee.find(query)
      .populate('student', 'name studentId rollNumber')
      .populate('class', 'name level')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json(fees);
  } catch (error) {
    console.error('Error fetching fees:', error);
    res.status(500).json({ error: 'Failed to fetch fees' });
  }
});

// Create a new fee invoice with multiple items
router.post('/', auth, requirePermission('fees', 'create'), async (req, res) => {
  try {
    const { student, class: classId, feeItems, dueDate, description, academicYear, semester, payableDate, memoNumber } = req.body;

    // Get student details - the student parameter is now the Student model ID
    const studentDetails = await require('../models/Student').findById(student);
    if (!studentDetails) {
      return res.status(400).json({ error: 'Student not found' });
    }

    // Validate associated user exists
    const userExists = await User.findById(studentDetails.user);
    if (!userExists) {
      return res.status(400).json({ error: 'Student user account not found' });
    }

    // Validate class exists
    const classExists = await Class.findById(classId);
    if (!classExists) {
      return res.status(400).json({ error: 'Class not found' });
    }

    // Calculate total amount
    const totalAmount = feeItems.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);

    // Generate invoice number
    const invoiceNumber = await Fee.generateInvoiceNumber();

    const fee = new Fee({
      student: student, // Use the student ID directly as passed from frontend
      class: classId,
      feeItems,
      totalAmount,
      dueDate,
      description,
      academicYear,
      semester,
      payableDate: payableDate || dueDate,
      memoNumber: memoNumber || invoiceNumber,
      invoiceNumber,
      // For backward compatibility, set legacy fields if only one item
      feeType: feeItems.length === 1 ? feeItems[0].feeType : undefined,
      amount: feeItems.length === 1 ? feeItems[0].amount : undefined
    });

    await fee.save();

    const populatedFee = await Fee.findById(fee._id)
      .populate('student', 'name studentId rollNumber')
      .populate('class', 'name level');

    res.status(201).json(populatedFee);
  } catch (error) {
    console.error('Error creating fee:', error);
    res.status(500).json({ error: 'Failed to create fee' });
  }
});

// Update a fee (including payment and invoice details)
router.put('/:id', auth, requirePermission('fees', 'update'), async (req, res) => {
  try {
    const { status, paymentDate, paymentMethod, transactionId, receiptNumber, lateFee, discount, notes, feeItems, dueDate, description, payableDate, memoNumber } = req.body;

    const fee = await Fee.findById(req.params.id);
    if (!fee) {
      return res.status(404).json({ error: 'Fee not found' });
    }

    // Update payment details if status is being changed to paid
    if (status === 'paid' && fee.status !== 'paid') {
      fee.status = status;
      fee.paymentDate = paymentDate || new Date();
      fee.paymentMethod = paymentMethod;
      fee.transactionId = transactionId;
      fee.receiptNumber = receiptNumber;
      fee.lateFee = lateFee || 0;
      fee.discount = discount || 0;
      fee.notes = notes;
    } else if (status) {
      fee.status = status;
    }

    // Update invoice details
    if (feeItems) {
      fee.feeItems = feeItems;
      fee.totalAmount = feeItems.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
    }
    if (dueDate !== undefined) fee.dueDate = dueDate;
    if (description !== undefined) fee.description = description;
    if (payableDate !== undefined) fee.payableDate = payableDate;
    if (memoNumber !== undefined) fee.memoNumber = memoNumber;

    // Update other fields
    if (lateFee !== undefined) fee.lateFee = lateFee;
    if (discount !== undefined) fee.discount = discount;
    if (notes !== undefined) fee.notes = notes;

    await fee.save();

    const updatedFee = await Fee.findById(fee._id)
      .populate('student', 'name studentId rollNumber')
      .populate('class', 'name level');

    res.json(updatedFee);
  } catch (error) {
    console.error('Error updating fee:', error);
    res.status(500).json({ error: 'Failed to update fee' });
  }
});

// Delete a fee
router.delete('/:id', auth, requirePermission('fees', 'delete'), async (req, res) => {
  try {
    const fee = await Fee.findByIdAndDelete(req.params.id);
    if (!fee) {
      return res.status(404).json({ error: 'Fee not found' });
    }

    res.json({ message: 'Fee deleted successfully' });
  } catch (error) {
    console.error('Error deleting fee:', error);
    res.status(500).json({ error: 'Failed to delete fee' });
  }
});

// Bulk create fees for a class (creates individual invoices per student)
router.post('/bulk', auth, requirePermission('fees', 'create'), async (req, res) => {
  try {
    const { class: classId, feeType, amount, dueDate, description, academicYear, semester } = req.body;

    // Get all students in the class
    const classData = await Class.findById(classId);
    if (!classData) {
      return res.status(400).json({ error: 'Class not found' });
    }

    // Find students using the Student model which has the class field
    const Student = require('../models/Student');
    const students = await Student.find({ class: classData.name, isActive: true }).populate('user', 'name');

    if (students.length === 0) {
      return res.status(400).json({ error: 'No active students found in this class' });
    }

    const fees = [];
    for (const student of students) {
      const invoiceNumber = await Fee.generateInvoiceNumber();
      fees.push({
        student: student._id, // Use Student model ID directly
        class: classId,
        feeItems: [{ feeType, amount, description }],
        totalAmount: amount,
        dueDate,
        description,
        academicYear,
        semester,
        invoiceNumber,
        memoNumber: invoiceNumber
      });
    }

    const createdFees = await Fee.insertMany(fees);

    res.status(201).json({
      message: `Created ${createdFees.length} fees successfully`,
      fees: createdFees
    });
  } catch (error) {
    console.error('Error creating bulk fees:', error);
    res.status(500).json({ error: 'Failed to create bulk fees' });
  }
});

// Get overdue fees
router.get('/overdue', auth, async (req, res) => {
  try {
    const overdueFees = await Fee.find({
      status: { $in: ['pending', 'overdue'] },
      dueDate: { $lt: new Date() }
    })
      .populate('student', 'name studentId email contactNumber')
      .populate('class', 'name level')
      .sort({ dueDate: 1 });

    res.json(overdueFees);
  } catch (error) {
    console.error('Error fetching overdue fees:', error);
    res.status(500).json({ error: 'Failed to fetch overdue fees' });
  }
});

// Generate PDF receipt
router.get('/:id/receipt', async (req, res) => {
  try {
    const puppeteer = require('puppeteer');
    const fee = await Fee.findById(req.params.id)
      .populate('student', 'name studentId rollNumber')
      .populate('class', 'name');

    if (!fee) {
      return res.status(404).json({ error: 'Fee not found' });
    }

    // HTML template for the receipt
    const htmlTemplate = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Fee Receipt</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 10px;
            width: 400px;
            box-sizing: border-box;
          }
          .header {
            text-align: center;
            margin-bottom: 15px;
            font-size: 14px;
            font-weight: bold;
          }
          .memo-background {
            position: relative;
            background-color: #f9f9f9;
            padding: 10px;
            border-radius: 5px;
            margin-bottom: 10px;
          }
          .memo-background::before {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 100%;
            height: 100%;
            background-image: url('data:image/png;base64,${(() => {
              try {
                return Buffer.from(require('fs').readFileSync(require('path').join(__dirname, '../../frontend/src/assets/school-logo.png'))).toString('base64');
              } catch (error) {
                return '';
              }
            })()}');
            background-size: contain;
            background-repeat: no-repeat;
            background-position: center;
            opacity: 0.15;
            pointer-events: none;
          }
          .invoice-details {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            font-size: 10px;
          }
          .student-info {
            margin-bottom: 10px;
            font-size: 10px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
            font-size: 10px;
          }
          th, td {
            border: 1px solid #000;
            padding: 4px;
            text-align: left;
          }
          th { background-color: #f5f5f5; }
          .total-row { font-weight: bold; }
          .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 20px;
          }
          .signature {
            text-align: center;
            font-size: 10px;
          }
          .signature-line {
            border-top: 1px solid #000;
            width: 80px;
            margin: 5px auto;
            padding-top: 2px;
          }
        </style>
      </head>
      <body>
        <div class="header">School Management System</div>

        <div class="memo-background">
          ${fee.status === 'paid' ? `
            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(12deg); opacity: 0.2; pointer-events: none; z-index: 10;">
              <div style="color: red; font-size: 48px; font-weight: bold; border: 4px solid red; border-radius: 8px; padding: 8px 16px;">
                PAID
              </div>
            </div>
          ` : ''}
          <div class="invoice-details">
            <div>
              <p><strong>Memo No:</strong> ${fee.memoNumber}</p>
              <p><strong>Creation Date:</strong> ${new Date(fee.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <p><strong>Payable Date:</strong> ${fee.payableDate ? new Date(fee.payableDate).toLocaleDateString() : 'N/A'}</p>
            </div>
          </div>

          <div class="student-info">
            <p style="text-align: center;"><strong>Student Name:</strong> ${fee.student?.name || 'Unknown Student'}</p>
            <p style="text-align: center;"><strong>Student ID:</strong> ${fee.student?.studentId || 'N/A'}</p>
            <div style="display: flex; justify-content: space-between;">
              <p><strong>Class:</strong> ${fee.class?.name || 'N/A'}</p>
              <p><strong>Roll:</strong> ${fee.student?.rollNumber || 'N/A'}</p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Serial No</th>
                <th>Fee Type</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${fee.feeItems.map((item, index) => `
                <tr>
                  <td>${index + 1}</td>
                  <td>${item.feeType}</td>
                  <td style="text-align: right;">$${item.amount}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td colspan="2">Total Amount</td>
                <td style="text-align: right;">$${fee.totalAmount}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div style="margin-top: 10px; font-size: 10px;">
          <p><strong>Payment Date:</strong> ${fee.paymentDate ? new Date(fee.paymentDate).toLocaleDateString() : 'N/A'}</p>
          <p><strong>Payment Method:</strong> ${fee.paymentMethod || 'N/A'}</p>
          ${fee.transactionId ? `<p><strong>Transaction ID:</strong> ${fee.transactionId}</p>` : ''}
          ${fee.receiptNumber ? `<p><strong>Receipt Number:</strong> ${fee.receiptNumber}</p>` : ''}
        </div>

        <div class="signatures">
          <div class="signature">
            <div class="signature-line">Cash Manager</div>
          </div>
          <div class="signature">
            <div class="signature-line">Class Teacher</div>
          </div>
          <div class="signature">
            <div class="signature-line">Principal</div>
          </div>
        </div>
      </body>
      </html>
    `;

    // Generate PDF
    const browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--no-first-run',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding'
      ]
    });
    const page = await browser.newPage();
    await page.setContent(htmlTemplate, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      width: '400px',
      height: '600px',
      printBackground: true,
      margin: { top: '10px', right: '10px', bottom: '10px', left: '10px' },
      preferCSSPageSize: true
    });
    await browser.close();

    // Send PDF as response
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=receipt-${fee.invoiceNumber}.pdf`);
    res.setHeader('Cache-Control', 'no-cache');
    res.send(Buffer.from(pdfBuffer));
  } catch (error) {
    console.error('Error generating receipt:', error);
    res.status(500).json({ error: 'Failed to generate receipt' });
  }
});

// Helper function to convert number to words with improved readability, performance, and error handling
function numberToWords(num) {
  // Input validation and error handling
  if (typeof num !== 'number' || isNaN(num) || !isFinite(num)) {
    throw new Error('Input must be a valid finite number');
  }

  if (num < 0) {
    throw new Error('Negative numbers are not supported');
  }

  if (num > 999999999.99) {
    throw new Error('Number too large (maximum supported: 999,999,999.99)');
  }

  // Constants for better maintainability
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const TEENS = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const SCALE = ['', 'Thousand', 'Million', 'Billion'];

  // Optimized conversion for numbers less than 1000
  function convertHundreds(n) {
    if (n === 0) return '';

    let result = '';

    // Handle hundreds
    if (n >= 100) {
      result += ONES[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }

    // Handle tens and ones
    if (n >= 20) {
      result += TENS[Math.floor(n / 10)] + ' ';
      n %= 10;
    } else if (n >= 10) {
      result += TEENS[n - 10] + ' ';
      return result.trim();
    }

    if (n > 0) {
      result += ONES[n] + ' ';
    }

    return result.trim();
  }

  // Handle zero case
  if (num === 0) return 'Zero';

  let result = '';
  let remaining = Math.floor(num);
  let scaleIndex = 0;

  // Process number in chunks of thousands
  while (remaining > 0) {
    const chunk = remaining % 1000;
    if (chunk > 0) {
      const chunkWords = convertHundreds(chunk);
      result = chunkWords + (SCALE[scaleIndex] ? ' ' + SCALE[scaleIndex] + ' ' : '') + result;
    }
    remaining = Math.floor(remaining / 1000);
    scaleIndex++;
  }

  // Trim and add dollar suffix
  result = result.trim();
  if (result === 'One') {
    result += ' Dollar';
  } else if (result) {
    result += ' Dollars';
  }

  // Handle cents
  const cents = Math.round((num - Math.floor(num)) * 100);
  if (cents > 0) {
    const centsWords = convertHundreds(cents);
    result += ' and ' + centsWords;
    result += (cents === 1) ? ' Cent' : ' Cents';
  }

  return result.trim();
}

module.exports = router;
