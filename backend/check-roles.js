const mongoose = require('mongoose');
const Role = require('./models/Role');

async function checkRoles() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal');
    console.log('Connected to MongoDB');

    // Find all roles
    const roles = await Role.find();
    console.log('Found roles:', roles.length);

    roles.forEach((role, index) => {
      console.log(`\nRole ${index + 1}: ${role.name}`);
      console.log('Description:', role.description);
      console.log('Hierarchy:', role.hierarchy);
      console.log('Permission IDs:', role.permissions.map(p => p.toString()).join(', '));
      console.log('Number of permissions:', role.permissions.length);
    });

  } catch (error) {
    console.error('Error checking roles:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

module.exports = checkRoles;

// Run if called directly
if (require.main === module) {
  require('dotenv').config();
  checkRoles();
}