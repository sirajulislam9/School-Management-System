const mongoose = require('mongoose');
const User = require('./models/User');
const Role = require('./models/Role');

async function updateAdminRole() {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal';
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Find the Super Admin role
    const adminRole = await Role.findOne({ name: 'Super Admin' });
    if (!adminRole) {
      console.log('❌ Super Admin role not found. Please run create-roles-permissions.js first.');
      return;
    }

    // Update admin user
    const admin = await User.findOneAndUpdate(
      { email: 'admin@school.com' },
      { role: adminRole._id },
      { new: true }
    );

    if (admin) {
      console.log('✅ Admin user role updated successfully!');
      console.log('📧 Email: admin@school.com');
      console.log('👑 Role: Super Admin');
    } else {
      console.log('❌ Admin user not found');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

updateAdminRole();