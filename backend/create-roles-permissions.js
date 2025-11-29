const mongoose = require('mongoose');
const Permission = require('./models/Permission');
const Role = require('./models/Role');

async function createRolesAndPermissions() {
  try {
    // Define permissions
    const permissions = [
      // User management
      { name: 'users.create', resource: 'users', action: 'create' },
      { name: 'users.read', resource: 'users', action: 'read' },
      { name: 'users.update', resource: 'users', action: 'update' },
      { name: 'users.delete', resource: 'users', action: 'delete' },

      // Teacher management
      { name: 'teachers.create', resource: 'teachers', action: 'create' },
      { name: 'teachers.read', resource: 'teachers', action: 'read' },
      { name: 'teachers.update', resource: 'teachers', action: 'update' },
      { name: 'teachers.delete', resource: 'teachers', action: 'delete' },

      // Student management
      { name: 'students.create', resource: 'students', action: 'create' },
      { name: 'students.read', resource: 'students', action: 'read' },
      { name: 'students.update', resource: 'students', action: 'update' },
      { name: 'students.delete', resource: 'students', action: 'delete' },

      // Parent management
      { name: 'parents.create', resource: 'parents', action: 'create' },
      { name: 'parents.read', resource: 'parents', action: 'read' },
      { name: 'parents.update', resource: 'parents', action: 'update' },
      { name: 'parents.delete', resource: 'parents', action: 'delete' },

      // Subject management
      { name: 'subjects.create', resource: 'subjects', action: 'create' },
      { name: 'subjects.read', resource: 'subjects', action: 'read' },
      { name: 'subjects.update', resource: 'subjects', action: 'update' },
      { name: 'subjects.delete', resource: 'subjects', action: 'delete' },

      // Routine management
      { name: 'routines.create', resource: 'routines', action: 'create' },
      { name: 'routines.read', resource: 'routines', action: 'read' },
      { name: 'routines.update', resource: 'routines', action: 'update' },
      { name: 'routines.delete', resource: 'routines', action: 'delete' },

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

      // Notices management
      { name: 'notices.create', resource: 'notices', action: 'create' },
      { name: 'notices.read', resource: 'notices', action: 'read' },
      { name: 'notices.update', resource: 'notices', action: 'update' },
      { name: 'notices.delete', resource: 'notices', action: 'delete' },

      // News management
      { name: 'news.create', resource: 'news', action: 'create' },
      { name: 'news.read', resource: 'news', action: 'read' },
      { name: 'news.update', resource: 'news', action: 'update' },
      { name: 'news.delete', resource: 'news', action: 'delete' },

      // Hero sliders management
      { name: 'hero-sliders.create', resource: 'hero-sliders', action: 'create' },
      { name: 'hero-sliders.read', resource: 'hero-sliders', action: 'read' },
      { name: 'hero-sliders.update', resource: 'hero-sliders', action: 'update' },
      { name: 'hero-sliders.delete', resource: 'hero-sliders', action: 'delete' },

      // Carousels management
      { name: 'carousels.create', resource: 'carousels', action: 'create' },
      { name: 'carousels.read', resource: 'carousels', action: 'read' },
      { name: 'carousels.update', resource: 'carousels', action: 'update' },
      { name: 'carousels.delete', resource: 'carousels', action: 'delete' },

      // Holidays management
      { name: 'holidays.create', resource: 'holidays', action: 'create' },
      { name: 'holidays.read', resource: 'holidays', action: 'read' },
      { name: 'holidays.update', resource: 'holidays', action: 'update' },
      { name: 'holidays.delete', resource: 'holidays', action: 'delete' },

      // Events management
      { name: 'events.create', resource: 'events', action: 'create' },
      { name: 'events.read', resource: 'events', action: 'read' },
      { name: 'events.update', resource: 'events', action: 'update' },
      { name: 'events.delete', resource: 'events', action: 'delete' },

      // Support management
      { name: 'support.create', resource: 'support', action: 'create' },
      { name: 'support.read', resource: 'support', action: 'read' },
      { name: 'support.update', resource: 'support', action: 'update' },
      { name: 'support.delete', resource: 'support', action: 'delete' },

      // Settings management
      { name: 'settings.read', resource: 'settings', action: 'read' },
      { name: 'settings.update', resource: 'settings', action: 'update' },

      // Analytics
      { name: 'analytics.read', resource: 'analytics', action: 'read' },

      // Role management
      { name: 'roles.create', resource: 'roles', action: 'create' },
      { name: 'roles.read', resource: 'roles', action: 'read' },
      { name: 'roles.update', resource: 'roles', action: 'update' },
      { name: 'roles.delete', resource: 'roles', action: 'delete' },

      // Transport management
      { name: 'transports.create', resource: 'transports', action: 'create' },
      { name: 'transports.read', resource: 'transports', action: 'read' },
      { name: 'transports.update', resource: 'transports', action: 'update' },
      { name: 'transports.delete', resource: 'transports', action: 'delete' },

      // Driver management
      { name: 'drivers.create', resource: 'drivers', action: 'create' },
      { name: 'drivers.read', resource: 'drivers', action: 'read' },
      { name: 'drivers.update', resource: 'drivers', action: 'update' },
      { name: 'drivers.delete', resource: 'drivers', action: 'delete' },

      // Transport assignment management
      { name: 'transport-assignments.create', resource: 'transport-assignments', action: 'create' },
      { name: 'transport-assignments.read', resource: 'transport-assignments', action: 'read' },
      { name: 'transport-assignments.update', resource: 'transport-assignments', action: 'update' },
      { name: 'transport-assignments.delete', resource: 'transport-assignments', action: 'delete' },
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
      {
        name: 'admin',
        description: 'User Management and Content Management',
        hierarchy: 90,
        permissionNames: [
          'users.create', 'users.read', 'users.update', 'users.delete',
          'teachers.create', 'teachers.read', 'teachers.update', 'teachers.delete',
          'students.create', 'students.read', 'students.update', 'students.delete',
          'parents.create', 'parents.read', 'parents.update', 'parents.delete',
          'subjects.create', 'subjects.read', 'subjects.update', 'subjects.delete',
          'routines.create', 'routines.read', 'routines.update', 'routines.delete',
          'classes.create', 'classes.read', 'classes.update', 'classes.delete',
          'attendance.create', 'attendance.read', 'attendance.update', 'attendance.delete',
          'fees.create', 'fees.read', 'fees.update', 'fees.delete',
          'results.create', 'results.read', 'results.update', 'results.delete',
          'notices.create', 'notices.read', 'notices.update', 'notices.delete',
          'news.create', 'news.read', 'news.update', 'news.delete',
          'hero-sliders.create', 'hero-sliders.read', 'hero-sliders.update', 'hero-sliders.delete',
          'carousels.create', 'carousels.read', 'carousels.update', 'carousels.delete',
          'holidays.create', 'holidays.read', 'holidays.update', 'holidays.delete',
          'events.create', 'events.read', 'events.update', 'events.delete',
          'support.create', 'support.read', 'support.update', 'support.delete',
          'settings.read', 'settings.update',
          'analytics.read',
          'roles.create', 'roles.read', 'roles.update', 'roles.delete'
        ],
      },
      {
        name: 'academic_manager',
        description: 'Academic Management',
        hierarchy: 70,
        permissionNames: [
          'classes.create', 'classes.read', 'classes.update', 'classes.delete',
          'attendance.create', 'attendance.read', 'attendance.update', 'attendance.delete',
          'fees.create', 'fees.read', 'fees.update', 'fees.delete',
          'results.create', 'results.read', 'results.update', 'results.delete',
          'users.read'
        ],
      },
      {
        name: 'Accountant',
        description: 'Financial management and fee collection',
        hierarchy: 80,
        permissionNames: [
          'fees.create', 'fees.read', 'fees.update', 'fees.delete',
          'users.read', 'classes.read', 'attendance.read',
          'analytics.read'
        ],
      },
      {
        name: 'Teacher',
        description: 'Teaching and student management',
        hierarchy: 60,
        permissionNames: [
          'attendance.create', 'attendance.read', 'attendance.update',
          'results.create', 'results.read', 'results.update',
          'classes.read', 'users.read'
        ],
      },
      {
        name: 'Student',
        description: 'Access to personal data and results',
        hierarchy: 20,
        permissionNames: [
          'attendance.read', 'results.read', 'classes.read'
        ],
      },
      {
        name: 'Parent',
        description: 'Access to children\'s data',
        hierarchy: 10,
        permissionNames: [
          'attendance.read', 'results.read', 'classes.read'
        ],
      },
      {
        name: 'librarian',
        description: 'Library management and book circulation',
        hierarchy: 65,
        permissionNames: [
          'books.create', 'books.read', 'books.update', 'books.delete',
          'borrowings.create', 'borrowings.read', 'borrowings.update', 'borrowings.delete',
          'users.read', 'classes.read'
        ],
      },
      {
        name: 'transport admin',
        description: 'Transport management and driver assignments',
        hierarchy: 70,
        permissionNames: [
          'transports.create', 'transports.read', 'transports.update', 'transports.delete',
          'drivers.create', 'drivers.read', 'drivers.update', 'drivers.delete',
          'transport-assignments.create', 'transport-assignments.read', 'transport-assignments.update', 'transport-assignments.delete'
        ],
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
    console.error('Error creating roles and permissions:', error);
  }
}

module.exports = createRolesAndPermissions;

// Run if called directly
if (require.main === module) {
  require('dotenv').config();
  mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal')
    .then(() => {
      console.log('Connected to MongoDB');
      return createRolesAndPermissions();
    })
    .then(() => {
      console.log('Setup complete');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Setup failed:', error);
      process.exit(1);
    });
}