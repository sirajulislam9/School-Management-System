const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Role = require('./models/Role');
const Permission = require('./models/Permission');

async function checkAdmin() {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal';
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to database');

    const adminUser = await User.findOne({ email: 'admin@school.com' }).populate('role');
    console.log('Admin User:', JSON.stringify(adminUser, null, 2));

    if (adminUser) {
      const role = await Role.findById(adminUser.role).populate('permissions');
      console.log('Admin Role:', JSON.stringify(role, null, 2));

      const permissions = await Permission.find({ _id: { $in: role.permissions } });
      console.log('Admin Permissions:', JSON.stringify(permissions, null, 2));
    } else {
      console.log('Admin user not found');
    }

    process.exit();
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkAdmin();