const mongoose = require('mongoose');
const User = require('./models/User');

mongoose.connect('mongodb://localhost:27017/school-management')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const users = await User.find({}).select('name email role');
    console.log('All users:');
    users.forEach(user => {
      console.log(`${user.name} (${user.email}) - ${user.role}`);
    });
    
    const teachers = await User.find({role: 'Teacher'}).select('name email role');
    console.log('\nTeachers:');
    teachers.forEach(teacher => {
      console.log(`${teacher.name} (${teacher.email}) - ${teacher.role}`);
    });
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });