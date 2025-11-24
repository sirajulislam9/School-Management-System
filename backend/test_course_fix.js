const mongoose = require('mongoose');
const Course = require('./models/Course');

async function testCourseDefault() {
  try {
    // Connect to database
    await mongoose.connect('mongodb://localhost:27017/school_management', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log('Connected to database');

    // Create a test course without explicitly setting isPublished
    const testCourse = new Course({
      title: 'Test Course - Auto Publish',
      description: 'This course should be published by default',
      subject: new mongoose.Types.ObjectId(), // dummy ID
      teacher: new mongoose.Types.ObjectId(), // dummy ID
      class: new mongoose.Types.ObjectId(), // dummy ID
      price: 100
    });

    await testCourse.save();
    console.log('Test course created');
    console.log('isPublished value:', testCourse.isPublished);

    // Clean up
    await Course.findByIdAndDelete(testCourse._id);
    console.log('Test course cleaned up');

    await mongoose.disconnect();
    console.log('Database connection closed');

  } catch (error) {
    console.error('Test failed:', error);
  }
}

testCourseDefault();