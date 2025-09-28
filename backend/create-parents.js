const mongoose = require('mongoose');
const User = require('./models/User');
const Parent = require('./models/Parent');
const Student = require('./models/Student');
require('dotenv').config();

const sampleParents = [
  {
    name: "John Smith",
    email: "john.smith@email.com",
    password: "password123",
    phone: "+1-555-0105",
    address: "123 Main Street, City, State",
    occupation: "Software Engineer",
    relationship: "father",
    children: [] // Will be populated with student IDs
  },
  {
    name: "Sarah Johnson",
    email: "sarah.johnson@email.com",
    password: "password123",
    phone: "+1-555-0106",
    address: "456 Oak Avenue, City, State",
    occupation: "Teacher",
    relationship: "mother",
    children: []
  },
  {
    name: "Michael Brown",
    email: "michael.brown@email.com",
    password: "password123",
    phone: "+1-555-0107",
    address: "789 Pine Road, City, State",
    occupation: "Business Owner",
    relationship: "father",
    children: []
  }
];

async function createSampleParents() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/school-portal', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Get all students to assign as children
    const students = await Student.find({}).populate('user');
    console.log(`Found ${students.length} students in database`);

    for (let i = 0; i < sampleParents.length; i++) {
      const parentData = sampleParents[i];

      // Check if user already exists
      const existingUser = await User.findOne({ email: parentData.email });
      if (existingUser) {
        console.log(`User ${parentData.email} already exists, skipping...`);
        continue;
      }

      // Create user account
      const hashedPassword = await require('bcryptjs').hash(parentData.password, 10);
      const user = new User({
        name: parentData.name,
        email: parentData.email,
        password: hashedPassword,
        role: 'parent'
      });

      await user.save();
      console.log(`Created user: ${parentData.name}`);

      // Assign children (distribute students among parents)
      const childrenForParent = [];
      for (let j = i; j < students.length; j += sampleParents.length) {
        childrenForParent.push(students[j].user._id);
      }

      // Create parent profile
      const parent = new Parent({
        user: user._id,
        name: parentData.name,
        email: parentData.email,
        phone: parentData.phone,
        address: parentData.address,
        occupation: parentData.occupation,
        relationship: parentData.relationship,
        children: childrenForParent
      });

      await parent.save();
      console.log(`Created parent profile: ${parentData.name} with ${childrenForParent.length} children`);

      // Update students to include parent relationship
      for (const childId of childrenForParent) {
        await Student.findOneAndUpdate(
          { user: childId },
          {
            $push: {
              parents: {
                parent: user._id,
                relationship: parentData.relationship,
                isPrimary: true
              }
            }
          }
        );
      }
    }

    console.log('\n✅ Sample parents created successfully!');
    console.log('Parent login credentials:');
    sampleParents.forEach(parent => {
      console.log(`- ${parent.email}: ${parent.password}`);
    });
    console.log('\nYou can now access the parent portal at http://localhost:5175/parent/login');

  } catch (error) {
    console.error('Error creating sample parents:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the script
createSampleParents();