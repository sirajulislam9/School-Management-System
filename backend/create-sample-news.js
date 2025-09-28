const mongoose = require('mongoose');
const News = require('./models/News');
const User = require('./models/User');
require('dotenv').config();

const sampleNews = [
  {
    title: "Welcome to Our New School Portal",
    content: "We are excited to announce the launch of our new school management portal. This platform will help streamline communication between teachers, students, and parents.",
    richContent: "<p>We are excited to announce the launch of our new school management portal. This platform will help streamline communication between teachers, students, and parents.</p><p>Key features include:</p><ul><li>Online assignment submission</li><li>Real-time attendance tracking</li><li>Direct messaging system</li><li>News and announcements</li></ul>",
    type: "academic",
    tags: ["portal", "launch", "communication"],
    published: true,
    layout: "single"
  },
  {
    title: "Annual Science Fair Winners Announced",
    content: "Congratulations to all participants in this year's Science Fair! The winners have been selected based on innovation, presentation, and scientific accuracy.",
    richContent: "<p>Congratulations to all participants in this year's Science Fair! The winners have been selected based on innovation, presentation, and scientific accuracy.</p><h3>Category Winners:</h3><ul><li><strong>Physics:</strong> Quantum Mechanics Project</li><li><strong>Chemistry:</strong> Sustainable Energy Solutions</li><li><strong>Biology:</strong> Genetic Research Study</li></ul>",
    type: "event",
    tags: ["science", "fair", "winners", "competition"],
    published: true,
    layout: "single"
  },
  {
    title: "New Computer Science Curriculum Introduced",
    content: "Starting next semester, we will be introducing an updated Computer Science curriculum that includes modern programming languages and emerging technologies.",
    richContent: "<p>Starting next semester, we will be introducing an updated Computer Science curriculum that includes modern programming languages and emerging technologies.</p><p>The new curriculum covers:</p><ul><li>Python and JavaScript programming</li><li>Web development fundamentals</li><li>Data structures and algorithms</li><li>Machine learning basics</li><li>Cybersecurity principles</li></ul>",
    type: "academic",
    tags: ["curriculum", "computer science", "technology"],
    published: true,
    layout: "single"
  },
  {
    title: "Sports Day 2024 - Registration Open",
    content: "Registration is now open for Sports Day 2024! Join us for a day of athletic competition and school spirit.",
    richContent: "<p>Registration is now open for Sports Day 2024! Join us for a day of athletic competition and school spirit.</p><p>Events include:</p><ul><li>Track and field</li><li>Team sports (basketball, soccer, volleyball)</li><li>Individual competitions</li><li>Fun activities for all ages</li></ul><p>Registration deadline: March 15, 2024</p>",
    type: "event",
    tags: ["sports", "competition", "registration"],
    published: true,
    layout: "single"
  },
  {
    title: "Library Expansion Project Completed",
    content: "We are pleased to announce the completion of our library expansion project. The new facilities include modern study areas and expanded digital resources.",
    richContent: "<p>We are pleased to announce the completion of our library expansion project. The new facilities include modern study areas and expanded digital resources.</p><p>New features:</p><ul><li>Digital media lab</li><li>Quiet study pods</li><li>Expanded e-book collection</li><li>Research consultation rooms</li><li>Modern computer workstations</li></ul>",
    type: "academic",
    tags: ["library", "expansion", "resources"],
    published: true,
    layout: "single"
  }
];

async function createSampleNews() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    console.log('Connected to MongoDB');

    // Get admin user for author
    const adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      console.log('No admin user found. Please create admin user first.');
      return;
    }

    for (const newsData of sampleNews) {
      // Check if news already exists
      const existingNews = await News.findOne({ title: newsData.title });
      if (existingNews) {
        console.log(`News "${newsData.title}" already exists, skipping...`);
        continue;
      }

      // Create news article
      const news = new News({
        ...newsData,
        author: adminUser._id,
        publishedAt: new Date()
      });

      await news.save();
      console.log(`Created news: ${newsData.title}`);
    }

    console.log('\n✅ Sample news created successfully!');
    console.log('You can now see news articles on the main dashboard at http://localhost:5175');

  } catch (error) {
    console.error('Error creating sample news:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the script
createSampleNews();