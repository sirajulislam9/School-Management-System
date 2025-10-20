const mongoose = require('mongoose');
const User = require('./models/User');
const Role = require('./models/Role');
require('dotenv').config();

async function fixUserRoles() {
  try {
    await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log('Connected to MongoDB');

    // Find all users
    const allUsers = await User.find({});

    console.log(`Found ${allUsers.length} users total`);

    const usersWithoutRole = allUsers.filter(user => !user.role);

    console.log(`Found ${usersWithoutRole.length} users without role`);

    for (const user of usersWithoutRole) {
      // Check if user has teacher profile
      const Teacher = require('./models/Teacher');
      const teacher = await Teacher.findOne({ user: user._id });
      if (teacher) {
        const role = await Role.findOne({ name: 'Teacher' });
        if (role) {
          user.role = role._id;
          await user.save();
          console.log(`Set role Teacher for user ${user.name}`);
        }
        continue;
      }

      // Check if user has student profile
      const Student = require('./models/Student');
      const student = await Student.findOne({ user: user._id });
      if (student) {
        const role = await Role.findOne({ name: 'Student' });
        if (role) {
          user.role = role._id;
          await user.save();
          console.log(`Set role Student for user ${user.name}`);
        }
        continue;
      }

      // Check if user has parent profile
      const Parent = require('./models/Parent');
      const parent = await Parent.findOne({ user: user._id });
      if (parent) {
        const role = await Role.findOne({ name: 'Parent' });
        if (role) {
          user.role = role._id;
          await user.save();
          console.log(`Set role Parent for user ${user.name}`);
        }
        continue;
      }

      console.log(`No profile found for user ${user.name}, skipping`);
    }

    console.log('Role fix completed');
  } catch (error) {
    console.error('Error fixing roles:', error);
  } finally {
    await mongoose.connection.close();
  }
}

fixUserRoles();