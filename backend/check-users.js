const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function checkUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log('Connected to MongoDB');

    // Check teachers
    const teachers = await User.find({ role: 'teacher' });
    console.log(`\nFound ${teachers.length} teachers:`);
    teachers.forEach(teacher => {
      console.log(`- ${teacher.name}: ID ${teacher._id}, teacherId: ${teacher.teacherId}`);
    });

  } catch (error) {
    console.error('Error checking users:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
  }
}

// Run the script
checkUsers();