const express = require('express');
const { auth, requirePermission } = require('../middleware/auth');
const Book = require('../models/Book');
const Borrowing = require('../models/Borrowing');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'book-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only image files are allowed.'), false);
    }
  }
});

// GET all books (public route for browsing)
router.get('/', async (req, res) => {
  try {
    const { search, genre, available } = req.query;
    let query = { isActive: true };

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
        { isbn: { $regex: search, $options: 'i' } }
      ];
    }

    if (genre) {
      query.genre = genre;
    }

    if (available === 'true') {
      query.availableCopies = { $gt: 0 };
    }

    const books = await Book.find(query).sort({ title: 1 });
    res.json(books);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all books for admin/librarian management
router.get('/admin', auth, requirePermission('books', 'read'), async (req, res) => {
  try {
    const books = await Book.find().sort({ createdAt: -1 });
    res.json(books);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single book by ID
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json(book);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new book (admin/librarian only)
router.post('/', auth, requirePermission('books', 'create'), upload.single('coverImage'), async (req, res) => {
  const {
    title,
    author,
    isbn,
    genre,
    publisher,
    publicationYear,
    description,
    totalCopies,
    location
  } = req.body;

  try {
    // Check if ISBN already exists
    const existingBook = await Book.findOne({ isbn });
    if (existingBook) {
      return res.status(400).json({ error: 'A book with this ISBN already exists.' });
    }

    // Handle file upload
    const coverImage = req.file ? {
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: req.file.path
    } : null;

    const newBook = new Book({
      title,
      author,
      isbn,
      genre,
      publisher,
      publicationYear: publicationYear ? parseInt(publicationYear) : null,
      description,
      totalCopies: parseInt(totalCopies) || 1,
      availableCopies: parseInt(totalCopies) || 1,
      location,
      coverImage,
      isActive: true
    });

    await newBook.save();
    res.status(201).json(newBook);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update book (admin/librarian only)
router.put('/:id', auth, requirePermission('books', 'update'), upload.single('coverImage'), async (req, res) => {
  const {
    title,
    author,
    isbn,
    genre,
    publisher,
    publicationYear,
    description,
    totalCopies,
    location,
    isActive
  } = req.body;

  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    // Check ISBN uniqueness if changed
    if (isbn && isbn !== book.isbn) {
      const existingBook = await Book.findOne({ isbn });
      if (existingBook) {
        return res.status(400).json({ error: 'A book with this ISBN already exists.' });
      }
    }

    // Handle cover image update
    if (req.file) {
      // Delete old image if exists
      if (book.coverImage && book.coverImage.filename) {
        const oldPath = path.join(uploadsDir, book.coverImage.filename);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      book.coverImage = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path
      };
    }

    // Update fields
    book.title = title || book.title;
    book.author = author || book.author;
    book.isbn = isbn || book.isbn;
    book.genre = genre || book.genre;
    book.publisher = publisher || book.publisher;
    book.publicationYear = publicationYear ? parseInt(publicationYear) : book.publicationYear;
    book.description = description || book.description;
    book.location = location || book.location;
    book.isActive = isActive !== undefined ? (isActive === 'true' || isActive === true) : book.isActive;

    // Handle total copies change
    if (totalCopies !== undefined) {
      const newTotal = parseInt(totalCopies);
      const difference = newTotal - book.totalCopies;
      book.totalCopies = newTotal;
      book.availableCopies = Math.max(0, book.availableCopies + difference);
    }

    await book.save();
    res.json(book);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete book (admin only - careful with this)
router.delete('/:id', auth, requirePermission('books', 'delete'), async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    // Check if book is currently borrowed
    const activeBorrowings = await Borrowing.find({
      book: req.params.id,
      status: { $in: ['borrowed', 'overdue'] }
    });

    if (activeBorrowings.length > 0) {
      return res.status(400).json({
        error: 'Cannot delete book that is currently borrowed. Please wait for all copies to be returned.'
      });
    }

    // Delete cover image if exists
    if (book.coverImage && book.coverImage.filename) {
      const imagePath = path.join(uploadsDir, book.coverImage.filename);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await Book.findByIdAndDelete(req.params.id);
    res.json({ message: 'Book deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get book genres (for dropdowns)
router.get('/meta/genres', async (req, res) => {
  try {
    const genres = await Book.distinct('genre', { isActive: true });
    res.json(genres.sort());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;