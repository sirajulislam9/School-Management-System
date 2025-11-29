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

    // Number to words function for PDF
    function numberToWords(num) {
      const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
      const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
      const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];

      function convertLessThanOneThousand(n) {
        if (n === 0) return '';
        let result = '';

        if (n >= 100) {
          result += ones[Math.floor(n / 100)] + ' Hundred ';
          n %= 100;
        }

        if (n >= 20) {
          result += tens[Math.floor(n / 10)] + ' ';
          n %= 10;
        } else if (n >= 10) {
          result += teens[n - 10] + ' ';
          return result.trim();
        }

        if (n > 0) {
          result += ones[n] + ' ';
        }

        return result.trim();
      }

      function convertToWords(n) {
        if (n === 0) return '';

        let result = '';

        // Handle millions
        if (n >= 1000000) {
          result += convertLessThanOneThousand(Math.floor(n / 1000000)) + 'Million ';
          n %= 1000000;
        }

        // Handle thousands
        if (n >= 1000) {
          result += convertLessThanOneThousand(Math.floor(n / 1000)) + 'Thousand ';
          n %= 1000;
        }

        // Handle remaining hundreds, tens, and ones
        result += convertLessThanOneThousand(n);

        return result.trim();
      }

      if (num === 0) return 'Zero';

      let result = '';

      // Handle dollars
      const dollars = Math.floor(num);
      const cents = Math.round((num - dollars) * 100);

      result += convertToWords(dollars);

      if (dollars === 1) {
        result += ' Dollar';
      } else if (dollars > 1) {
        result += ' Dollars';
      }

      if (cents > 0) {
        result += ' and ' + convertToWords(cents);
        if (cents === 1) {
          result += ' Cent';
        } else {
          result += ' Cents';
        }
      }

      return result.trim();
    }

    // HTML template for the receipt
    const htmlTemplate = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Fee Invoice</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');

          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }

          body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
            color: #1f2937;
          }

          .invoice-container {
            max-width: 750px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
            overflow: hidden;
            position: relative;
          }

          .invoice-header {
            background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
            padding: 20px 30px 15px;
            color: white;
            text-align: center;
          }

          .school-logo {
            width: 50px;
            height: 50px;
            background: rgba(255, 255, 255, 0.2);
            border-radius: 12px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 12px;
            font-size: 24px;
          }

          .school-name {
            font-size: 24px;
            font-weight: 800;
            margin-bottom: 6px;
            background: linear-gradient(135deg, #ffffff 0%, #f3f4f6 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
          }

          .invoice-subtitle {
            font-size: 14px;
            opacity: 0.9;
            font-weight: 500;
          }

          .invoice-body {
            padding: 20px 30px;
          }

          .invoice-details-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 20px;
          }

          .detail-section {
            background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
            border: 1px solid #0ea5e9;
            border-radius: 12px;
            padding: 16px;
          }

          .detail-header {
            display: flex;
            align-items: center;
            margin-bottom: 12px;
            font-weight: 700;
            color: #0c4a6e;
            font-size: 14px;
          }

          .detail-icon {
            width: 20px;
            height: 20px;
            background: #0ea5e9;
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 8px;
            font-size: 12px;
            color: white;
          }

          .detail-content {
            font-size: 12px;
            line-height: 1.4;
            color: #374151;
          }

          .detail-content p {
            margin-bottom: 6px;
          }

          .detail-content strong {
            color: #1f2937;
            font-weight: 600;
          }

          .fee-breakdown {
            margin-bottom: 20px;
          }

          .section-title {
            font-size: 16px;
            font-weight: 700;
            color: #1f2937;
            margin-bottom: 12px;
            display: flex;
            align-items: center;
          }

          .section-icon {
            width: 20px;
            height: 20px;
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 8px;
            font-size: 12px;
            color: white;
          }

          .fee-table {
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 4px -1px rgba(0, 0, 0, 0.1);
            border: 1px solid #e5e7eb;
          }

          .fee-table table {
            width: 100%;
            border-collapse: collapse;
          }

          .fee-table thead tr {
            background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
            color: white;
          }

          .fee-table th {
            padding: 10px 12px;
            text-align: left;
            font-weight: 700;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          .fee-table td {
            padding: 10px 12px;
            border-bottom: 1px solid #f3f4f6;
            font-size: 12px;
            color: #374151;
          }

          .fee-table tfoot tr {
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            color: white;
          }

          .fee-table tfoot td {
            padding: 12px;
            font-weight: 800;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }

          .amount-in-words {
            background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
            border: 1px solid #f59e0b;
            border-radius: 12px;
            padding: 16px;
            margin-bottom: 20px;
          }

          .words-header {
            display: flex;
            align-items: center;
            margin-bottom: 8px;
            font-weight: 700;
            color: #92400e;
            font-size: 14px;
          }

          .words-icon {
            width: 20px;
            height: 20px;
            background: #f59e0b;
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 8px;
            font-size: 12px;
            color: white;
          }

          .words-text {
            font-size: 14px;
            color: #78350f;
            font-style: italic;
            line-height: 1.4;
          }

          .status-badge {
            text-align: center;
            margin-bottom: 20px;
          }

          .status-text {
            display: inline-block;
            padding: 8px 24px;
            border-radius: 25px;
            font-weight: 800;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 1px;
            ${fee.status === 'paid'
              ? 'background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; border: 2px solid #047857;'
              : fee.status === 'pending'
              ? 'background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; border: 2px solid #92400e;'
              : 'background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; border: 2px solid #b91c1c;'
            }
          }

          .signatures-section {
            border-top: 2px solid #e5e7eb;
            padding-top: 20px;
            margin-top: 20px;
          }

          .signatures-title {
            font-size: 16px;
            font-weight: 700;
            color: #1f2937;
            text-align: center;
            margin-bottom: 16px;
          }

          .signatures-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
          }

          .signature-item {
            text-align: center;
          }

          .signature-line {
            border-top: 2px solid #374151;
            width: 100px;
            margin: 6px auto 8px;
            position: relative;
          }

          .signature-label {
            font-size: 12px;
            font-weight: 600;
            color: #374151;
            margin-bottom: 2px;
          }

          .signature-role {
            font-size: 10px;
            color: #6b7280;
            font-style: italic;
          }

          .invoice-footer {
            background: #f9fafb;
            padding: 16px 30px;
            border-top: 2px solid #e5e7eb;
            text-align: center;
          }

          .footer-text {
            font-size: 10px;
            color: #6b7280;
            line-height: 1.4;
          }

          .footer-text strong {
            color: #374151;
          }

          ${fee.status === 'paid' ? `
          .paid-stamp {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(12deg);
            opacity: 0.08;
            pointer-events: none;
            z-index: 10;
            font-size: 120px;
            font-weight: 900;
            color: #10b981;
            border: 12px solid #10b981;
            border-radius: 24px;
            padding: 20px 40px;
            background: rgba(16, 185, 129, 0.05);
            text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.1);
          }
          ` : ''}
        </style>
      </head>
      <body>
        <div class="invoice-container">
          ${fee.status === 'paid' ? '<div class="paid-stamp">PAID</div>' : ''}

          <!-- Invoice Header -->
          <div class="invoice-header">
            <div class="school-logo">🏫</div>
            <h1 class="school-name">SCHOOL MANAGEMENT SYSTEM</h1>
            <p class="invoice-subtitle">Professional Fee Invoice</p>
          </div>

          <!-- Invoice Body -->
          <div class="invoice-body">
            <!-- Invoice Details Grid -->
            <div class="invoice-details-grid">
              <div class="detail-section">
                <div class="detail-header">
                  <div class="detail-icon">📋</div>
                  Invoice Details
                </div>
                <div class="detail-content">
                  <p><strong>Memo No:</strong> <span style="font-family: monospace; color: #3b82f6;">${fee.memoNumber}</span></p>
                  <p><strong>Issue Date:</strong> ${new Date(fee.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}</p>
                  <p><strong>Due Date:</strong> ${fee.payableDate ? new Date(fee.payableDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  }) : 'N/A'}</p>
                </div>
              </div>

              <div class="detail-section">
                <div class="detail-header">
                  <div class="detail-icon">👨‍🎓</div>
                  Student Information
                </div>
                <div class="detail-content">
                  <p><strong>Name:</strong> ${fee.student?.name || 'Unknown Student'}</p>
                  <p><strong>Student ID:</strong> <span style="font-family: monospace; color: #10b981;">${fee.student?.studentId || 'N/A'}</span></p>
                  <p><strong>Class:</strong> ${fee.class?.name || 'N/A'}</p>
                  <p><strong>Roll No:</strong> ${fee.student?.rollNumber || 'N/A'}</p>
                </div>
              </div>
            </div>

            <!-- Fee Breakdown -->
            <div class="fee-breakdown">
              <div class="section-title">
                <div class="section-icon">💰</div>
                Fee Breakdown
              </div>
              <div class="fee-table">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Fee Type</th>
                      <th style="text-align: right;">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${fee.feeItems.map((item, index) => `
                      <tr>
                        <td style="font-weight: 600; color: #6b7280;">${index + 1}</td>
                        <td style="font-weight: 600; text-transform: capitalize;">${item.feeType}</td>
                        <td style="text-align: right; font-weight: 700; color: #059669;">$${item.amount}</td>
                      </tr>
                    `).join('')}
                    ${fee.lateFee && fee.lateFee > 0 ? `
                      <tr style="background: #fef2f2;">
                        <td style="font-weight: 600; color: #6b7280;">${fee.feeItems.length + 1}</td>
                        <td style="font-weight: 600; color: #dc2626;">Late Fee</td>
                        <td style="text-align: right; font-weight: 700; color: #dc2626;">$${fee.lateFee}</td>
                      </tr>
                    ` : ''}
                    ${fee.discount && fee.discount > 0 ? `
                      <tr style="background: #f0fdf4;">
                        <td style="font-weight: 600; color: #6b7280;">${fee.feeItems.length + (fee.lateFee > 0 ? 2 : 1)}</td>
                        <td style="font-weight: 600; color: #16a34a;">Discount</td>
                        <td style="text-align: right; font-weight: 700; color: #16a34a;">-$${fee.discount}</td>
                      </tr>
                    ` : ''}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colspan="2" style="font-weight: 900;">NET TOTAL</td>
                      <td style="text-align: right; font-weight: 900;">$${(() => {
                        let netTotal = fee.totalAmount;
                        if (fee.lateFee) netTotal += fee.lateFee;
                        if (fee.discount) netTotal -= fee.discount;
                        return netTotal.toFixed(2);
                      })()}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <!-- Amount in Words & Status -->
            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px; margin-bottom: 20px;">
              <div>
                <div class="amount-in-words">
                  <div class="words-header">
                    <div class="words-icon">💬</div>
                    Amount in Words
                  </div>
                  <div class="words-text">
                    ${numberToWords((() => {
                      let netTotal = fee.totalAmount;
                      if (fee.lateFee) netTotal += fee.lateFee;
                      if (fee.discount) netTotal -= fee.discount;
                      return netTotal;
                    })())}
                  </div>
                </div>
                ${fee.notes ? `
                  <div class="amount-in-words" style="margin-top: 12px; background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%); border-color: #9ca3af;">
                    <div class="words-header">
                      <div class="words-icon">📝</div>
                      Notes
                    </div>
                    <div class="words-text" style="color: #374151; font-style: normal;">
                      ${fee.notes}
                    </div>
                  </div>
                ` : ''}
              </div>

              <div class="status-badge">
                <div class="status-text">
                  ${fee.status === 'paid' ? '✅ PAID' : fee.status === 'pending' ? '⏳ PENDING' : '🚨 OVERDUE'}
                </div>
              </div>
            </div>

            <!-- Signatures -->
            <div class="signatures-section">
              <div class="signatures-title">Authorized Signatures</div>
              <div class="signatures-grid">
                <div class="signature-item">
                  <div class="signature-label">Cash Manager</div>
                  <div class="signature-line"></div>
                  <div class="signature-role">Finance Department</div>
                </div>
                <div class="signature-item">
                  <div class="signature-label">Class Teacher</div>
                  <div class="signature-line"></div>
                  <div class="signature-role">${fee.class?.name || 'Class'}</div>
                </div>
                <div class="signature-item">
                  <div class="signature-label">Principal</div>
                  <div class="signature-line"></div>
                  <div class="signature-role">School Administration</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Invoice Footer -->
          <div class="invoice-footer">
            <div class="footer-text">
              <p>This is a computer-generated invoice. No signature required.</p>
              <p><strong>Generated on:</strong> ${new Date().toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</p>
            </div>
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
      format: 'A4',
      printBackground: true,
      margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' },
      preferCSSPageSize: false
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
