const mongoose = require('mongoose');
const Permission = require('./models/Permission');
const Role = require('./models/Role');
require('dotenv').config();

async function createRolesAndPermissions() {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal';
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Define permissions
    const permissions = [
      // User management
      { name: 'users.create', resource: 'users', action: 'create' },
      { name: 'users.read', resource: 'users', action: 'read' },
      { name: 'users.update', resource: 'users', action: 'update' },
      { name: 'users.delete', resource: 'users', action: 'delete' },

      // Class management
      { name: 'classes.create', resource: 'classes', action: 'create' },
      { name: 'classes.read', resource: 'classes', action: 'read' },
      { name: 'classes.update', resource: 'classes', action: 'update' },
      { name: 'classes.delete', resource: 'classes', action: 'delete' },

      // Attendance management
      { name: 'attendance.create', resource: 'attendance', action: 'create' },
      { name: 'attendance.read', resource: 'attendance', action: 'read' },
      { name: 'attendance.update', resource: 'attendance', action: 'update' },
      { name: 'attendance.delete', resource: 'attendance', action: 'delete' },

      // Fee management
      { name: 'fees.create', resource: 'fees', action: 'create' },
      { name: 'fees.read', resource: 'fees', action: 'read' },
      { name: 'fees.update', resource: 'fees', action: 'update' },
      { name: 'fees.delete', resource: 'fees', action: 'delete' },

      // Results management
      { name: 'results.create', resource: 'results', action: 'create' },
      { name: 'results.read', resource: 'results', action: 'read' },
      { name: 'results.update', resource: 'results', action: 'update' },
      { name: 'results.delete', resource: 'results', action: 'delete' },

      // Settings management
      { name: 'settings.read', resource: 'settings', action: 'read' },
      { name: 'settings.update', resource: 'settings', action: 'update' },

      // Analytics
      { name: 'analytics.read', resource: 'analytics', action: 'read' },
    ];

    // Create permissions
    const createdPermissions = [];
    for (const perm of permissions) {
      let permission = await Permission.findOne({ name: perm.name });
      if (!permission) {
        permission = new Permission(perm);
        await permission.save();
        console.log(`Created permission: ${perm.name}`);
      }
      createdPermissions.push(permission);
    }

    // Define roles with their permissions
    const roles = [
      {
        name: 'Super Admin',
        description: 'Full system access',
        hierarchy: 100,
        permissionNames: permissions.map(p => p.name), // All permissions
      },
    ];

    // Create roles
    for (const roleData of roles) {
      let role = await Role.findOne({ name: roleData.name });
      if (!role) {
        const rolePermissions = createdPermissions.filter(p =>
          roleData.permissionNames.includes(p.name)
        );
        role = new Role({
          name: roleData.name,
          description: roleData.description,
          hierarchy: roleData.hierarchy,
          permissions: rolePermissions.map(p => p._id),
        });
        await role.save();
        console.log(`Created role: ${roleData.name}`);
      }
    }

    console.log('Roles and permissions setup completed successfully!');
  } catch (error) {
    console.error('Error creating roles and permissions:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

createRolesAndPermissions();