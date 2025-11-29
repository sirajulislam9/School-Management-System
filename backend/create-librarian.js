const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Role = require('./models/Role');
const Librarian = require('./models/Librarian');
const { generateUniqueLibrarianCode } = require('./utils/idGenerator');

async function createLibrarian() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal');
    console.log('Connected to MongoDB');

    // Find the librarian role
    const librarianRole = await Role.findOne({ name: 'librarian' });
    if (!librarianRole) {
      console.error('Librarian role not found. Please run create-roles-permissions.js first.');
      return;
    }

    // Check if librarian user already exists
    const existingUser = await User.findOne({ email: 'librarian@school.com' });
    if (existingUser) {
      console.log('Librarian user already exists');
      return;
    }

    // Generate unique librarian code
    const librarianCode = await generateUniqueLibrarianCode();
    console.log('Generated librarian code:', librarianCode);

    // Hash password
    const hashedPassword = await bcrypt.hash('librarian123', 10);

    // Create user
    const user = new User({
      name: 'School Librarian',
      email: 'librarian@school.com',
      password: hashedPassword,
      role: librarianRole._id
    });

    await user.save();
    console.log('User created:', user._id);

    // Create librarian profile
    const librarian = new Librarian({
      user: user._id,
      librarianCode,
      name: 'School Librarian',
      email: 'librarian@school.com',
      contactNumber: '+880 123 456 7890'
    });

    await librarian.save();
    console.log('Librarian profile created:', librarian._id);

    console.log('Librarian created successfully!');
    console.log('Login credentials:');
    console.log('Email: librarian@school.com');
    console.log('Password: librarian123');
    console.log('Librarian Code:', librarianCode);

  } catch (error) {
    console.error('Error creating librarian:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

module.exports = createLibrarian;

// Run if called directly
if (require.main === module) {
  require('dotenv').config();
  createLibrarian();
}