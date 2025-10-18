const express = require('express');
const router = express.Router();
const Fee = require('../models/Fee');
const User = require('../models/User');
const Class = require('../models/Class');
const { auth } = require('../middleware/auth');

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
      .populate('student', 'name studentId')
      .populate('class', 'name level')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json(fees);
  } catch (error) {
    console.error('Error fetching fees:', error);
    res.status(500).json({ error: 'Failed to fetch fees' });
  }
});

// Create a new fee
router.post('/', auth, async (req, res) => {
  try {
    const { student, class: classId, feeType, amount, dueDate, description, academicYear, semester } = req.body;

    // Validate student exists
    const studentExists = await User.findById(student);
    if (!studentExists) {
      return res.status(400).json({ error: 'Student not found' });
    }

    // Validate class exists
    const classExists = await Class.findById(classId);
    if (!classExists) {
      return res.status(400).json({ error: 'Class not found' });
    }

    const fee = new Fee({
      student,
      class: classId,
      feeType,
      amount,
      dueDate,
      description,
      academicYear,
      semester
    });

    await fee.save();

    const populatedFee = await Fee.findById(fee._id)
      .populate('student', 'name studentId')
      .populate('class', 'name level');

    res.status(201).json(populatedFee);
  } catch (error) {
    console.error('Error creating fee:', error);
    res.status(500).json({ error: 'Failed to create fee' });
  }
});

// Update a fee (including payment)
router.put('/:id', auth, async (req, res) => {
  try {
    const { status, paymentDate, paymentMethod, transactionId, receiptNumber, lateFee, discount, notes } = req.body;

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

    // Update other fields
    if (lateFee !== undefined) fee.lateFee = lateFee;
    if (discount !== undefined) fee.discount = discount;
    if (notes !== undefined) fee.notes = notes;

    await fee.save();

    const updatedFee = await Fee.findById(fee._id)
      .populate('student', 'name studentId')
      .populate('class', 'name level');

    res.json(updatedFee);
  } catch (error) {
    console.error('Error updating fee:', error);
    res.status(500).json({ error: 'Failed to update fee' });
  }
});

// Delete a fee
router.delete('/:id', auth, async (req, res) => {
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

// Bulk create fees for a class
router.post('/bulk', auth, async (req, res) => {
  try {
    const { classId, feeType, amount, dueDate, description, academicYear, semester } = req.body;

    // Get all students in the class
    const classData = await Class.findById(classId);
    if (!classData) {
      return res.status(400).json({ error: 'Class not found' });
    }

    const students = await User.find({ class: classId, role: 'student' });

    const fees = students.map(student => ({
      student: student._id,
      class: classId,
      feeType,
      amount,
      dueDate,
      description,
      academicYear,
      semester
    }));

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

module.exports = router;
