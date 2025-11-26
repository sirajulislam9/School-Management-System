const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:5173"],
    methods: ["GET", "POST"]
  }
});

app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:5173"],
  credentials: true
}));
app.use(express.json());

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));

// Connect to MongoDB with better error handling
const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal';
    console.log('Attempting to connect to MongoDB...');

    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 60000, // Increased from 30s to 60s
      socketTimeoutMS: 60000, // Increased from 45s to 60s
      connectTimeoutMS: 60000, // Added connection timeout
      maxPoolSize: 10, // Connection pool size
      serverSelectionTimeoutMS: 60000, // Retry server selection for 60s
      heartbeatFrequencyMS: 10000, // Check server every 10s
    });

    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    console.log('⚠️  Server will continue running but database operations may fail');
  }
};

// Load all models to ensure they are registered
require('./models/Permission');
require('./models/Role');
require('./models/User');
require('./models/Teacher');
require('./models/Student');
require('./models/Parent');
require('./models/Subject');
require('./models/Class');
require('./models/Attendance');
require('./models/Fee');
require('./models/News');
require('./models/Notice');
require('./models/Message');
require('./models/Settings');
require('./models/Event');
require('./models/Holiday');
require('./models/Routine');
require('./models/Assignment');
require('./models/Result');
require('./models/Grade');
require('./models/ExamSchedule');
require('./models/Resource');
require('./models/Carousel');
require('./models/HeroSlider');
require('./models/Notification');
require('./models/FAQ');
require('./models/SupportTicket');
require('./models/RSVP');
require('./models/AttendanceReport');
require('./models/Course');
require('./models/Enrollment');
require('./models/Librarian');
require('./models/Book');
require('./models/Borrowing');
require('./models/Transport');
require('./models/Driver');
require('./models/TransportAssignment');
require('./models/TransportAdmin');

connectDB();
connectDB();

app.use('/api/auth', require('./routes/auth'));
app.use('/api/classes', require('./routes/classes'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/questions', require('./routes/questions'));
app.use('/api/notices', require('./routes/notices'));
app.use('/api/news', require('./routes/news'));
app.use('/api/teachers', require('./routes/teachers'));
app.use('/api/students', require('./routes/students'));
app.use('/api/parents', require('./routes/parents'));
app.use('/api/seed', require('./routes/seed'));
app.use('/api/subjects', require('./routes/subjects'));
app.use('/api/routines', require('./routes/routines'));
app.use('/api/parents', require('./routes/parents'));
app.use('/api/holidays', require('./routes/holidays'));
app.use('/api/resources', require('./routes/resources'));
app.use('/api/fees', require('./routes/fees'));
app.use('/api/hero-sliders', require('./routes/hero-sliders'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/carousels', require('./routes/carousels'));
app.use('/api/exam-schedules', require('./routes/examSchedules'));
app.use('/api/grades', require('./routes/grades'));
app.use('/api/results', require('./routes/results'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/events', require('./routes/events'));
app.use('/api/rsvps', require('./routes/rsvps'));
app.use('/api/support', require('./routes/support'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/enrollments', require('./routes/enrollments'));
app.use('/api/librarians', require('./routes/librarians'));
app.use('/api/books', require('./routes/books'));
app.use('/api/borrowings', require('./routes/borrowings'));
app.use('/api/transports', require('./routes/transports'));

// Socket.io connection handling
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // User authentication via socket
  socket.on('authenticate', (userId) => {
    connectedUsers.set(userId, socket.id);
    socket.userId = userId;
    console.log(`User ${userId} authenticated with socket ${socket.id}`);
  });

  // Handle real-time messaging
  socket.on('sendMessage', async (messageData) => {
    try {
      const Message = require('./models/Message');
      const message = new Message({
        sender: messageData.sender,
        receiver: messageData.receiver,
        subject: messageData.subject,
        content: messageData.content,
        messageType: messageData.messageType || 'general',
        priority: messageData.priority || 'normal',
        conversationId: messageData.conversationId
      });

      await message.save();
      await message.populate('sender', 'name role');
      await message.populate('receiver', 'name role');

      // Emit to receiver if online
      const receiverSocketId = connectedUsers.get(messageData.receiver);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('newMessage', message);
      }

      // Emit to sender
      socket.emit('messageSent', message);
    } catch (error) {
      socket.emit('messageError', { error: error.message });
    }
  });

  // Handle message read status
  socket.on('markAsRead', async (messageId) => {
    try {
      const Message = require('./models/Message');
      const message = await Message.findById(messageId);

      if (message && message.receiver.toString() === socket.userId) {
        message.isRead = true;
        message.readAt = new Date();
        await message.save();

        // Notify sender that message was read
        const senderSocketId = connectedUsers.get(message.sender.toString());
        if (senderSocketId) {
          io.to(senderSocketId).emit('messageRead', { messageId, readAt: message.readAt });
        }
      }
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  });

  // Handle typing indicators
  socket.on('typing', (data) => {
    const receiverSocketId = connectedUsers.get(data.receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('userTyping', {
        senderId: socket.userId,
        senderName: data.senderName
      });
    }
  });

  socket.on('stopTyping', (data) => {
    const receiverSocketId = connectedUsers.get(data.receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('userStopTyping', {
        senderId: socket.userId
      });
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    if (socket.userId) {
      connectedUsers.delete(socket.userId);
      console.log(`User ${socket.userId} disconnected`);
    }
    console.log('User disconnected:', socket.id);
  });
});

app.get('/', (req, res) => res.send('API running'));

// global error handler (add just before server.listen)
app.use((err, req, res, next) => {
  console.error('UNHANDLED ERROR:', err && err.stack ? err.stack : err);
  // send minimal safe error to client (you can expand during local dev)
  res.status(err?.status || 500).json({ error: err?.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));