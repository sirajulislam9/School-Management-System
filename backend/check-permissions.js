const mongoose = require('mongoose');
const Permission = require('./models/Permission');

async function checkPermissions() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal');
    console.log('Connected to MongoDB');

    // Find all permissions
    const permissions = await Permission.find();
    console.log('Found permissions:', permissions.length);

    permissions.forEach((perm, index) => {
      console.log(`${index + 1}. ${perm._id}: ${perm.name} (${perm.resource}.${perm.action})`);
    });

    // Check specific permission IDs for librarian role
    const librarianPermIds = ['68f07a7923977175976fa61b', '68f07a7a23977175976fa627'];
    console.log('\nLibrarian role permissions:');
    librarianPermIds.forEach(id => {
      const perm = permissions.find(p => p._id.toString() === id);
      if (perm) {
        console.log(`${id}: ${perm.name}`);
      } else {
        console.log(`${id}: NOT FOUND`);
      }
    });

  } catch (error) {
    console.error('Error checking permissions:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

module.exports = checkPermissions;

// Run if called directly
if (require.main === module) {
  require('dotenv').config();
  checkPermissions();
}