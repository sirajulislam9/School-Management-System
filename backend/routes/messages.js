const express = require('express');
const { auth } = require('../middleware/auth');
const Message = require('../models/Message');
const User = require('../models/User');
const Parent = require('../models/Parent');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Notice = require('../models/Notice');
const Fee = require('../models/Fee');
const Attendance = require('../models/Attendance');
const { sendEmail, sendBulkEmails } = require('../utils/emailService');
const { sendSMS, sendBulkSMS } = require('../utils/smsService');

const router = express.Router();

// Get all messages for admin
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { page = 1, limit = 20, type, sender, receiver, isRead } = req.query;
    const skip = (page - 1) * limit;

    let filter = {};
    if (type) filter.messageType = type;
    if (sender) filter.sender = sender;
    if (receiver) filter.receiver = receiver;
    if (isRead !== undefined) filter.isRead = isRead === 'true';

    const messages = await Message.find(filter)
      .populate('sender', 'name email role')
      .populate('receiver', 'name email role')
      .populate('bulkRecipients', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Message.countDocuments(filter);

    res.json({
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send individual message (admin)
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { receiver, subject, content, messageType, priority, conversationId } = req.body;

    const message = new Message({
      sender: req.user.id,
      receiver,
      subject,
      content,
      messageType: messageType || 'general',
      priority: priority || 'normal',
      conversationId
    });

    await message.save();
    await message.populate('sender', 'name role');
    await message.populate('receiver', 'name role');

    res.status(201).json(message);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Send bulk message
router.post('/bulk', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { recipients, subject, content, messageType, priority, relatedTo } = req.body;

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ error: 'Recipients are required' });
    }

    const message = new Message({
      sender: req.user.id,
      receiver: recipients[0], // Primary recipient for display
      subject,
      content,
      messageType: messageType || 'bulk',
      priority: priority || 'normal',
      isBulk: true,
      bulkRecipients: recipients,
      relatedTo
    });

    await message.save();

    // Create individual message records for each recipient
    const individualMessages = recipients.map(recipientId => ({
      sender: req.user.id,
      receiver: recipientId,
      subject,
      content,
      messageType: messageType || 'bulk',
      priority: priority || 'normal',
      conversationId: message._id.toString(),
      relatedTo
    }));

    const createdMessages = await Message.insertMany(individualMessages);

    // Update bulk delivery status
    message.bulkDeliveryStatus = recipients.map(recipientId => ({
      recipient: recipientId,
      status: 'sent',
      sentAt: new Date()
    }));

    await message.save();

    res.status(201).json({
      bulkMessage: message,
      individualMessages: createdMessages.length
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get message by ID
router.get('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const message = await Message.findById(req.params.id)
      .populate('sender', 'name email role')
      .populate('receiver', 'name email role')
      .populate('bulkRecipients', 'name email role')
      .populate('relatedTo.id');

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark message as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    message.isRead = true;
    message.readAt = new Date();
    await message.save();

    res.json(message);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete message
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const message = await Message.findByIdAndDelete(req.params.id);

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json({ message: 'Message deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get conversation thread
router.get('/conversation/:conversationId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const messages = await Message.find({ conversationId: req.params.conversationId })
      .populate('sender', 'name email role')
      .populate('receiver', 'name email role')
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get recipients by role/type
router.get('/recipients/:type', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    let users = [];

    switch (req.params.type) {
      case 'teachers':
        const teachers = await Teacher.find({ isActive: true }).populate('user', 'name email');
        users = teachers.map(t => ({ _id: t.user._id, name: t.name, email: t.user.email, role: 'teacher' }));
        break;

      case 'parents':
        const parents = await Parent.find({}).populate('user', 'name email');
        users = parents.map(p => ({ _id: p.user._id, name: p.name, email: p.user.email, role: 'parent' }));
        break;

      case 'students':
        const students = await Student.find({}).populate('user', 'name email');
        users = students.map(s => ({ _id: s.user._id, name: s.name, email: s.user.email, role: 'student' }));
        break;

      case 'all':
        const allTeachers = await Teacher.find({ isActive: true }).populate('user', 'name email');
        const allParents = await Parent.find({}).populate('user', 'name email');
        const allStudents = await Student.find({}).populate('user', 'name email');

        users = [
          ...allTeachers.map(t => ({ _id: t.user._id, name: t.name, email: t.user.email, role: 'teacher' })),
          ...allParents.map(p => ({ _id: p.user._id, name: p.name, email: p.user.email, role: 'parent' })),
          ...allStudents.map(s => ({ _id: s.user._id, name: s.name, email: s.user.email, role: 'student' }))
        ];
        break;

      default:
        return res.status(400).json({ error: 'Invalid recipient type' });
    }

    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk alerts for notices
router.post('/alerts/notices/:noticeId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const notice = await Notice.findById(req.params.noticeId);
    if (!notice) {
      return res.status(404).json({ error: 'Notice not found' });
    }

    let recipients = [];
    const { targetAudience, sendEmail: shouldSendEmail, sendSMS: shouldSendSMS } = req.body;

    if (targetAudience === 'all') {
      const teachers = await Teacher.find({ isActive: true }).populate('user');
      const parents = await Parent.find({}).populate('user');
      recipients = [
        ...teachers.map(t => t.user._id),
        ...parents.map(p => p.user._id)
      ];
    } else if (targetAudience === 'parents') {
      const parents = await Parent.find({}).populate('user');
      recipients = parents.map(p => p.user._id);
    } else if (targetAudience === 'teachers') {
      const teachers = await Teacher.find({ isActive: true }).populate('user');
      recipients = teachers.map(t => t.user._id);
    }

    const message = new Message({
      sender: req.user.id,
      receiver: recipients[0],
      subject: `Notice: ${notice.title}`,
      content: notice.content,
      messageType: 'urgent',
      priority: 'high',
      isBulk: true,
      bulkRecipients: recipients,
      relatedTo: { model: 'Notice', id: notice._id }
    });

    await message.save();

    const individualMessages = recipients.map(recipientId => ({
      sender: req.user.id,
      receiver: recipientId,
      subject: `Notice: ${notice.title}`,
      content: notice.content,
      messageType: 'urgent',
      priority: 'high',
      conversationId: message._id.toString(),
      relatedTo: { model: 'Notice', id: notice._id }
    }));

    await Message.insertMany(individualMessages);

    // Send emails if requested
    if (shouldSendEmail) {
      const recipientUsers = await User.find({ _id: { $in: recipients } });
      const emailPromises = recipientUsers.map(user => {
        const htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc3545;">Important Notice</h2>
            <h3>${notice.title}</h3>
            <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
              ${notice.content.replace(/\n/g, '<br>')}
            </div>
            <p>Date: ${notice.createdAt ? new Date(notice.createdAt).toLocaleDateString() : 'N/A'}</p>
          </div>
        `;
        return sendEmail(user.email, `Notice: ${notice.title}`, htmlContent);
      });

      await Promise.allSettled(emailPromises);
    }

    // Send SMS if requested
    if (shouldSendSMS) {
      const recipientUsers = await User.find({ _id: { $in: recipients } });
      const smsPromises = [];

      for (const user of recipientUsers) {
        let phoneNumber = null;

        if (user.role === 'teacher') {
          const teacher = await Teacher.findOne({ user: user._id });
          phoneNumber = teacher?.contactNumber;
        } else if (user.role === 'parent') {
          const parent = await Parent.findOne({ user: user._id });
          phoneNumber = parent?.phone;
        }

        if (phoneNumber) {
          const smsContent = `Notice: ${notice.title} - ${notice.content.substring(0, 100)}...`;
          smsPromises.push(sendSMS(phoneNumber, smsContent));
        }
      }

      await Promise.allSettled(smsPromises);
    }

    res.status(201).json({
      message: 'Notice alerts sent successfully',
      recipientsCount: recipients.length,
      emailSent: shouldSendEmail,
      smsSent: shouldSendSMS
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk alerts for fees
router.post('/alerts/fees', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { feeIds, customMessage, sendEmail: shouldSendEmail, sendSMS: shouldSendSMS } = req.body;

    if (!feeIds || !Array.isArray(feeIds)) {
      return res.status(400).json({ error: 'Fee IDs are required' });
    }

    const fees = await Fee.find({ _id: { $in: feeIds } }).populate('student', 'name').populate('class', 'name');

    let recipients = [];
    const studentParents = {};

    for (const fee of fees) {
      const student = await Student.findOne({ user: fee.student });
      if (student) {
        const parent = await Parent.findOne({ children: student.user });
        if (parent && !studentParents[parent.user.toString()]) {
          studentParents[parent.user.toString()] = parent.user;
          recipients.push(parent.user);
        }
      }
    }

    const subject = 'Fee Payment Reminder';
    const content = customMessage || `Dear Parent,\n\nThis is a reminder about outstanding fees for your child(ren). Please ensure timely payment to avoid any inconvenience.\n\nFee Details:\n${fees.map(f => `- ${f.description}: ${f.amount} BDT (Due: ${f.dueDate.toDateString()})`).join('\n')}\n\nThank you.`;

    const message = new Message({
      sender: req.user.id,
      receiver: recipients[0],
      subject,
      content,
      messageType: 'fee',
      priority: 'high',
      isBulk: true,
      bulkRecipients: recipients
    });

    await message.save();

    const individualMessages = recipients.map(recipientId => ({
      sender: req.user.id,
      receiver: recipientId,
      subject,
      content,
      messageType: 'fee',
      priority: 'high',
      conversationId: message._id.toString()
    }));

    await Message.insertMany(individualMessages);

    // Send emails if requested
    if (shouldSendEmail) {
      const parentUsers = await User.find({ _id: { $in: recipients } });
      const emailPromises = parentUsers.map(parent => {
        const htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc3545;">Fee Payment Reminder</h2>
            <p>Dear ${parent.name},</p>
            <p>This is a reminder about outstanding fees for your child(ren). Please ensure timely payment to avoid any inconvenience.</p>
            <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3>Fee Details:</h3>
              <ul>
                ${fees.map(f => `<li>${f.description}: ${f.amount} BDT (Due: ${f.dueDate.toDateString()})</li>`).join('')}
              </ul>
            </div>
            <p>Thank you.</p>
          </div>
        `;
        return sendEmail(parent.email, subject, htmlContent);
      });

      await Promise.allSettled(emailPromises);
    }

    // Send SMS if requested
    if (shouldSendSMS) {
      const parentUsers = await User.find({ _id: { $in: recipients } }).populate('parent');
      const smsPromises = parentUsers.map(parent => {
        const parentDoc = parent.parent;
        if (parentDoc && parentDoc.phone) {
          const smsContent = `Fee Reminder: Outstanding fees for your child(ren). Amount: ${fees.reduce((sum, f) => sum + f.amount, 0)} BDT. Please pay before due date.`;
          return sendSMS(parentDoc.phone, smsContent);
        }
      }).filter(Boolean);

      await Promise.allSettled(smsPromises);
    }

    res.status(201).json({
      message: 'Fee alerts sent successfully',
      recipientsCount: recipients.length,
      emailSent: shouldSendEmail,
      smsSent: shouldSendSMS
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk alerts for attendance
router.post('/alerts/attendance', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { classId, date, customMessage, sendEmail: shouldSendEmail, sendSMS: shouldSendSMS } = req.body;

    if (!classId || !date) {
      return res.status(400).json({ error: 'Class ID and date are required' });
    }

    const attendanceDate = new Date(date);
    const classDoc = await Class.findById(classId).populate('students');

    if (!classDoc) {
      return res.status(404).json({ error: 'Class not found' });
    }

    const attendanceRecords = await Attendance.find({
      student: { $in: classDoc.students.map(s => s._id) },
      date: attendanceDate,
      status: 'absent'
    }).populate('student', 'name');

    if (attendanceRecords.length === 0) {
      return res.json({ message: 'No absent students found for the selected date' });
    }

    let recipients = [];
    const absentStudents = {};

    for (const record of attendanceRecords) {
      const student = await Student.findOne({ user: record.student });
      if (student) {
        const parent = await Parent.findOne({ children: student.user });
        if (parent && !absentStudents[parent.user.toString()]) {
          absentStudents[parent.user.toString()] = {
            parent: parent.user,
            students: [student.name]
          };
          recipients.push(parent.user);
        } else if (parent) {
          absentStudents[parent.user.toString()].students.push(student.name);
        }
      }
    }

    const subject = 'Student Attendance Alert';
    const content = customMessage || `Dear Parent,\n\nThis is to inform you that your child(ren) were marked absent on ${attendanceDate.toDateString()}.\n\nAbsent Students:\n${Object.values(absentStudents).map(item => `- ${item.students.join(', ')}`).join('\n')}\n\nPlease contact the school if you have any concerns.\n\nThank you.`;

    const message = new Message({
      sender: req.user.id,
      receiver: recipients[0],
      subject,
      content,
      messageType: 'attendance',
      priority: 'high',
      isBulk: true,
      bulkRecipients: recipients
    });

    await message.save();

    const individualMessages = recipients.map(recipientId => ({
      sender: req.user.id,
      receiver: recipientId,
      subject,
      content,
      messageType: 'attendance',
      priority: 'high',
      conversationId: message._id.toString()
    }));

    await Message.insertMany(individualMessages);

    // Send emails if requested
    if (shouldSendEmail) {
      const parentUsers = await User.find({ _id: { $in: recipients } });
      const emailPromises = parentUsers.map(parent => {
        const htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc3545;">Student Attendance Alert</h2>
            <p>Dear ${parent.name},</p>
            <p>This is to inform you that your child(ren) were marked absent on ${attendanceDate.toDateString()}.</p>
            <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3>Absent Students:</h3>
              <ul>
                ${Object.values(absentStudents).find(item => item.parent.toString() === parent._id.toString())?.students.map(student => `<li>${student}</li>`).join('') || ''}
              </ul>
            </div>
            <p>Please contact the school if you have any concerns.</p>
            <p>Thank you.</p>
          </div>
        `;
        return sendEmail(parent.email, subject, htmlContent);
      });

      await Promise.allSettled(emailPromises);
    }

    // Send SMS if requested
    if (shouldSendSMS) {
      const parentUsers = await User.find({ _id: { $in: recipients } }).populate('parent');
      const smsPromises = parentUsers.map(parent => {
        const parentDoc = parent.parent;
        if (parentDoc && parentDoc.phone) {
          const smsContent = `Attendance Alert: Your child(ren) were absent on ${attendanceDate.toDateString()}. Please contact school.`;
          return sendSMS(parentDoc.phone, smsContent);
        }
      }).filter(Boolean);

      await Promise.allSettled(smsPromises);
    }

    res.status(201).json({
      message: 'Attendance alerts sent successfully',
      recipientsCount: recipients.length,
      absentStudentsCount: attendanceRecords.length,
      emailSent: shouldSendEmail,
      smsSent: shouldSendSMS
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
