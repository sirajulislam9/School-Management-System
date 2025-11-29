const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const Transport = require('../models/Transport');
const Driver = require('../models/Driver');
const TransportAssignment = require('../models/TransportAssignment');
const TransportAdmin = require('../models/TransportAdmin');
const User = require('../models/User');
const Role = require('../models/Role');
const bcrypt = require('bcryptjs');

const router = express.Router();

// Get all transports
router.get('/', auth, async (req, res) => {
  try {
    const transports = await Transport.find()
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });
    res.json(transports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create transport
router.post('/', auth, async (req, res) => {
  try {
    const { type, registrationNumber, model, capacity, color, description } = req.body;

    const transport = new Transport({
      type,
      registrationNumber,
      model,
      capacity,
      color,
      description,
      createdBy: req.user.id
    });

    await transport.save();
    await transport.populate('createdBy', 'name');

    res.status(201).json(transport);
  } catch (err) {
    if (err.code === 11000) {
      res.status(400).json({ error: 'Registration number already exists' });
    } else {
      res.status(400).json({ error: err.message });
    }
  }
});

// Update transport
router.put('/:id', auth, async (req, res) => {
  try {
    const { type, registrationNumber, model, capacity, color, description, status } = req.body;

    const transport = await Transport.findByIdAndUpdate(
      req.params.id,
      {
        type,
        registrationNumber,
        model,
        capacity,
        color,
        description,
        status
      },
      { new: true }
    ).populate('createdBy', 'name');

    if (!transport) {
      return res.status(404).json({ error: 'Transport not found' });
    }

    res.json(transport);
  } catch (err) {
    if (err.code === 11000) {
      res.status(400).json({ error: 'Registration number already exists' });
    } else {
      res.status(400).json({ error: err.message });
    }
  }
});

// Delete transport
router.delete('/:id', auth, async (req, res) => {
  try {
    // Check if transport has active assignments
    const activeAssignments = await TransportAssignment.find({
      transport: req.params.id,
      status: { $in: ['scheduled', 'in_progress'] }
    });

    if (activeAssignments.length > 0) {
      return res.status(400).json({ error: 'Cannot delete transport with active assignments' });
    }

    const transport = await Transport.findByIdAndDelete(req.params.id);
    if (!transport) {
      return res.status(404).json({ error: 'Transport not found' });
    }

    res.json({ message: 'Transport deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all drivers
router.get('/drivers', auth, async (req, res) => {
  try {
    const drivers = await Driver.find()
      .populate('user', 'name email')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });
    res.json(drivers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create driver
router.post('/drivers', auth, async (req, res) => {
  try {
    const { name, licenseNumber, licenseExpiry, phone, address, experience, emergencyContact } = req.body;

    // Create user account for driver
    const driverRole = await Role.findOne({ name: 'Driver' });
    if (!driverRole) {
      return res.status(400).json({ error: 'Driver role not found' });
    }

    // Generate a default password
    const defaultPassword = 'driver123';
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    const user = new User({
      name,
      email: `${licenseNumber}@driver.school`, // Temporary email
      password: hashedPassword,
      role: driverRole._id
    });

    await user.save();

    const driver = new Driver({
      user: user._id,
      driverCode: Driver.generateDriverCode(),
      name,
      licenseNumber,
      licenseExpiry,
      phone,
      address,
      experience,
      emergencyContact,
      createdBy: req.user.id
    });

    await driver.save();
    await driver.populate('user', 'name email');
    await driver.populate('createdBy', 'name');

    res.status(201).json({
      ...driver.toObject(),
      defaultPassword
    });
  } catch (err) {
    if (err.code === 11000) {
      res.status(400).json({ error: 'License number already exists' });
    } else {
      res.status(400).json({ error: err.message });
    }
  }
});

// Update driver
router.put('/drivers/:id', auth, async (req, res) => {
  try {
    const { name, licenseNumber, licenseExpiry, phone, address, experience, status, emergencyContact } = req.body;

    const driver = await Driver.findByIdAndUpdate(
      req.params.id,
      {
        name,
        licenseNumber,
        licenseExpiry,
        phone,
        address,
        experience,
        status,
        emergencyContact
      },
      { new: true }
    ).populate('user', 'name email').populate('createdBy', 'name');

    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    res.json(driver);
  } catch (err) {
    if (err.code === 11000) {
      res.status(400).json({ error: 'License number already exists' });
    } else {
      res.status(400).json({ error: err.message });
    }
  }
});

// Delete driver
router.delete('/drivers/:id', auth, async (req, res) => {
  try {
    // Check if driver has active assignments
    const activeAssignments = await TransportAssignment.find({
      driver: req.params.id,
      status: { $in: ['scheduled', 'in_progress'] }
    });

    if (activeAssignments.length > 0) {
      return res.status(400).json({ error: 'Cannot delete driver with active assignments' });
    }

    const driver = await Driver.findById(req.params.id);
    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    // Delete associated user
    await User.findByIdAndDelete(driver.user);

    await Driver.findByIdAndDelete(req.params.id);
    res.json({ message: 'Driver deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all transport assignments
router.get('/assignments', auth, async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;
    let query = {};

    if (startDate && endDate) {
      query.$or = [
        { startDate: { $lte: new Date(endDate) }, endDate: { $gte: new Date(startDate) } }
      ];
    } else if (startDate) {
      query.endDate = { $gte: new Date(startDate) };
    } else if (endDate) {
      query.startDate = { $lte: new Date(endDate) };
    }

    if (status) {
      query.status = status;
    }

    const assignments = await TransportAssignment.find(query)
      .populate('transport', 'type registrationNumber model capacity')
      .populate('driver', 'name driverCode phone')
      .populate('passengers', 'name')
      .populate('createdBy', 'name')
      .sort({ startDate: 1, startTime: 1 });

    // Handle backward compatibility
    const processedAssignments = assignments.map(assignment => {
      const assignmentObj = assignment.toObject();
      // If routes array is empty but route exists, populate routes
      if ((!assignmentObj.routes || assignmentObj.routes.length === 0) && assignmentObj.route) {
        assignmentObj.routes = [assignmentObj.route];
      }
      // If startDate/endDate don't exist but date exists, set them
      if (!assignmentObj.startDate && assignmentObj.date) {
        assignmentObj.startDate = assignmentObj.date;
        assignmentObj.endDate = assignmentObj.date;
      }
      return assignmentObj;
    });

    res.json(processedAssignments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create transport assignment
router.post('/assignments', auth, async (req, res) => {
  try {
    const { transport, driver, startDate, endDate, startTime, endTime, routes, purpose, passengers, notes } = req.body;

    const assignment = new TransportAssignment({
      transport,
      driver,
      startDate,
      endDate,
      startTime,
      endTime,
      routes,
      purpose,
      passengers,
      notes,
      createdBy: req.user.id
    });

    await assignment.save();
    await assignment.populate('transport', 'type registrationNumber model capacity');
    await assignment.populate('driver', 'name driverCode phone');
    await assignment.populate('passengers', 'name');
    await assignment.populate('createdBy', 'name');

    // Handle backward compatibility
    const assignmentObj = assignment.toObject();
    if ((!assignmentObj.routes || assignmentObj.routes.length === 0) && assignmentObj.route) {
      assignmentObj.routes = [assignmentObj.route];
    }
    if (!assignmentObj.startDate && assignmentObj.date) {
      assignmentObj.startDate = assignmentObj.date;
      assignmentObj.endDate = assignmentObj.date;
    }

    res.status(201).json(assignmentObj);
  } catch (err) {
    if (err.code === 11000) {
      res.status(400).json({ error: 'Driver already assigned to this transport during this date range' });
    } else {
      res.status(400).json({ error: err.message });
    }
  }
});

// Update transport assignment
router.put('/assignments/:id', auth, async (req, res) => {
  try {
    const { startDate, endDate, startTime, endTime, routes, purpose, passengers, status, notes } = req.body;

    const assignment = await TransportAssignment.findByIdAndUpdate(
      req.params.id,
      {
        startDate,
        endDate,
        startTime,
        endTime,
        routes,
        purpose,
        passengers,
        status,
        notes
      },
      { new: true }
    ).populate('transport', 'type registrationNumber model capacity')
     .populate('driver', 'name driverCode phone')
     .populate('passengers', 'name')
     .populate('createdBy', 'name');

    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    // Handle backward compatibility
    const assignmentObj = assignment.toObject();
    if ((!assignmentObj.routes || assignmentObj.routes.length === 0) && assignmentObj.route) {
      assignmentObj.routes = [assignmentObj.route];
    }
    if (!assignmentObj.startDate && assignmentObj.date) {
      assignmentObj.startDate = assignmentObj.date;
      assignmentObj.endDate = assignmentObj.date;
    }

    res.json(assignmentObj);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete transport assignment
router.delete('/assignments/:id', auth, async (req, res) => {
  try {
    const assignment = await TransportAssignment.findByIdAndDelete(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    res.json({ message: 'Assignment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get transport admins
router.get('/admins', auth, async (req, res) => {
  try {
    const transportAdmins = await TransportAdmin.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(transportAdmins);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create transport admin
router.post('/admins', auth, async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;

    // Only Super Admin can create transport admins
    if (req.user.role !== 'Super Admin') {
      return res.status(403).json({ error: 'Only Super Admin can create transport admins' });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Find Transport Admin role
    const transportAdminRole = await Role.findOne({ name: 'transport admin' });
    if (!transportAdminRole) {
      return res.status(400).json({ error: 'Transport Admin role not found' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: transportAdminRole._id,
      phone,
      address
    });

    await user.save();

    // Create transport admin
    const transportAdmin = new TransportAdmin({
      user: user._id,
      transportAdminCode: TransportAdmin.generateTransportAdminCode(),
      name,
      contactNumber: phone,
      email,
      createdBy: req.user.id
    });

    await transportAdmin.save();
    await transportAdmin.populate('user', 'name email');

    res.status(201).json({
      ...transportAdmin.toObject(),
      password // Return plain password for admin reference
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete transport admin
router.delete('/admins/:id', auth, async (req, res) => {
  try {
    // Only Super Admin can delete transport admins
    if (req.user.role !== 'Super Admin') {
      return res.status(403).json({ error: 'Only Super Admin can delete transport admins' });
    }

    const transportAdmin = await TransportAdmin.findById(req.params.id);
    if (!transportAdmin) {
      return res.status(404).json({ error: 'Transport admin not found' });
    }

    // Delete associated user
    await User.findByIdAndDelete(transportAdmin.user);

    await TransportAdmin.findByIdAndDelete(req.params.id);
    res.json({ message: 'Transport admin deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;