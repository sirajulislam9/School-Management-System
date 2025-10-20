const mongoose = require('mongoose');
const User = require('./models/User');
const Teacher = require('./models/Teacher');
const Role = require('./models/Role');
require('dotenv').config();

const sampleTeachers = [
  {
    name: "Dr. Sarah Johnson",
    email: "sarah.johnson@school.edu",
    password: "password123",
    educationQualification: "Ph.D. in Computer Science",
    researchSubject: "Artificial Intelligence & Machine Learning",
    researchProfileLinks: [
      { title: "Google Scholar", url: "https://scholar.google.com/sarah-johnson" },
      { title: "ResearchGate", url: "https://researchgate.net/sarah-johnson" }
    ],
    contactNumber: "+1-555-0101",
    bio: "Experienced computer science professor with 15+ years in AI research and teaching.",
    subjects: ["Computer Science", "Data Structures", "Algorithms", "Machine Learning"],
    experience: 15,
    rank: "Senior Teacher",
    socialLinks: {
      linkedin: "https://linkedin.com/in/sarah-johnson",
      twitter: "https://twitter.com/sarahjohnson",
      youtube: "https://youtube.com/@sarahjohnson"
    }
  },
  {
    name: "Prof. Michael Chen",
    email: "michael.chen@school.edu",
    password: "password123",
    educationQualification: "M.Sc. in Mathematics",
    researchSubject: "Applied Mathematics & Statistics",
    researchProfileLinks: [
      { title: "Academic Profile", url: "https://university.edu/michael-chen" }
    ],
    contactNumber: "+1-555-0102",
    bio: "Mathematics professor specializing in applied statistics and data analysis.",
    subjects: ["Mathematics", "Statistics", "Calculus", "Linear Algebra"],
    experience: 12,
    rank: "Assistant Teacher",
    socialLinks: {
      linkedin: "https://linkedin.com/in/michael-chen"
    }
  },
  {
    name: "Dr. Emily Rodriguez",
    email: "emily.rodriguez@school.edu",
    password: "password123",
    educationQualification: "Ph.D. in Physics",
    researchSubject: "Quantum Physics & Nanotechnology",
    researchProfileLinks: [
      { title: "ORCID Profile", url: "https://orcid.org/0000-0000-0000-0001" },
      { title: "Research Publications", url: "https://university.edu/emily-rodriguez/publications" }
    ],
    contactNumber: "+1-555-0103",
    bio: "Physics professor with expertise in quantum mechanics and nanotechnology research.",
    subjects: ["Physics", "Quantum Physics", "Thermodynamics", "Electronics"],
    experience: 18,
    rank: "Principal",
    socialLinks: {
      linkedin: "https://linkedin.com/in/emily-rodriguez",
      youtube: "https://youtube.com/@quantumphysics"
    }
  },
  {
    name: "Ms. Jennifer Park",
    email: "jennifer.park@school.edu",
    password: "password123",
    educationQualification: "M.A. in English Literature",
    researchSubject: "Contemporary Literature & Creative Writing",
    researchProfileLinks: [
      { title: "Author Website", url: "https://jenniferpark-author.com" }
    ],
    contactNumber: "+1-555-0104",
    bio: "English literature professor and published author specializing in contemporary fiction.",
    subjects: ["English Literature", "Creative Writing", "Poetry", "Journalism"],
    experience: 10,
    rank: "Associate Teacher",
    socialLinks: {
      twitter: "https://twitter.com/jenniferpark",
      instagram: "https://instagram.com/jenniferpark_author"
    }
  }
];

async function createSampleTeachers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log('Connected to MongoDB');

    for (const teacherData of sampleTeachers) {
      // Check if user already exists
      const existingUser = await User.findOne({ email: teacherData.email });
      if (existingUser) {
        console.log(`User ${teacherData.email} already exists, skipping...`);
        continue;
      }

      // Create user account
      const hashedPassword = await require('bcryptjs').hash(teacherData.password, 10);
      const role = await Role.findOne({ name: 'Teacher' });
      if (!role) {
        console.log('Teacher role not found, skipping...');
        continue;
      }
      const user = new User({
        name: teacherData.name,
        email: teacherData.email,
        password: hashedPassword,
        role: role._id
      });

      await user.save();
      console.log(`Created user: ${teacherData.name}`);

      // Create teacher profile
      const teacher = new Teacher({
        user: user._id,
        name: teacherData.name,
        educationQualification: teacherData.educationQualification,
        researchSubject: teacherData.researchSubject,
        researchProfileLinks: teacherData.researchProfileLinks,
        joiningDate: new Date(),
        socialLinks: teacherData.socialLinks,
        contactNumber: teacherData.contactNumber,
        bio: teacherData.bio,
        subjects: teacherData.subjects,
        experience: teacherData.experience,
        rank: teacherData.rank
      });

      await teacher.save();
      console.log(`Created teacher profile: ${teacherData.name}`);
    }

    console.log('\n✅ Sample teachers created successfully!');
    console.log('You can now see teacher profiles on the main dashboard at http://localhost:5175');

  } catch (error) {
    console.error('Error creating sample teachers:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the script
createSampleTeachers();