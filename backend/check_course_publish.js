const mongoose = require('mongoose');
const Course = require('./models/Course');

async function checkCourses() {
  try {
    await mongoose.connect('mongodb://localhost:27017/school-portal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    const allCourses = await Course.find({}, 'title isPublished teacher').populate('teacher', 'name');
    console.log(`\nTotal courses: ${allCourses.length}`);

    const publishedCourses = allCourses.filter(course => course.isPublished);
    const unpublishedCourses = allCourses.filter(course => !course.isPublished);

    console.log(`Published courses: ${publishedCourses.length}`);
    console.log(`Unpublished courses: ${unpublishedCourses.length}`);

    if (publishedCourses.length > 0) {
      console.log('\nPublished courses:');
      publishedCourses.forEach(course => {
        console.log(`- ${course.title} (Teacher: ${course.teacher?.name || 'Unknown'})`);
      });
    }

    if (unpublishedCourses.length > 0) {
      console.log('\nUnpublished courses:');
      unpublishedCourses.forEach(course => {
        console.log(`- ${course.title} (Teacher: ${course.teacher?.name || 'Unknown'})`);
      });
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.connection.close();
  }
}

checkCourses();