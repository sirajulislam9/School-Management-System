const mongoose = require('mongoose');
const User = require('./models/User');
const TransportAdmin = require('./models/TransportAdmin');
const Role = require('./models/Role');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createTransportAdmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal');
    console.log('Connected to MongoDB');

    // Find Transport Admin role
    const transportAdminRole = await Role.findOne({ name: 'Transport Admin' });
    if (!transportAdminRole) {
      console.log('Transport Admin role not found. Please run create-roles-permissions.js first');
      return;
    }

    // Check if transport admin already exists
    const existingAdmin = await TransportAdmin.findOne({ transportAdminCode: 'TRA-TEST' });
    if (existingAdmin) {
      console.log('Test transport admin already exists');
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash('transport123', 10);

    // Create user
    const user = new User({
      name: 'Test Transport Admin',
      email: 'transport@pjufm.edu',
      password: hashedPassword,
      role: transportAdminRole._id
    });

    await user.save();
    console.log('User created:', user._id);

    // Create transport admin
    const transportAdmin = new TransportAdmin({
      user: user._id,
      transportAdminCode: 'TRA-TEST',
      name: 'Test Transport Admin',
      email: 'transport@pjufm.edu',
      contactNumber: '+8801234567890',
      department: 'Transport',
      joiningDate: new Date(),
      isActive: true
    });

    await transportAdmin.save();
    console.log('Transport admin created successfully!');
    console.log('Login credentials:');
    console.log('Code: TRA-TEST');
    console.log('Password: transport123');

  } catch (error) {
    console.error('Error creating transport admin:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run if called directly
if (require.main === module) {
  createTransportAdmin();
}

module.exports = createTransportAdmin;