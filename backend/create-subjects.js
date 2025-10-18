const mongoose = require('mongoose');
const Subject = require('./models/Subject');
const subjects = require('./data/subjects');
require('dotenv').config();

async function createSubjects() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Clear existing subjects
    await Subject.deleteMany({});
    console.log('Cleared existing subjects');

    // Create subjects from the subjects array
    const allSubjects = subjects.map(subject => ({
      name: subject.name,
      type: subject.type,
      papers: subject.papers,
      applicableClassLevels: subject.applicableClassLevels
    }));

    // Merge applicableClassLevels for subjects with the same name and type
    const subjectMap = new Map();

    allSubjects.forEach(subject => {
      const key = `${subject.name}-${subject.type}`;
      if (subjectMap.has(key)) {
        // Merge applicableClassLevels
        const existing = subjectMap.get(key);
        existing.applicableClassLevels = [...new Set([...existing.applicableClassLevels, ...subject.applicableClassLevels])];
      } else {
        subjectMap.set(key, { ...subject });
      }
    });

    const uniqueSubjects = Array.from(subjectMap.values());

    await Subject.insertMany(uniqueSubjects);
    console.log(`Created ${uniqueSubjects.length} subjects`);

    console.log('Subjects seeding completed successfully');
  } catch (error) {
    console.error('Error seeding subjects:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

createSubjects();