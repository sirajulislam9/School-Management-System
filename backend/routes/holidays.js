const express = require('express');
const { auth } = require('../middleware/auth');
const Holiday = require('../models/Holiday');

const router = express.Router();

// GET /holidays - Get all holidays
router.get('/', async (req, res) => {
  try {
    const holidays = await Holiday.find({}).sort({ startDate: 1 });
    res.json(holidays);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /holidays/:year/:month - Get holidays for a specific month
router.get('/:year/:month', async (req, res) => {
  try {
    const { year, month } = req.params;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    const holidays = await Holiday.find({
      $or: [
        {
          startDate: {
            $gte: startDate,
            $lt: endDate
          }
        },
        {
          endDate: {
            $gte: startDate,
            $lt: endDate
          }
        },
        {
          $and: [
            { startDate: { $lt: startDate } },
            { endDate: { $gte: endDate } }
          ]
        }
      ]
    }).sort({ startDate: 1 });

    res.json(holidays);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /holidays - Create a new holiday
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Not authorized' });

  const { title, startDate, endDate, type, description, isRecurring } = req.body;

  try {
    const holiday = new Holiday({
      title,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : new Date(startDate),
      type,
      description,
      isRecurring: isRecurring || false,
      createdBy: req.user.id
    });

    await holiday.save();
    res.status(201).json(holiday);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /holidays/:id - Update a holiday
router.put('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Not authorized' });

  const { title, startDate, endDate, type, description, isRecurring } = req.body;

  try {
    const updateData = {
      title,
      type,
      description,
      isRecurring
    };

    if (startDate) updateData.startDate = new Date(startDate);
    if (endDate) updateData.endDate = new Date(endDate);
    else if (startDate) updateData.endDate = new Date(startDate); // If no end date, use start date

    const holiday = await Holiday.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!holiday) return res.status(404).json({ error: 'Holiday not found' });
    res.json(holiday);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /holidays/:id - Delete a holiday
router.delete('/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Not authorized' });

  try {
    const holiday = await Holiday.findByIdAndDelete(req.params.id);
    if (!holiday) return res.status(404).json({ error: 'Holiday not found' });
    res.json({ message: 'Holiday deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
