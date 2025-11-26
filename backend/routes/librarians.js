const express = require('express');
const { auth, requirePermission } = require('../middleware/auth');
const Librarian = require('../models/Librarian');
const User = require('../models/User');
const Role = require('../models/Role');
const bcrypt = require('bcryptjs');

const router = express.Router();

// GET all librarians for admin view
router.get('/admin', auth, requirePermission('librarians', 'read'), async (req, res) => {
  try {
    const librarians = await Librarian.find({ isActive: true })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.json(librarians);
  } catch (err) {
    console.error('Error fetching librarians for admin:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET all librarians (public route)
router.get('/', async (req, res) => {
  try {
    const librarians = await Librarian.find({ isActive: true })
      .populate('user', 'name')
      .select('-librarianCode -contactNumber -email')
      .sort({ createdAt: -1 });

    res.json(librarians);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single librarian by ID
router.get('/:id', async (req, res) => {
  try {
    const librarian = await Librarian.findById(req.params.id)
      .populate('user', 'name email');

    if (!librarian) {
      return res.status(404).json({ error: 'Librarian not found' });
    }

    res.json(librarian);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new librarian (admin only)
router.post('/', auth, requirePermission('librarians', 'create'), async (req, res) => {
  const { name, email, password, contactNumber } = req.body;

  try {
    // Check if a user with this email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'This email address is already in use.' });
    }

    // Find the 'Librarian' role
    const librarianRole = await Role.findOne({ name: 'Librarian' });
    if (!librarianRole) {
      return res.status(400).json({ error: 'Librarian role not configured' });
    }

    // Create user account first
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      role: librarianRole._id
    });
    await newUser.save();

    // Generate unique librarian code
    let librarianCode;
    let isUnique = false;
    while (!isUnique) {
      librarianCode = Librarian.generateLibrarianCode();
      const existing = await Librarian.findOne({ librarianCode });
      if (!existing) {
        isUnique = true;
      }
    }

    const newLibrarian = new Librarian({
      user: newUser._id,
      librarianCode,
      name,
      contactNumber,
      email,
      isActive: true
    });

    await newLibrarian.save();

    res.status(201).json({
      ...newLibrarian.toObject(),
      librarianCode // Include the code in response for admin to send to librarian
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update librarian (admin only)
router.put('/:id', auth, requirePermission('librarians', 'update'), async (req, res) => {
  const { name, email, contactNumber, isActive } = req.body;

  try {
    const librarian = await Librarian.findById(req.params.id);
    if (!librarian) {
      return res.status(404).json({ error: 'Librarian not found' });
    }

    // Update associated User document if name or email changed
    if (name || email) {
      const userUpdate = {};
      if (name) userUpdate.name = name;
      if (email) userUpdate.email = email;
      await User.findByIdAndUpdate(librarian.user, userUpdate);
    }

    // Update librarian fields
    librarian.name = name || librarian.name;
    librarian.email = email || librarian.email;
    librarian.contactNumber = contactNumber || librarian.contactNumber;
    librarian.isActive = isActive !== undefined ? (isActive === 'true' || isActive === true) : librarian.isActive;

    await librarian.save();
    await librarian.populate('user', 'name email');

    res.json(librarian);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete librarian (admin only)
router.delete('/:id', auth, requirePermission('librarians', 'delete'), async (req, res) => {
  try {
    const librarian = await Librarian.findById(req.params.id);
    if (!librarian) {
      return res.status(404).json({ error: 'Librarian not found' });
    }

    // Delete librarian profile
    await Librarian.findByIdAndDelete(req.params.id);

    // Delete associated user account
    await User.findByIdAndDelete(librarian.user);

    res.json({ message: 'Librarian deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;