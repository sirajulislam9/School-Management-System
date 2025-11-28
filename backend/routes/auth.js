const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Role = require('../models/Role');
const Librarian = require('../models/Librarian');
const TransportAdmin = require('../models/TransportAdmin');
const { auth, requireRole, requireHierarchy } = require('../middleware/auth');
const { generateUniqueLibrarianCode, generateUniqueTransportAdminCode } = require('../utils/idGenerator');

const router = express.Router();

router.post('/register', auth, async (req, res) => {
  const { name, email, password, role } = req.body;
  console.log('Register attempt:', req.body);

  // Only Super Admin can create users
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Only Super Admin can create users' });
  }

  try {
    // Validate role
    if (!['admin', 'academic_manager', 'librarian', 'transport admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified' });
    }

    // Find the role by name
    const roleDoc = await Role.findOne({ name: role });
    if (!roleDoc) {
      return res.status(400).json({ error: 'Role not found' });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: roleDoc._id
    });
    await user.save();

    // Create corresponding records for librarian and transport admin roles
    let generatedCode = null;
    if (role === 'librarian') {
      const librarianCode = await generateUniqueLibrarianCode();
      const librarian = new Librarian({
        user: user._id,
        librarianCode,
        name,
        email,
        contactNumber: req.body.contactNumber || ''
      });
      await librarian.save();
      generatedCode = librarianCode;
    } else if (role === 'transport admin') {
      const transportAdminCode = await generateUniqueTransportAdminCode();
      const transportAdmin = new TransportAdmin({
        user: user._id,
        transportAdminCode,
        name,
        email,
        contactNumber: req.body.contactNumber || ''
      });
      await transportAdmin.save();
      generatedCode = transportAdminCode;
    }

    const populatedUser = await User.findById(user._id).populate('role');
    const response = {
      message: 'User created successfully',
      user: {
        _id: populatedUser._id,
        name: populatedUser.name,
        email: populatedUser.email,
        role: populatedUser.role.name,
        createdAt: populatedUser.createdAt
      }
    };

    // Include generated code in response if applicable
    if (generatedCode) {
      response.generatedCode = generatedCode;
      response.user.generatedCode = generatedCode;
    }

    res.status(201).json(response);
  } catch (err) {
    console.log('Register error:', err);
    res.status(400).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password, studentId, teacherId, parentId, librarianCode, transportAdminCode } = req.body;
  console.log('Backend: Login attempt received:', { email, studentId, teacherId, parentId, librarianCode, hasPassword: !!password }); // Debug log

  // Validate that password is provided
  if (!password) {
    console.log('Backend: Password not provided');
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
    } else if (librarianCode) {
      // If librarianCode is provided, find user by librarian code
      const Librarian = require('../models/Librarian');
      const librarian = await Librarian.findOne({ librarianCode });
      console.log('Librarian lookup result:', librarian); // Debug log
      if (librarian) {
        user = await User.findById(librarian.user);
        console.log('User found by librarian code:', user ? user._id : 'not found'); // Debug log
      }
    } else if (transportAdminCode) {
      // If transportAdminCode is provided, find user by transport admin code
      const TransportAdmin = require('../models/TransportAdmin');
      const transportAdmin = await TransportAdmin.findOne({ transportAdminCode });
      console.log('Transport Admin lookup result:', transportAdmin); // Debug log
      if (transportAdmin) {
        user = await User.findById(transportAdmin.user);
        console.log('User found by transport admin code:', user ? user._id : 'not found'); // Debug log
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
      console.log('Backend: No user found for provided credentials'); // Debug log
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    console.log('Backend: User found, checking password');
    const passwordMatch = await bcrypt.compare(password, user.password);
    console.log('Backend: Password match result:', passwordMatch); // Debug log

    if (!passwordMatch) {
      console.log('Backend: Password does not match'); // Debug log
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    console.log('Backend: Authentication successful, generating token');

    // Get role name for response with populate
    const populatedUser = await User.findById(user._id).populate('role');
    const roleName = populatedUser.role ? populatedUser.role.name : 'Unknown';

    // Include ID in response and token if it's a student or teacher
    let responseData = { user: { _id: user._id, name: user.name, role: roleName } };
    let tokenPayload = { id: user._id, role: roleName, name: user.name };

    if (roleName.toLowerCase() === 'student') {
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
    } else if (roleName.toLowerCase() === 'teacher') {
      const Teacher = require('../models/Teacher');
      const teacher = await Teacher.findOne({ user: user._id });
      if (teacher) {
        responseData.user.teacherId = teacher.teacherId;
        tokenPayload.teacherId = teacher.teacherId;
      }
    } else if (roleName.toLowerCase() === 'parent') {
      const Parent = require('../models/Parent');
      const parent = await Parent.findOne({ user: user._id });
      if (parent) {
        responseData.user.parentId = parent._id;
        responseData.user.children = parent.children;
        tokenPayload.parentId = parent._id;
        tokenPayload.children = parent.children;
      }
    } else if (roleName.toLowerCase() === 'librarian') {
      const Librarian = require('../models/Librarian');
      const librarian = await Librarian.findOne({ user: user._id });
      if (librarian) {
        responseData.user.librarianCode = librarian.librarianCode;
        tokenPayload.librarianCode = librarian.librarianCode;
      }
    } else if (roleName.toLowerCase() === 'transport admin') {
      const TransportAdmin = require('../models/TransportAdmin');
      const transportAdmin = await TransportAdmin.findOne({ user: user._id });
      if (transportAdmin) {
        responseData.user.transportAdminCode = transportAdmin.transportAdminCode;
        tokenPayload.transportAdminCode = transportAdmin.transportAdminCode;
      }
    }

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET);
    responseData.token = token;

    console.log('Backend: Login successful, sending response');
    res.json(responseData);
  } catch (err) {
    console.error('Backend: Login error:', err);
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
    const user = await User.findById(req.user.id).select('-password').populate('role');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    // Include role name in response
    const userResponse = user.toObject();
    userResponse.role = user.role ? user.role.name : 'Unknown';
    res.json(userResponse);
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

// Role management routes (Super Admin only)
router.get('/roles', auth, requireHierarchy(100), async (req, res) => {
  try {
    const roles = await Role.find().populate('permissions');
    res.json(roles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/roles', auth, requireHierarchy(100), async (req, res) => {
  try {
    const { name, description, permissions, hierarchy } = req.body;
    const role = new Role({ name, description, permissions, hierarchy });
    await role.save();
    res.status(201).json(role);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// User role management (Super Admin and high-level admins)
router.put('/users/:id/role', auth, requireHierarchy(80), async (req, res) => {
  try {
    const { roleName } = req.body;
    const role = await Role.findOne({ name: roleName });
    if (!role) {
      return res.status(400).json({ error: 'Role not found' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: role._id },
      { new: true }
    ).populate('role');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all users with roles (for role management)
router.get('/users', auth, async (req, res) => {
  // Only Super Admin can view all users
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Only Super Admin can view users' });
  }
  try {
    const users = await User.find()
      .select('-password')
      .populate('role')
      .populate('additionalPermissions')
      .populate('deniedPermissions');

    // Transform role to role name for frontend compatibility and add secret codes
    const transformedUsers = await Promise.all(users.map(async (user) => {
      const userObj = user.toObject();
      userObj.role = user.role ? user.role.name : 'Unknown';

      // Add secret codes for Librarian and Transport Admin roles
      if (userObj.role === 'librarian') {
        const librarian = await Librarian.findOne({ user: user._id });
        if (librarian) {
          userObj.secretCode = librarian.librarianCode;
        }
      } else if (userObj.role === 'transport admin') {
        const transportAdmin = await TransportAdmin.findOne({ user: user._id });
        if (transportAdmin) {
          userObj.secretCode = transportAdmin.transportAdminCode;
        }
      }

      return userObj;
    }));

    res.json(transformedUsers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all admin users (for role management)
router.get('/users/admins', auth, requireHierarchy(80), async (req, res) => {
  try {
    const adminRoles = await Role.find({
      name: { $in: ['Super Admin', 'Admin', 'Librarian', 'Driver', 'Accountant', 'Transport Admin'] }
    });

    const adminRoleIds = adminRoles.map(role => role._id);

    const admins = await User.find({
      role: { $in: adminRoleIds }
    })
      .select('-password')
      .populate('role');

    res.json(admins);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete user (Super Admin only)
router.delete('/users/:id', auth, async (req, res) => {
  // Only Super Admin can delete users
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ error: 'Only Super Admin can delete users' });
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prevent deleting Super Admin users
    const userRole = await Role.findById(user.role);
    if (userRole && userRole.name === 'Super Admin') {
      return res.status(403).json({ error: 'Cannot delete Super Admin users' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create admin user (Super Admin only) - DEPRECATED: Use /register instead
router.post('/users/admins', auth, requireHierarchy(100), async (req, res) => {
  try {
    const { name, email, password, role, phone, address } = req.body;

    // Check if role exists
    const roleDoc = await Role.findById(role);
    if (!roleDoc) {
      return res.status(400).json({ error: 'Role not found' });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: role,
      phone,
      address
    });

    await user.save();

    const populatedUser = await User.findById(user._id).populate('role');
    res.status(201).json(populatedUser);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all permissions (for role management)
router.get('/permissions', auth, requireHierarchy(80), async (req, res) => {
  try {
    const Permission = require('../models/Permission');
    const permissions = await Permission.find();
    res.json(permissions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create permission (Super Admin only)
router.post('/permissions', auth, requireHierarchy(100), async (req, res) => {
  try {
    const Permission = require('../models/Permission');
    const { name, description, resource, action } = req.body;
    const permission = new Permission({ name, description, resource, action });
    await permission.save();
    res.status(201).json(permission);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
