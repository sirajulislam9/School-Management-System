const mongoose = require('mongoose');
const User = require('./models/User');
const Student = require('./models/Student');
const Class = require('./models/Class');
const Subject = require('./models/Subject');
const Role = require('./models/Role');
require('dotenv').config();

const sampleStudents = [
  // Year 1 Students
  { name: "Alice Johnson", email: "alice.johnson@student.edu", class: "Year 1", section: "A", rollNumber: "001", gender: "Female" },
  { name: "Bob Smith", email: "bob.smith@student.edu", class: "Year 1", section: "A", rollNumber: "002", gender: "Male" },
  { name: "Charlie Brown", email: "charlie.brown@student.edu", class: "Year 1", section: "A", rollNumber: "003", gender: "Male" },
  { name: "Diana Prince", email: "diana.prince@student.edu", class: "Year 1", section: "A", rollNumber: "004", gender: "Female" },
  { name: "Edward Norton", email: "edward.norton@student.edu", class: "Year 1", section: "A", rollNumber: "005", gender: "Male" },

  // Year 2 Students
  { name: "Fiona Green", email: "fiona.green@student.edu", class: "Year 2", section: "A", rollNumber: "001", gender: "Female" },
  { name: "George Wilson", email: "george.wilson@student.edu", class: "Year 2", section: "A", rollNumber: "002", gender: "Male" },
  { name: "Helen Davis", email: "helen.davis@student.edu", class: "Year 2", section: "A", rollNumber: "003", gender: "Female" },
  { name: "Ian Clark", email: "ian.clark@student.edu", class: "Year 2", section: "A", rollNumber: "004", gender: "Male" },
  { name: "Julia Evans", email: "julia.evans@student.edu", class: "Year 2", section: "A", rollNumber: "005", gender: "Female" },

  // Year 3 Students
  { name: "Kevin Moore", email: "kevin.moore@student.edu", class: "Year 3", section: "A", rollNumber: "001", gender: "Male" },
  { name: "Laura Taylor", email: "laura.taylor@student.edu", class: "Year 3", section: "A", rollNumber: "002", gender: "Female" },
  { name: "Michael Anderson", email: "michael.anderson@student.edu", class: "Year 3", section: "A", rollNumber: "003", gender: "Male" },
  { name: "Nancy White", email: "nancy.white@student.edu", class: "Year 3", section: "A", rollNumber: "004", gender: "Female" },
  { name: "Oliver Harris", email: "oliver.harris@student.edu", class: "Year 3", section: "A", rollNumber: "005", gender: "Male" },

  // Year 4 Students
  { name: "Paula Martin", email: "paula.martin@student.edu", class: "Year 4", section: "A", rollNumber: "001", gender: "Female" },
  { name: "Quinn Rodriguez", email: "quinn.rodriguez@student.edu", class: "Year 4", section: "A", rollNumber: "002", gender: "Male" },
  { name: "Rachel Garcia", email: "rachel.garcia@student.edu", class: "Year 4", section: "A", rollNumber: "003", gender: "Female" },
  { name: "Steven Lee", email: "steven.lee@student.edu", class: "Year 4", section: "A", rollNumber: "004", gender: "Male" },
  { name: "Tina Walker", email: "tina.walker@student.edu", class: "Year 4", section: "A", rollNumber: "005", gender: "Female" },

  // Year 5 Students
  { name: "Ursula Hall", email: "ursula.hall@student.edu", class: "Year 5", section: "A", rollNumber: "001", gender: "Female" },
  { name: "Victor Young", email: "victor.young@student.edu", class: "Year 5", section: "A", rollNumber: "002", gender: "Male" },
  { name: "Wendy King", email: "wendy.king@student.edu", class: "Year 5", section: "A", rollNumber: "003", gender: "Female" },
  { name: "Xavier Wright", email: "xavier.wright@student.edu", class: "Year 5", section: "A", rollNumber: "004", gender: "Male" },
  { name: "Yvonne Lopez", email: "yvonne.lopez@student.edu", class: "Year 5", section: "A", rollNumber: "005", gender: "Female" },

  // Year 6 Students
  { name: "Zachary Hill", email: "zachary.hill@student.edu", class: "Year 6", section: "A", rollNumber: "001", gender: "Male" },
  { name: "Amanda Scott", email: "amanda.scott@student.edu", class: "Year 6", section: "A", rollNumber: "002", gender: "Female" },
  { name: "Brandon Adams", email: "brandon.adams@student.edu", class: "Year 6", section: "A", rollNumber: "003", gender: "Male" },
  { name: "Catherine Baker", email: "catherine.baker@student.edu", class: "Year 6", section: "A", rollNumber: "004", gender: "Female" },
  { name: "Daniel Carter", email: "daniel.carter@student.edu", class: "Year 6", section: "A", rollNumber: "005", gender: "Male" }
];

