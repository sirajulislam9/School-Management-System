const express = require('express');
const { auth } = require('../middleware/auth');
const SupportTicket = require('../models/SupportTicket');
const FAQ = require('../models/FAQ');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
const supportDir = path.join(uploadsDir, 'support');
if (!fs.existsSync(supportDir)) {
  fs.mkdirSync(supportDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, supportDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'support-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, Word documents, and images are allowed.'), false);
    }
  }
});

// Support Tickets Routes

// GET /api/support/tickets - Get all support tickets (admin sees all, users see their own)
router.get('/tickets', auth, async (req, res) => {
  try {
    let query = {};

    // If not admin, only show tickets created by the user
    if (req.user.role !== 'admin' && req.user.role !== 'Super Admin') {
      query.createdBy = req.user.id;
    }

    // Filter by status if provided
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Filter by category if provided
    if (req.query.category) {
      query.category = req.query.category;
    }

    const tickets = await SupportTicket.find(query)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });

    res.json(tickets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/support/tickets - Create a new support ticket
router.post('/tickets', auth, upload.array('attachments', 5), async (req, res) => {
  const { title, description, category, priority } = req.body;

  try {
    const attachments = req.files ? req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    })) : [];

    const newTicket = new SupportTicket({
      title,
      description,
      category,
      priority,
      createdBy: req.user.id,
      attachments
    });

    await newTicket.save();

    // Populate user data for response
    await newTicket.populate('createdBy', 'name email');

    res.status(201).json(newTicket);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/support/tickets/:id - Update ticket (status, assignment, etc.)
router.put('/tickets/:id', auth, async (req, res) => {
  const { status, assignedTo, priority } = req.body;

  try {
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    // Check permissions
    if (req.user.role !== 'admin' && req.user.role !== 'Super Admin' && ticket.createdBy.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Only admins can assign tickets
    if (assignedTo && req.user.role !== 'admin' && req.user.role !== 'Super Admin') {
      return res.status(403).json({ error: 'Only admins can assign tickets' });
    }

    // Update fields
    if (status) ticket.status = status;
    if (assignedTo !== undefined) ticket.assignedTo = assignedTo;
    if (priority) ticket.priority = priority;

    // Set resolved/closed timestamps
    if (status === 'resolved' && !ticket.resolvedAt) {
      ticket.resolvedAt = new Date();
    }
    if (status === 'closed' && !ticket.closedAt) {
      ticket.closedAt = new Date();
    }

    await ticket.save();

    // Populate for response
    await ticket.populate('createdBy', 'name email');
    await ticket.populate('assignedTo', 'name email');

    res.json(ticket);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/support/tickets/:id/messages - Add message to ticket
router.post('/tickets/:id/messages', auth, upload.array('attachments', 5), async (req, res) => {
  const { message } = req.body;

  try {
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    // Check permissions
    if (req.user.role !== 'admin' && req.user.role !== 'Super Admin' && ticket.createdBy.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const attachments = req.files ? req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    })) : [];

    const newMessage = {
      sender: req.user.id,
      message,
      attachments
    };

    ticket.messages.push(newMessage);
    await ticket.save();

    // Populate message sender
    await ticket.populate('messages.sender', 'name email');

    res.status(201).json(ticket.messages[ticket.messages.length - 1]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/support/tickets/:id - Get single ticket with messages
router.get('/tickets/:id', auth, async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .populate('messages.sender', 'name email');

    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    // Check permissions
    if (req.user.role !== 'admin' && req.user.role !== 'Super Admin' && ticket.createdBy._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json(ticket);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/support/tickets/:id - Delete ticket (admin only)
router.delete('/tickets/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });

  try {
    const ticket = await SupportTicket.findByIdAndDelete(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    res.json({ message: 'Ticket deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// FAQ Routes

// GET /api/support/faqs - Get all published FAQs
router.get('/faqs', async (req, res) => {
  try {
    const query = { isPublished: true };

    if (req.query.category) {
      query.category = req.query.category;
    }

    if (req.query.search) {
      query.$or = [
        { question: { $regex: req.query.search, $options: 'i' } },
        { answer: { $regex: req.query.search, $options: 'i' } },
        { tags: { $in: [new RegExp(req.query.search, 'i')] } }
      ];
    }

    const faqs = await FAQ.find(query)
      .populate('createdBy', 'name')
      .sort({ order: 1, createdAt: -1 });

    res.json(faqs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/support/faqs/admin - Get all FAQs for admin management
router.get('/faqs/admin', auth, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });

  try {
    const faqs = await FAQ.find({})
      .populate('createdBy', 'name')
      .sort({ order: 1, createdAt: -1 });

    res.json(faqs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/support/faqs - Create new FAQ (admin only)
router.post('/faqs', auth, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });

  const { question, answer, category, tags, isPublished, order } = req.body;

  try {
    const newFAQ = new FAQ({
      question,
      answer,
      category,
      tags: Array.isArray(tags) ? tags : (tags ? tags.split(',').map(tag => tag.trim()).filter(tag => tag) : []),
      isPublished,
      order: order || 0,
      createdBy: req.user.id
    });

    await newFAQ.save();
    await newFAQ.populate('createdBy', 'name');

    res.status(201).json(newFAQ);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/support/faqs/:id - Update FAQ (admin only)
router.put('/faqs/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });

  const { question, answer, category, tags, isPublished, order } = req.body;

  try {
    const updateData = {
      question,
      answer,
      category,
      tags: Array.isArray(tags) ? tags : (tags ? tags.split(',').map(tag => tag.trim()).filter(tag => tag) : []),
      isPublished,
      order: order || 0
    };

    const faq = await FAQ.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate('createdBy', 'name');

    if (!faq) return res.status(404).json({ error: 'FAQ not found' });

    res.json(faq);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/support/faqs/:id - Delete FAQ (admin only)
router.delete('/faqs/:id', auth, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'Super Admin') return res.status(403).json({ error: 'Not authorized' });

  try {
    const faq = await FAQ.findByIdAndDelete(req.params.id);
    if (!faq) return res.status(404).json({ error: 'FAQ not found' });

    res.json({ message: 'FAQ deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/support/faqs/:id/helpful - Mark FAQ as helpful
router.put('/faqs/:id/helpful', async (req, res) => {
  try {
    const faq = await FAQ.findByIdAndUpdate(
      req.params.id,
      { $inc: { helpfulCount: 1 } },
      { new: true }
    );

    if (!faq) return res.status(404).json({ error: 'FAQ not found' });

    res.json({ helpfulCount: faq.helpfulCount });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/support/faqs/:id/view - Increment view count
router.put('/faqs/:id/view', async (req, res) => {
  try {
    const faq = await FAQ.findByIdAndUpdate(
      req.params.id,
      { $inc: { viewCount: 1 } },
      { new: true }
    );

    if (!faq) return res.status(404).json({ error: 'FAQ not found' });

    res.json({ viewCount: faq.viewCount });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Serve uploaded files
router.get('/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(supportDir, filename);

  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

module.exports = router;
