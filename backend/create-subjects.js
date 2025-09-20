const mongoose = require('mongoose');
const Subject = require('./models/Subject');
const subjectLists = require('./data/subjects');
require('dotenv').config();

async function createSubjects() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/school-portal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Clear existing subjects
    await Subject.deleteMany({});
    console.log('Cleared existing subjects');

    // Create subjects from predefined lists
    const allSubjects = [];

    Object.keys(subjectLists).forEach(level => {
      subjectLists[level].forEach(subject => {
        allSubjects.push({
          name: subject.name,
          type: subject.type,
          papers: subject.papers,
          applicableClassLevels: subject.applicableClassLevels
        });
      });
    });

    // Remove duplicates based on name
    const uniqueSubjects = allSubjects.filter((subject, index, self) =>
      index === self.findIndex(s => s.name === subject.name)
    );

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