const express = require('express');
const { auth } = require('../middleware/auth');
const RSVP = require('../models/RSVP');
const Event = require('../models/Event');

const router = express.Router();

// Get RSVPs for an event (admin view)
router.get('/event/:eventId', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Not authorized' });

  try {
    const rsvps = await RSVP.find({ event: req.params.eventId })
      .populate('user', 'name email role')
      .populate('event', 'title date startTime endTime')
      .sort({ respondedAt: -1 });

    res.json(rsvps);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user's RSVP for an event
router.get('/my/:eventId', auth, async (req, res) => {
  try {
    const rsvp = await RSVP.findOne({
      event: req.params.eventId,
      user: req.user._id
    });

    res.json(rsvp || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create or update RSVP
router.post('/', auth, async (req, res) => {
  const { eventId, status, numberOfAttendees, specialRequests } = req.body;

  try {
    // Check if event exists and allows RSVP
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (!event.allowRSVP) return res.status(400).json({ error: 'RSVP not allowed for this event' });

    // Check capacity if specified
    if (event.capacity && status === 'confirmed') {
      const confirmedCount = await RSVP.countDocuments({
        event: eventId,
        status: 'confirmed'
      });

      if (confirmedCount + (numberOfAttendees || 1) > event.capacity) {
        return res.status(400).json({ error: 'Event capacity exceeded' });
      }
    }

    // Find existing RSVP or create new one
    let rsvp = await RSVP.findOne({ event: eventId, user: req.user._id });

    if (rsvp) {
      // Update existing RSVP
      rsvp.status = status;
      rsvp.numberOfAttendees = numberOfAttendees || 1;
      rsvp.specialRequests = specialRequests;
      rsvp.respondedAt = new Date();
      await rsvp.save();
    } else {
      // Create new RSVP
      rsvp = new RSVP({
        event: eventId,
        user: req.user._id,
        status,
        numberOfAttendees: numberOfAttendees || 1,
        specialRequests
      });
      await rsvp.save();
    }

    await rsvp.populate('user', 'name email role');
    await rsvp.populate('event', 'title date startTime endTime');

    res.status(rsvp.isNew ? 201 : 200).json(rsvp);
  } catch (err) {
    if (err.code === 11000) {
      res.status(400).json({ error: 'You have already RSVPed for this event' });
    } else {
      res.status(400).json({ error: err.message });
    }
  }
});

// Update RSVP
router.put('/:id', auth, async (req, res) => {
  const { status, numberOfAttendees, specialRequests } = req.body;

  try {
    const rsvp = await RSVP.findById(req.params.id);
    if (!rsvp) return res.status(404).json({ error: 'RSVP not found' });

    // Check if user owns this RSVP
    if (rsvp.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Check capacity if confirming
    if (status === 'confirmed' && rsvp.status !== 'confirmed') {
      const event = await Event.findById(rsvp.event);
      if (event.capacity) {
        const confirmedCount = await RSVP.countDocuments({
          event: rsvp.event,
          status: 'confirmed'
        });

        if (confirmedCount + (numberOfAttendees || 1) > event.capacity) {
          return res.status(400).json({ error: 'Event capacity exceeded' });
        }
      }
    }

    rsvp.status = status;
    rsvp.numberOfAttendees = numberOfAttendees || 1;
    rsvp.specialRequests = specialRequests;
    rsvp.respondedAt = new Date();

    await rsvp.save();
    await rsvp.populate('user', 'name email role');
    await rsvp.populate('event', 'title date startTime endTime');

    res.json(rsvp);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete RSVP
router.delete('/:id', auth, async (req, res) => {
  try {
    const rsvp = await RSVP.findById(req.params.id);
    if (!rsvp) return res.status(404).json({ error: 'RSVP not found' });

    // Check if user owns this RSVP or is admin
    if (rsvp.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await RSVP.findByIdAndDelete(req.params.id);
    res.json({ message: 'RSVP cancelled successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get RSVP statistics for an event
router.get('/stats/:eventId', auth, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Not authorized' });

  try {
    const stats = await RSVP.aggregate([
      { $match: { event: require('mongoose').Types.ObjectId(req.params.eventId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAttendees: { $sum: '$numberOfAttendees' }
        }
      }
    ]);

    const result = {
      confirmed: 0,
      declined: 0,
      maybe: 0,
      pending: 0,
      totalResponses: 0,
      totalAttendees: 0
    };

    stats.forEach(stat => {
      result[stat._id] = stat.count;
      result.totalAttendees += stat.totalAttendees;
    });

    result.totalResponses = stats.reduce((sum, stat) => sum + stat.count, 0);

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
