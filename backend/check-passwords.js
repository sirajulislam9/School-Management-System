const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function checkPasswords() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const users = await User.find({ role: 'teacher' }, 'name email password');
    console.log('\nTeacher passwords:');
    console.log('==================');
    users.forEach(user => {
      console.log(`Name: ${user.name}`);
      console.log(`Email: ${user.email}`);
      console.log(`Password hash: ${user.password}`);
      console.log('-------------------');
    });

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkPasswords();