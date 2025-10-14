const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

app.use(cors());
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
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
    });

    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    console.log('⚠️  Server will continue running but database operations may fail');
  }
};

connectDB();

app.use('/api/auth', require('./routes/auth'));
app.use('/api/classes', require('./routes/classes'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/questions', require('./routes/questions'));
app.use('/api/notices', require('./routes/notices'));
app.use('/api/news', require('./routes/news'));
app.use('/api/teachers', require('./routes/teachers'));
app.use('/api/students', require('./routes/students'));
app.use('/api/subjects', require('./routes/subjects'));
app.use('/api/routines', require('./routes/routines'));
app.use('/api/parents', require('./routes/parents'));
app.use('/api/holidays', require('./routes/holidays'));
app.use('/api/resources', require('./routes/resources'));
app.use('/api/hero-sliders', require('./routes/hero-sliders'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/carousels', require('./routes/carousels'));

app.get('/', (req, res) => res.send('API running'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));