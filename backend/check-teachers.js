const mongoose = require('mongoose');
const Teacher = require('./models/Teacher');
require('dotenv').config();

async function checkTeachers() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const teachers = await Teacher.find({}, 'name teacherId');
    console.log('\nAvailable teachers for login:');
    console.log('===============================');
    teachers.forEach(teacher => {
      console.log(`Name: ${teacher.name}`);
      console.log(`Teacher ID: ${teacher.teacherId}`);
      console.log(`Password: password123`);
      console.log('-------------------------------');
    });

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkTeachers();