const express = require('express');
const { auth } = require('../middleware/auth');
const Subject = require('../models/Subject');
const subjectLists = require('../data/subjects');

const router = express.Router();

// Get all subjects
router.get('/', auth, async (req, res) => {
  try {
    const subjects = await Subject.find(); // Do not populate 'teachers' here

    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear invalid subjects (for debugging)
router.delete('/clear-invalid', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    // Find subjects with invalid papers values
    const invalidSubjects = await Subject.find({
      papers: { $exists: true, $nin: ['1st', '2nd'] }
    });

    if (invalidSubjects.length > 0) {
      await Subject.deleteMany({
        papers: { $exists: true, $nin: ['1st', '2nd'] }
      });
      res.json({ message: `Cleared ${invalidSubjects.length} invalid subjects` });
    } else {
      res.json({ message: 'No invalid subjects found' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get subjects by class level
router.get('/class/:level', auth, async (req, res) => {
  try {
    const subjects = await Subject.find({
      applicableClassLevels: req.params.level
    }).sort({ name: 1 });
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single subject by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ error: 'Subject not found' });
    }
    res.json(subject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create subject (admin only)
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { name, type, papers, applicableClassLevels } = req.body;

  try {
    const subject = new Subject({
      name,
      type,
      papers,
      applicableClassLevels
    });

    await subject.save();

    // Add this subject to existing classes that match the applicable class levels
    const Class = require('../models/Class');
    await Class.updateMany(
      { level: { $in: applicableClassLevels } },
      { $addToSet: { subjects: subject._id } }
    );

    res.status(201).json(subject);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update subject (admin only)
router.put('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { name, type, papers, applicableClassLevels } = req.body;

  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    subject.name = name || subject.name;
    subject.type = type || subject.type;
    subject.papers = papers !== undefined ? papers : subject.papers;
    subject.applicableClassLevels = applicableClassLevels || subject.applicableClassLevels;

    await subject.save();
    res.json(subject);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Clear all subjects (admin only)
router.delete('/clear-all', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const result = await Subject.deleteMany({});
    res.json({
      message: `Successfully cleared all ${result.deletedCount} subjects`,
      deletedCount: result.deletedCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear duplicate subjects by class (admin only)
router.delete('/clear-duplicates', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const duplicates = await Subject.aggregate([
      {
        $group: {
          _id: {
            name: '$name',
            applicableClassLevels: '$applicableClassLevels'
          },
          ids: { $push: '$_id' },
          count: { $sum: 1 }
        }
      },
      {
        $match: {
          count: { $gt: 1 }
        }
      }
    ]);

    let totalDeleted = 0;
    const deletedDetails = [];

    for (const dup of duplicates) {
      // Keep the first occurrence, delete the rest
      const idsToDelete = dup.ids.slice(1);
      if (idsToDelete.length > 0) {
        const result = await Subject.deleteMany({ _id: { $in: idsToDelete } });
        totalDeleted += result.deletedCount;
        deletedDetails.push({
          subject: dup._id.name,
          classes: dup._id.applicableClassLevels,
          deletedCount: result.deletedCount
        });
      }
    }

    res.json({
      message: `Successfully cleared ${totalDeleted} duplicate subjects`,
      totalDeleted,
      details: deletedDetails
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete subject (admin only)
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    await Subject.findByIdAndDelete(req.params.id);
    res.json({ message: 'Subject deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get predefined subjects for a class level
router.get('/predefined/:level', auth, (req, res) => {
  const level = req.params.level.toUpperCase();
  const subjects = subjectLists[level];

  if (!subjects) {
    return res.status(404).json({ error: 'No predefined subjects found for this class level' });
  }

  res.json(subjects);
});

// Seed subjects from predefined data (admin only)
router.post('/seed', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    // Create subjects from predefined lists
    const allSubjects = [];

    Object.keys(subjectLists).forEach(level => {
      subjectLists[level].forEach(subject => {
        const subjectData = {
          name: subject.name,
          type: subject.type,
          applicableClassLevels: subject.applicableClassLevels
        };

        // Only include papers if it exists and is valid
        if (subject.papers && typeof subject.papers === 'string' && subject.papers.trim() && ['1st', '2nd'].includes(subject.papers.trim())) {
          subjectData.papers = subject.papers.trim();
        }

        allSubjects.push(subjectData);
      });
    });

    // Remove duplicates based on name and applicableClassLevels combination
    const uniqueSubjects = allSubjects.filter((subject, index, self) =>
      index === self.findIndex(s =>
        s.name === subject.name &&
        JSON.stringify(s.applicableClassLevels.sort()) === JSON.stringify(subject.applicableClassLevels.sort())
      )
    );

    console.log(`Attempting to seed ${uniqueSubjects.length} unique subjects`);

    // Check for existing subjects and only insert new ones
    let insertedCount = 0;
    let skippedCount = 0;
    const errors = [];

    for (const subject of uniqueSubjects) {
      try {
        // Check if subject already exists
        const existingSubject = await Subject.findOne({
          name: subject.name,
          applicableClassLevels: { $all: subject.applicableClassLevels, $size: subject.applicableClassLevels.length }
        });

        if (existingSubject) {
          console.log(`Subject "${subject.name}" already exists, skipping`);
          skippedCount++;
          continue;
        }

        await Subject.create(subject);
        insertedCount++;
      } catch (error) {
        console.error(`Failed to create subject "${subject.name}":`, error.message);
        errors.push({ subject: subject.name, error: error.message });
      }
    }

    console.log(`Successfully seeded ${insertedCount} subjects, skipped ${skippedCount} existing subjects`);

    if (errors.length > 0) {
      console.log('Errors encountered:', errors);
      return res.status(207).json({
        message: `Seeded ${insertedCount} subjects, skipped ${skippedCount} existing subjects with ${errors.length} errors`,
        inserted: insertedCount,
        skipped: skippedCount,
        errors: errors
      });
    }

    res.status(201).json({
      message: `Successfully seeded ${insertedCount} subjects${skippedCount > 0 ? `, skipped ${skippedCount} existing subjects` : ''}`,
      inserted: insertedCount,
      skipped: skippedCount
    });
  } catch (err) {
    console.error('Error seeding subjects:', err);
    res.status(500).json({ error: `Seeding failed: ${err.message}` });
  }
});

module.exports = router;
