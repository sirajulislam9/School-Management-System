const mongoose = require('mongoose');
const Fee = require('./models/Fee');
const Student = require('./models/Student');
const Class = require('./models/Class');
require('dotenv').config();

async function createSampleFees() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/school-portal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Get all students
    const students = await Student.find({}).populate('user');
    console.log(`Found ${students.length} students`);

    // Get all classes
    const classes = await Class.find({});
    console.log(`Found ${classes.length} classes`);

    const currentYear = new Date().getFullYear();
    const academicYear = `${currentYear}-${currentYear + 1}`;

    const feeTypes = [
      { feeType: 'Tuition Fee', amount: 500, description: 'Monthly tuition fee' },
      { feeType: 'Library Fee', amount: 50, description: 'Library access fee' },
      { feeType: 'Sports Fee', amount: 30, description: 'Sports and activities fee' },
      { feeType: 'Transportation Fee', amount: 100, description: 'School bus fee' },
      { feeType: 'Examination Fee', amount: 80, description: 'Exam registration fee' }
    ];

    for (const student of students) {
      // Find the class for this student
      const studentClass = classes.find(cls => cls.level === student.class && cls.section === student.section);
      if (!studentClass) {
        console.log(`No class found for student ${student.name} (${student.class} ${student.section})`);
        continue;
      }

      // Create 2-3 fees per student
      const numFees = Math.floor(Math.random() * 2) + 2; // 2 or 3 fees
      for (let i = 0; i < numFees; i++) {
        const feeType = feeTypes[Math.floor(Math.random() * feeTypes.length)];
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + (i + 1) * 30); // Spread over months

        const invoiceNumber = await Fee.generateInvoiceNumber();

        const fee = new Fee({
          student: student._id,
          class: studentClass._id,
          feeItems: [{
            feeType: feeType.feeType,
            amount: feeType.amount,
            description: feeType.description
          }],
          totalAmount: feeType.amount,
          dueDate,
          description: `${feeType.feeType} for ${student.name}`,
          academicYear,
          semester: 'fall',
          invoiceNumber,
          payableDate: dueDate,
          memoNumber: `MEMO-${invoiceNumber.split('-')[2]}`
        });

        await fee.save();
        console.log(`Created fee for ${student.name}: ${feeType.feeType} - $${feeType.amount}`);
      }
    }

    console.log('\n✅ Sample fees created successfully!');

  } catch (error) {
    console.error('Error creating sample fees:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the script
createSampleFees();