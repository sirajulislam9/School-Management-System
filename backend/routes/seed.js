const express = require('express');
const router = express.Router();
const Role = require('../models/Role');
const Permission = require('../models/Permission');

// Temporarily change this to GET so you can run it from the browser
router.post('/roles', async (req, res) => {
  try {
    const rolesToSeed = [
      { name: 'Super Admin', permissions: ['*'], hierarchy: 1 },
      { name: 'Admin', permissions: [], hierarchy: 2 },
      { name: 'Teacher', permissions: [], hierarchy: 3 },
      { name: 'Student', permissions: [], hierarchy: 4 },
      { name: 'Parent', permissions: [], hierarchy: 5 },
      { name: 'Librarian', permissions: [], hierarchy: 6 },
      { name: 'transport admin', permissions: [], hierarchy: 7 },
      { name: 'Driver', permissions: [], hierarchy: 8 }
    ];

    const results = [];
    for (const roleData of rolesToSeed) {
      const existingRole = await Role.findOne({ name: roleData.name });
      if (!existingRole) {
        const newRole = new Role(roleData);
        await newRole.save();
        results.push(`Created role: ${roleData.name}`);
      } else {
        results.push(`Role already exists: ${roleData.name}`);
      }
    }

    res.status(200).send(`<h1>Role Seeding Complete</h1><pre>${JSON.stringify(results, null, 2)}</pre>`);
  } catch (error) {
    res.status(500).json({ error: 'Failed to seed roles', details: error.message });
  }
});

// Seed permissions
router.post('/permissions', async (req, res) => {
  try {
    const permissionsToSeed = [
      // Librarian permissions
      { name: 'librarians_read', resource: 'librarians', action: 'read' },
      { name: 'librarians_create', resource: 'librarians', action: 'create' },
      { name: 'librarians_update', resource: 'librarians', action: 'update' },
      { name: 'librarians_delete', resource: 'librarians', action: 'delete' },

      // Book permissions
      { name: 'books_read', resource: 'books', action: 'read' },
      { name: 'books_create', resource: 'books', action: 'create' },
      { name: 'books_update', resource: 'books', action: 'update' },
      { name: 'books_delete', resource: 'books', action: 'delete' },

      // Borrowing permissions
      { name: 'borrowings_read', resource: 'borrowings', action: 'read' },
      { name: 'borrowings_create', resource: 'borrowings', action: 'create' },
      { name: 'borrowings_update', resource: 'borrowings', action: 'update' },
      { name: 'borrowings_delete', resource: 'borrowings', action: 'delete' }
    ];

    const results = [];
    for (const permData of permissionsToSeed) {
      const existingPerm = await Permission.findOne({
        resource: permData.resource,
        action: permData.action
      });
      if (!existingPerm) {
        const newPerm = new Permission(permData);
        await newPerm.save();
        results.push(`Created permission: ${permData.name}`);
      } else {
        results.push(`Permission already exists: ${permData.name}`);
      }
    }

    res.status(200).send(`<h1>Permission Seeding Complete</h1><pre>${JSON.stringify(results, null, 2)}</pre>`);
  } catch (error) {
    res.status(500).json({ error: 'Failed to seed permissions', details: error.message });
  }
});

// Assign permissions to roles
router.post('/assign-permissions', async (req, res) => {
  try {
    // Get all permissions
    const permissions = await Permission.find();

    // Get roles
    const superAdminRole = await Role.findOne({ name: 'Super Admin' });
    const adminRole = await Role.findOne({ name: 'Admin' });
    const librarianRole = await Role.findOne({ name: 'Librarian' });

    const results = [];

    if (superAdminRole) {
      // Super Admin gets all permissions
      superAdminRole.permissions = permissions.map(p => p._id);
      await superAdminRole.save();
      results.push('Super Admin: All permissions assigned');
    }

    if (adminRole) {
      // Admin gets librarian management permissions
      const adminPerms = permissions.filter(p =>
        p.resource === 'librarians' ||
        p.resource === 'books' ||
        p.resource === 'borrowings'
      ).map(p => p._id);
      adminRole.permissions = adminPerms;
      await adminRole.save();
      results.push('Admin: Librarian permissions assigned');
    }

    if (librarianRole) {
      // Librarian gets book, borrowing, and student permissions
      const librarianPerms = permissions.filter(p =>
        p.resource === 'books' ||
        p.resource === 'borrowings' ||
        (p.resource === 'students' && p.action === 'read')
      ).map(p => p._id);
      librarianRole.permissions = librarianPerms;
      await librarianRole.save();
      results.push('Librarian: Book, borrowing, and student read permissions assigned');
    }

    res.status(200).send(`<h1>Permission Assignment Complete</h1><pre>${JSON.stringify(results, null, 2)}</pre>`);
  } catch (error) {
    res.status(500).json({ error: 'Failed to assign permissions', details: error.message });
  }
});

