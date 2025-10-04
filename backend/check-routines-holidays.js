const mongoose = require('mongoose');
const Routine = require('./models/Routine');
const Holiday = require('./models/Holiday');
require('dotenv').config();

async function checkData() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log('Connected to MongoDB');

    // Check routines
    const routines = await Routine.find({});
    console.log(`\nFound ${routines.length} routines:`);
    routines.forEach(routine => {
      console.log(`- ${routine.dayOfWeek} Period ${routine.period}: Subject ID ${routine.subject} (${routine.classLevel}) - Teacher ID: ${routine.teacher}`);
    });

    // Check holidays
    const holidays = await Holiday.find({});
    console.log(`\nFound ${holidays.length} holidays:`);
    holidays.forEach(holiday => {
      console.log(`- ${holiday.title}: ${holiday.startDate.toDateString()} - ${holiday.endDate ? holiday.endDate.toDateString() : 'Single day'}`);
    });

  } catch (error) {
    console.error('Error checking data:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
  }
}

// Run the script
checkData();
