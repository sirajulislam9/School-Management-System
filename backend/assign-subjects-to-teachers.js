const mongoose = require('mongoose');
const Teacher = require('./models/Teacher');
const Subject = require('./models/Subject');
require('dotenv').config();

async function assignSubjectsToTeachers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Fetch all subjects
    const allSubjects = await Subject.find({});
    console.log(`Found ${allSubjects.length} subjects in database`);

    // Create subject name to subject object map
    const subjectMap = new Map();
    allSubjects.forEach(subject => {
      subjectMap.set(subject.name.toLowerCase(), subject);
    });

    // Fetch all teachers
    const teachers = await Teacher.find({});
    console.log(`Found ${teachers.length} teachers to update`);

    // Subject assignment logic based on research subject
    const subjectAssignments = {
      // Computer Science related
      'computer': ['Computer Science', 'Computing', 'Data Structures', 'Algorithms', 'Machine Learning'],
      'ai': ['Computer Science', 'Machine Learning', 'Data Structures', 'Algorithms'],
      'machine learning': ['Machine Learning', 'Computer Science', 'Data Structures'],
      'data': ['Data Structures', 'Computer Science', 'Mathematics', 'Statistics'],
      'algorithm': ['Algorithms', 'Computer Science', 'Data Structures'],

      // Mathematics related
      'mathematics': ['Mathematics', 'Statistics', 'Calculus', 'Linear Algebra'],
      'math': ['Mathematics', 'Statistics', 'Calculus', 'Linear Algebra'],
      'statistics': ['Statistics', 'Mathematics', 'Data Structures'],
      'calculus': ['Calculus', 'Mathematics'],
      'algebra': ['Linear Algebra', 'Mathematics'],

      // Physics related
      'physics': ['Physics', 'Quantum Physics', 'Thermodynamics', 'Electronics'],
      'quantum': ['Quantum Physics', 'Physics'],
      'thermodynamics': ['Thermodynamics', 'Physics'],
      'electronics': ['Electronics', 'Physics'],

      // English/Literature related
      'english': ['English', 'English Literature', 'Creative Writing', 'Journalism'],
      'literature': ['English Literature', 'English', 'Creative Writing'],
      'creative writing': ['Creative Writing', 'English Literature', 'English'],
      'journalism': ['Journalism', 'English'],

      // Science related
      'science': ['Science', 'Combined Science', 'Physics', 'Chemistry', 'Biology'],
      'chemistry': ['Chemistry', 'Combined Science', 'Science'],
      'biology': ['Biology', 'Combined Science', 'Science'],
      'combined science': ['Combined Science', 'Science', 'Physics', 'Chemistry', 'Biology'],

      // History/Geography
      'history': ['History'],
      'geography': ['Geography'],

      // Arts
      'art': ['Art and Design'],
      'design': ['Art and Design', 'Design and Technology'],
      'music': ['Music'],
      'drama': ['Drama'],

      // Business/Economics
      'business': ['Business Studies', 'Economics'],
      'economics': ['Economics', 'Business Studies'],
      'psychology': ['Psychology'],
      'sociology': ['Sociology'],

      // Languages
      'language': ['Modern Foreign Languages'],
      'foreign': ['Modern Foreign Languages'],

      // PE/Religious Education
      'physical': ['Physical Education'],
      'education': ['Physical Education', 'Religious Education'],
      'religious': ['Religious Education']
    };

    let updatedCount = 0;

    for (const teacher of teachers) {
      console.log(`\nProcessing teacher: ${teacher.name}`);
      console.log(`Current subjects: ${teacher.subjects?.join(', ') || 'None'}`);
      console.log(`Research subject: ${teacher.researchSubject}`);

      let assignedSubjects = [];

      // If teacher already has subjects, skip or update
      // For now, we'll update all teachers to ensure they have appropriate subjects
      // Comment out the skip logic to force update
      // if (teacher.subjects && teacher.subjects.length > 0) {
      //   console.log('Teacher already has subjects assigned, skipping...');
      //   continue;
      // }

      // Try to match based on research subject
      const researchSubject = teacher.researchSubject?.toLowerCase() || '';
      let matched = false;

      for (const [keyword, subjects] of Object.entries(subjectAssignments)) {
        if (researchSubject.includes(keyword)) {
          // Filter subjects that exist in database
          assignedSubjects = subjects.filter(subjectName =>
            subjectMap.has(subjectName.toLowerCase())
          );
          if (assignedSubjects.length > 0) {
            matched = true;
            console.log(`Matched keyword "${keyword}", assigning: ${assignedSubjects.join(', ')}`);
            break;
          }
        }
      }

      // If no match found, assign general subjects (English, Mathematics, Science)
      if (!matched) {
        assignedSubjects = ['English', 'Mathematics', 'Science'].filter(subjectName =>
          subjectMap.has(subjectName.toLowerCase())
        );
        console.log(`No specific match found, assigning general subjects: ${assignedSubjects.join(', ')}`);
      }

      // Ensure assigned subjects exist in database
      assignedSubjects = assignedSubjects.filter(subjectName =>
        subjectMap.has(subjectName.toLowerCase())
      );

      if (assignedSubjects.length === 0) {
        console.log('No valid subjects found to assign, skipping...');
        continue;
      }

      // Update teacher with assigned subjects
      teacher.subjects = assignedSubjects;
      await teacher.save();
      updatedCount++;
      console.log(`✅ Updated teacher ${teacher.name} with subjects: ${assignedSubjects.join(', ')}`);
    }

    console.log(`\n✅ Subject assignment completed!`);
    console.log(`Updated ${updatedCount} teachers`);
    console.log(`Total teachers processed: ${teachers.length}`);

  } catch (error) {
    console.error('Error assigning subjects to teachers:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the script
assignSubjectsToTeachers();