async function createSampleStudents() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/school-portal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Get the Student role
    const studentRole = await Role.findOne({ name: 'Student' });
    if (!studentRole) {
      console.log('Student role not found. Please run create-roles-permissions.js first.');
      return;
    }

    // Get all classes and subjects
    const classes = await Class.find({});
    const subjects = await Subject.find({});

    console.log(`Found ${classes.length} classes and ${subjects.length} subjects`);

    for (const studentData of sampleStudents) {
      // Check if user already exists
      const existingUser = await User.findOne({ email: studentData.email });
      if (existingUser) {
        console.log(`User ${studentData.email} already exists, skipping...`);
        continue;
      }

      // Create user account
      const hashedPassword = await require('bcryptjs').hash('password123', 10);
      const user = new User({
        name: studentData.name,
        email: studentData.email,
        password: hashedPassword,
        role: studentRole._id
      });

      await user.save();
      console.log(`Created user: ${studentData.name}`);

      // Generate student ID
      const studentId = await Student.generateNextId(studentData.class);

      // Generate login code
      const loginCode = Student.generateLoginCode();

      // Find class document
      const classDoc = await Class.findOne({
        level: studentData.class,
        section: studentData.section
      });

      // Get subjects for this class
      let studentSubjects = [];
      if (classDoc && classDoc.subjects) {
        studentSubjects = classDoc.subjects.map(subjectId => ({
          subject: subjectId,
          paper: '1st' // Default to 1st paper
        }));
      }

      // Create student profile
      const student = new Student({
        user: user._id,
        studentId,
        name: studentData.name,
        class: studentData.class,
        section: studentData.section,
        rollNumber: studentData.rollNumber,
        gender: studentData.gender,
        email: studentData.email,
        subjects: studentSubjects,
        loginCode,
        dateOfBirth: new Date(2010, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1), // Random birth date
        address: `${Math.floor(Math.random() * 1000) + 1} ${['Main St', 'Oak Ave', 'Pine Rd', 'Elm St', 'Maple Dr'][Math.floor(Math.random() * 5)]}, City, State`,
        contactNumber: `+1-555-${String(Math.floor(Math.random() * 9000) + 1000).padStart(4, '0')}`,
        parentContact: `+1-555-${String(Math.floor(Math.random() * 9000) + 1000).padStart(4, '0')}`
      });

      await student.save();
      console.log(`Created student profile: ${studentData.name} (${studentId}) with ${studentSubjects.length} subjects`);

      // Add student to class
      if (classDoc) {
        if (!classDoc.students.includes(user._id)) {
          classDoc.students.push(user._id);
          await classDoc.save();
        }
      }
    }

    console.log('\n✅ Sample students created successfully!');
    console.log('Student login credentials:');
    console.log('- All students: password123');
    console.log('- Login codes are generated uniquely for each student');
    console.log('\nYou can now run create-parents.js to assign students to parents.');

  } catch (error) {
    console.error('Error creating sample students:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the script
createSampleStudents();