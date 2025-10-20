const mongoose = require('mongoose');

const SubjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['core', 'optional'], required: true }, // Optional, for Year 12/13 only
  applicableClassLevels: [{
    type: String,
    required: true,
    enum: ['Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13']
  }],
  teachers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' }] // Subject has teachers
}, { timestamps: true });

module.exports = mongoose.model('Subject', SubjectSchema);