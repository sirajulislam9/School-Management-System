const mongoose = require('mongoose');
const Course = require('./models/Course');

async function check() {
  try {
    await mongoose.connect('mongodb://localhost:27017/school-portal');
    const courses = await Course.find({}, 'title isPublished');
    console.log(`Found ${courses.length} courses`);
    courses.forEach(c => console.log(`${c.title}: ${c.isPublished}`));
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.connection.close();
  }
}

check();