const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  console.log('Register attempt:', req.body);
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashedPassword, role });
    await user.save();
    res.status(201).json({ message: 'User registered' });
  } catch (err) {
    console.log('Register error:', err);
    res.status(400).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password, studentId, teacherId, parentId } = req.body;
  console.log('Login attempt:', { email, studentId, teacherId, parentId }); // Debug log

  // Validate that password is provided
  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  try {
    let user;

    // If studentId is provided, find user by student ID
    if (studentId) {
      const Student = require('../models/Student');
      const student = await Student.findOne({ studentId });
      console.log('Student lookup result:', student); // Debug log
      if (student) {
        user = await User.findById(student.user);
        console.log('User found by student ID:', user ? user._id : 'not found'); // Debug log
      }
    } else if (teacherId) {
      // If teacherId is provided, find user by teacher ID
      const Teacher = require('../models/Teacher');
      const teacher = await Teacher.findOne({ teacherId });
      console.log('Teacher lookup result:', teacher); // Debug log
      if (teacher) {
        user = await User.findById(teacher.user);
        console.log('User found by teacher ID:', user ? user._id : 'not found'); // Debug log
      }
    } else if (parentId) {
      // If parentId is provided, find user by parent ID
      const Parent = require('../models/Parent');
      const parent = await Parent.findOne({ parentId });
      console.log('Parent lookup result:', parent); // Debug log
      if (parent) {
        user = await User.findById(parent.user);
        console.log('User found by parent ID:', user ? user._id : 'not found'); // Debug log
      }
    } else if (req.body.role === 'parent') {
      // Parent login - find by email only
      user = await User.findOne({ email, role: 'parent' });
      console.log('Parent login - user found:', user ? user._id : 'not found'); // Debug log
    } else {
      // Otherwise, find by email
      user = await User.findOne({ email });
      console.log('User found by email:', user ? user._id : 'not found'); // Debug log
    }

    if (!user) {
      console.log('No user found'); // Debug log
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    console.log('Password match:', passwordMatch); // Debug log

    if (!passwordMatch) {
      console.log('Password does not match'); // Debug log
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Include ID in response and token if it's a student or teacher
    let responseData = { user: { _id: user._id, name: user.name, role: user.role } };
    let tokenPayload = { id: user._id, role: user.role, name: user.name };

    if (user.role === 'student') {
      const Student = require('../models/Student');
      const student = await Student.findOne({ user: user._id });
      if (student) {
        responseData.user.studentId = student.studentId;
        responseData.user.class = student.class;
        responseData.user.rollNumber = student.rollNumber;
        tokenPayload.studentId = student.studentId;
        tokenPayload.class = student.class;
        tokenPayload.rollNumber = student.rollNumber;
      }
    } else if (user.role === 'teacher') {
      const Teacher = require('../models/Teacher');
      const teacher = await Teacher.findOne({ user: user._id });
      if (teacher) {
        responseData.user.teacherId = teacher.teacherId;
        tokenPayload.teacherId = teacher.teacherId;
      }
    } else if (user.role === 'parent') {
      const Parent = require('../models/Parent');
      const parent = await Parent.findOne({ user: user._id });
      if (parent) {
        responseData.user.parentId = parent._id;
        responseData.user.children = parent.children;
        tokenPayload.parentId = parent._id;
        tokenPayload.children = parent.children;
      }
    }

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET);
    responseData.token = token;

    res.json(responseData);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/forgot-password', async (req, res) => {
  const { email, studentId, teacherId } = req.body;

  try {
    let user;

    if (studentId) {
      // Find user by student ID
      const Student = require('../models/Student');
      const student = await Student.findOne({ studentId });
      if (student) {
        user = await User.findById(student.user);
      }
    } else if (teacherId) {
      // Find user by teacher ID
      const Teacher = require('../models/Teacher');
      const teacher = await Teacher.findOne({ teacherId });
      if (teacher) {
        user = await User.findById(teacher.user);
      }
    } else {
      // Find by email
      user = await User.findOne({ email });
    }

    if (!user) {
      return res.json({ message: 'If an account with that identifier exists, a password reset link has been sent.' });
    }

    // Generate reset token
    const resetToken = jwt.sign(
      { id: user._id, type: 'password_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // In a real application, you would:
    // 1. Save the reset token to the user document
    // 2. Send an email with the reset link
    // For now, we'll just log it
    console.log(`Password reset requested for ${user.email || studentId || teacherId}`);
    console.log(`Reset token: ${resetToken}`);

    res.json({
      message: 'If an account with that identifier exists, a password reset link has been sent.',
      resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Profile management routes
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/profile', auth, async (req, res) => {
  try {
    const { name, phone, address, bio, profileImage } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (address !== undefined) updateData.address = address;
    if (bio !== undefined) updateData.bio = bio;
    if (profileImage !== undefined) updateData.profileImage = profileImage;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;