// Create a test librarian account
router.post('/create-test-librarian', async (req, res) => {
  try {
    const Librarian = require('../models/Librarian');
    const User = require('../models/User');
    const Role = require('../models/Role');
    const bcrypt = require('bcryptjs');

    // Check if test librarian already exists
    const existingLibrarian = await Librarian.findOne({ librarianCode: 'LIB-TEST' });
    if (existingLibrarian) {
      return res.status(200).send(`<h1>Test Librarian Already Exists</h1><p>Librarian Code: LIB-TEST</p><p>Please use this code to login as a librarian.</p>`);
    }

    // Find the Librarian role
    const librarianRole = await Role.findOne({ name: 'Librarian' });
    if (!librarianRole) {
      return res.status(400).json({ error: 'Librarian role not found. Please run /api/seed/roles first.' });
    }

    // Create user account
    const hashedPassword = await bcrypt.hash('test123', 10);
    const newUser = new User({
      name: 'Test Librarian',
      email: 'librarian@test.com',
      password: hashedPassword,
      role: librarianRole._id
    });
    await newUser.save();

    // Create librarian profile
    const newLibrarian = new Librarian({
      user: newUser._id,
      librarianCode: 'LIB-TEST',
      name: 'Test Librarian',
      contactNumber: '+1234567890',
      email: 'librarian@test.com',
      isActive: true
    });

    await newLibrarian.save();

    res.status(200).send(`
      <h1>Test Librarian Created Successfully</h1>
      <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h2 style="color: #1e40af; margin-top: 0;">Login Credentials</h2>
        <p><strong>Librarian Code:</strong> <code style="background: #e0f2fe; padding: 4px 8px; border-radius: 4px; font-size: 16px;">LIB-TEST</code></p>
        <p><strong>Email:</strong> librarian@test.com</p>
        <p><strong>Password:</strong> test123</p>
      </div>
      <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <h3 style="color: #92400e; margin-top: 0;">How to Login</h3>
        <ol>
          <li>Go to the login page</li>
          <li>Select "Librarian" login type</li>
          <li>Enter the librarian code: <strong>LIB-TEST</strong></li>
          <li>Enter password: <strong>test123</strong></li>
        </ol>
      </div>
    `);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create test librarian', details: error.message });
  }
});

// Create sample books for testing
router.post('/create-sample-books', async (req, res) => {
  try {
    const Book = require('../models/Book');

    const sampleBooks = [
      {
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        isbn: '978-0-06-112008-4',
        genre: 'Fiction',
        publisher: 'HarperCollins',
        publicationYear: 1960,
        description: 'A classic novel about racial injustice and childhood innocence.',
        totalCopies: 3,
        availableCopies: 3,
        location: 'Shelf A1'
      },
      {
        title: '1984',
        author: 'George Orwell',
        isbn: '978-0-452-28423-4',
        genre: 'Dystopian',
        publisher: 'Penguin Books',
        publicationYear: 1949,
        description: 'A dystopian novel about totalitarianism and surveillance.',
        totalCopies: 2,
        availableCopies: 2,
        location: 'Shelf B2'
      },
      {
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        isbn: '978-0-7432-7356-5',
        genre: 'Fiction',
        publisher: 'Scribner',
        publicationYear: 1925,
        description: 'A story of the Jazz Age and the American Dream.',
        totalCopies: 4,
        availableCopies: 4,
        location: 'Shelf A3'
      },
      {
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        isbn: '978-0-14-143951-8',
        genre: 'Romance',
        publisher: 'Penguin Classics',
        publicationYear: 1813,
        description: 'A romantic novel about manners and marriage.',
        totalCopies: 3,
        availableCopies: 3,
        location: 'Shelf C1'
      },
      {
        title: 'The Catcher in the Rye',
        author: 'J.D. Salinger',
        isbn: '978-0-316-76948-0',
        genre: 'Fiction',
        publisher: 'Little, Brown and Company',
        publicationYear: 1951,
        description: 'A controversial novel about teenage rebellion.',
        totalCopies: 2,
        availableCopies: 2,
        location: 'Shelf B1'
      }
    ];

    const results = [];
    for (const bookData of sampleBooks) {
      const existingBook = await Book.findOne({ isbn: bookData.isbn });
      if (!existingBook) {
        const newBook = new Book(bookData);
        await newBook.save();
        results.push(`Created book: ${bookData.title}`);
      } else {
        results.push(`Book already exists: ${bookData.title}`);
      }
    }

    res.status(200).send(`
      <h1>Sample Books Created</h1>
      <pre>${JSON.stringify(results, null, 2)}</pre>
      <p><strong>Total sample books available for testing:</strong> ${results.filter(r => r.startsWith('Created')).length}</p>
    `);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create sample books', details: error.message });
  }
});

module.exports = router;