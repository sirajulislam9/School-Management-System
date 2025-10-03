const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['teacher', 'student', 'admin', 'parent'], required: true },
  // Profile fields
  profileImage: { type: String }, // Base64 encoded image
  phone: { type: String },
  address: { type: String },
  bio: { type: String },
  // Student specific fields
  enrolledClasses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Class' }],
  // Teacher specific fields
  teachingClasses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Class' }],
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);