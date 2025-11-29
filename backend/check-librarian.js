const mongoose = require('mongoose');
const Librarian = require('./models/Librarian');

async function checkLibrarian() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/school-portal');
    console.log('Connected to MongoDB');

    // Find all librarians
    const librarians = await Librarian.find();
    console.log('Found librarians:', librarians.length);

    librarians.forEach((librarian, index) => {
      console.log(`\nLibrarian ${index + 1}:`);
      console.log('Name:', librarian.name);
      console.log('Email:', librarian.email);
      console.log('Librarian Code:', librarian.librarianCode);
      console.log('User ID:', librarian.user);
    });

  } catch (error) {
    console.error('Error checking librarian:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

module.exports = checkLibrarian;

// Run if called directly
if (require.main === module) {
  require('dotenv').config();
  checkLibrarian();
}