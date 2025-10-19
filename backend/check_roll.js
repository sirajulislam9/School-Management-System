const mongoose = require('mongoose');
const Student = require('./models/Student');

async function checkRollNumbers() {
  try {
    await mongoose.connect('mongodb+srv://db_madrasha:3YzGDoxbAbVOQ2eV@cluster1.ldkpfdc.mongodb.net/school-portal?retryWrites=true&w=majority&appName=Cluster1', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log('Checking student roll numbers...');
    const students = await Student.find({}, 'name studentId rollNumber').limit(10);

    console.log('Sample students:');
    students.forEach(student => {
      console.log(`Name: ${student.name}, ID: ${student.studentId}, Roll: ${student.rollNumber || 'NULL'}`);
    });

    // Check if rollNumber field exists
    const studentWithRoll = await Student.findOne({ rollNumber: { $exists: true, $ne: null } });
    console.log('Student with rollNumber:', studentWithRoll ? 'YES' : 'NO');

    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
  }
}

checkRollNumbers();