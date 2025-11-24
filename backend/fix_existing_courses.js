const mongoose = require('mongoose');
const Course = require('./models/Course');

async function fixExistingCourses() {
  try {
    // Connect to MongoDB
    await mongoose.connect('mongodb://localhost:27017/school-portal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Update all courses to be published
    const result = await Course.updateMany(
      { isPublished: false }, // Only update courses that are not published
      { $set: { isPublished: true } }
    );

    console.log(`Updated ${result.modifiedCount} courses to published status`);

    // Get total count of published courses
    const publishedCount = await Course.countDocuments({ isPublished: true });
    console.log(`Total published courses: ${publishedCount}`);

    // List all courses for verification
    const allCourses = await Course.find({}, 'title isPublished teacher').populate('teacher', 'name');
    console.log('\nAll courses:');
    allCourses.forEach(course => {
      console.log(`- ${course.title} (Published: ${course.isPublished}) - Teacher: ${course.teacher?.name || 'Unknown'}`);
    });

  } catch (error) {
    console.error('Error fixing courses:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

fixExistingCourses();