const express = require('express');
const { auth, requirePermission } = require('../middleware/auth');
const Borrowing = require('../models/Borrowing');
const Book = require('../models/Book');
const Student = require('../models/Student');
const Librarian = require('../models/Librarian');

const router = express.Router();

// GET all borrowings (librarian/admin view)
router.get('/admin', auth, requirePermission('borrowings', 'read'), async (req, res) => {
  try {
    const { status, student, book } = req.query;
    let query = {};

    if (status) query.status = status;
    if (student) query.student = student;
    if (book) query.book = book;

    const borrowings = await Borrowing.find(query)
      .populate('student', 'name studentId class rollNumber')
      .populate('book', 'title author isbn')
      .populate('issuedBy', 'name')
      .populate('returnedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(borrowings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET student's borrowings (for student portal)
router.get('/student/:studentId', auth, async (req, res) => {
  try {
    // Allow student to view their own borrowings, or librarian/admin to view any
    const student = await Student.findOne({ user: req.user.id });
    if (req.user.role !== 'librarian' && req.user.role !== 'admin' && (!student || student._id.toString() !== req.params.studentId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const borrowings = await Borrowing.find({ student: req.params.studentId })
      .populate('book', 'title author isbn genre coverImage')
      .populate('issuedBy', 'name')
      .sort({ borrowDate: -1 });

    res.json(borrowings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET current user's borrowings (for student portal)
router.get('/my', auth, async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.user.id });
    if (!student) {
      return res.status(404).json({ error: 'Student profile not found' });
    }

    const borrowings = await Borrowing.find({ student: student._id })
      .populate('book', 'title author isbn genre coverImage')
      .populate('issuedBy', 'name')
      .sort({ borrowDate: -1 });

    res.json(borrowings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Borrow a book (librarian only)
router.post('/borrow', auth, requirePermission('borrowings', 'create'), async (req, res) => {
  const { studentId, bookId, dueDate, notes } = req.body;

  try {
    // Find student
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Find book
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    // Check if book is available
    if (book.availableCopies <= 0) {
      return res.status(400).json({ error: 'Book is not available for borrowing' });
    }

    // Check if student already has this book borrowed
    const existingBorrowing = await Borrowing.findOne({
      student: studentId,
      book: bookId,
      status: { $in: ['borrowed', 'overdue'] }
    });

    if (existingBorrowing) {
      return res.status(400).json({ error: 'Student already has this book borrowed' });
    }

    // Find librarian
    const librarian = await Librarian.findOne({ user: req.user.id });
    if (!librarian) {
      return res.status(404).json({ error: 'Librarian profile not found' });
    }

    // Create borrowing record
    const borrowing = new Borrowing({
      student: studentId,
      book: bookId,
      dueDate: new Date(dueDate),
      issuedBy: librarian._id,
      status: 'borrowed',
      notes
    });

    await borrowing.save();

    // Update book available copies
    book.availableCopies -= 1;
    await book.save();

    await borrowing.populate('student', 'name studentId class rollNumber');
    await borrowing.populate('book', 'title author isbn');
    await borrowing.populate('issuedBy', 'name');

    res.status(201).json(borrowing);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Return a book (librarian only)
router.put('/return/:id', auth, requirePermission('borrowings', 'update'), async (req, res) => {
  const { notes, fine } = req.body;

  try {
    const borrowing = await Borrowing.findById(req.params.id);
    if (!borrowing) {
      return res.status(404).json({ error: 'Borrowing record not found' });
    }

    if (borrowing.status === 'returned') {
      return res.status(400).json({ error: 'Book is already returned' });
    }

    // Find librarian
    const librarian = await Librarian.findOne({ user: req.user.id });
    if (!librarian) {
      return res.status(404).json({ error: 'Librarian profile not found' });
    }

    // Update borrowing record
    borrowing.returnDate = new Date();
    borrowing.status = 'returned';
    borrowing.returnedBy = librarian._id;
    borrowing.fine = fine || 0;
    borrowing.notes = notes || borrowing.notes;

    await borrowing.save();

    // Update book available copies
    const book = await Book.findById(borrowing.book);
    if (book) {
      book.availableCopies += 1;
      await book.save();
    }

    await borrowing.populate('student', 'name studentId class rollNumber');
    await borrowing.populate('book', 'title author isbn');
    await borrowing.populate('issuedBy', 'name');
    await borrowing.populate('returnedBy', 'name');

    res.json(borrowing);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET overdue books
router.get('/overdue', auth, requirePermission('borrowings', 'read'), async (req, res) => {
  try {
    const overdueBorrowings = await Borrowing.find({
      status: 'borrowed',
      dueDate: { $lt: new Date() }
    })
      .populate('student', 'name studentId class rollNumber contactNumber')
      .populate('book', 'title author isbn')
      .populate('issuedBy', 'name')
      .sort({ dueDate: 1 });

    res.json(overdueBorrowings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update borrowing status (mark as overdue - could be automated)
router.put('/:id/status', auth, requirePermission('borrowings', 'update'), async (req, res) => {
  const { status, notes } = req.body;

  try {
    const borrowing = await Borrowing.findById(req.params.id);
    if (!borrowing) {
      return res.status(404).json({ error: 'Borrowing record not found' });
    }

    borrowing.status = status;
    if (notes) borrowing.notes = notes;

    await borrowing.save();

    await borrowing.populate('student', 'name studentId class rollNumber');
    await borrowing.populate('book', 'title author isbn');
    await borrowing.populate('issuedBy', 'name');

    res.json(borrowing);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;