const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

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
app.use('/api/carousels', require('./routes/carousels'));

app.get('/', (req, res) => res.send('API running'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));