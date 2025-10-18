const express = require('express');
const router = express.Router();
const Role = require('../models/Role');

// Temporarily change this to GET so you can run it from the browser
router.post('/roles', async (req, res) => {
  try {
    const rolesToSeed = [
      { name: 'Super Admin', permissions: ['*'], hierarchy: 1 },
      { name: 'Admin', permissions: [], hierarchy: 2 },
      { name: 'Teacher', permissions: [], hierarchy: 3 },
      { name: 'Student', permissions: [], hierarchy: 4 },
      { name: 'Parent', permissions: [], hierarchy: 5 }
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

module.exports = router;