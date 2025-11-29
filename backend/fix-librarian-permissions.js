const mongoose = require('mongoose');
const Role = require('./models/Role');
const Permission = require('./models/Permission');

async function fixLibrarianPermissions() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal');
    console.log('Connected to MongoDB');

    // Find the librarian role
    const librarianRole = await Role.findOne({ name: 'librarian' });
    if (!librarianRole) {
      console.error('Librarian role not found');
      return;
    }

    console.log('Current librarian role permissions:', librarianRole.permissions.length);

    // Define the permissions librarian should have
    const requiredPermissionNames = [
      'books_create', 'books_read', 'books_update', 'books_delete',
      'borrowings_create', 'borrowings_read', 'borrowings_update', 'borrowings_delete',
      'users.read', 'classes.read'
    ];

    // Find the permission documents
    const permissions = await Permission.find({ name: { $in: requiredPermissionNames } });
    console.log('Found permissions:', permissions.length);

    // Update the librarian role with correct permissions
    librarianRole.permissions = permissions.map(p => p._id);
    await librarianRole.save();

    console.log('Updated librarian role with', permissions.length, 'permissions');
    console.log('Permission names:', permissions.map(p => p.name).join(', '));

  } catch (error) {
    console.error('Error fixing librarian permissions:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

module.exports = fixLibrarianPermissions;

// Run if called directly
if (require.main === module) {
  require('dotenv').config();
  fixLibrarianPermissions();
}