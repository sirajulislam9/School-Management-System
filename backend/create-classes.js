const mongoose = require('mongoose');
const Class = require('./models/Class');
const Subject = require('./models/Subject');
const User = require('./models/User');
const classesData = require('./data/classes');
require('dotenv').config();

async function createClasses() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/school-portal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Clear existing classes
    await Class.deleteMany({});
    console.log('Cleared existing classes');

    // Get all teachers
    const teachers = await User.find({ role: 'teacher' });
    if (teachers.length === 0) {
      console.log('No teachers found. Please run create-sample-teachers.js first.');
      return;
    }

    // Get all subjects
    const subjects = await Subject.find({});
    if (subjects.length === 0) {
      console.log('No subjects found. Please run create-subjects.js first.');
      return;
    }

    // Create classes
    for (let i = 0; i < classesData.length; i++) {
      const classData = classesData[i];
      const level = classData.level;

      // Find subjects applicable to this class level
      const applicableSubjects = subjects.filter(subject =>
        subject.applicableClassLevels && subject.applicableClassLevels.includes(level)
      );

      // Assign a teacher (cycle through available teachers)
      const teacher = teachers[i % teachers.length];

      const newClass = new Class({
        name: classData.name,
        level: level,
        subjects: applicableSubjects.map(s => s._id),
        teacher: teacher._id
      });

      await newClass.save();
      console.log(`Created class: ${classData.name} with ${applicableSubjects.length} subjects`);
    }

    console.log('Classes seeding completed successfully');
  } catch (error) {
    console.error('Error seeding classes:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

createClasses();