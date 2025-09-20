const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['main', 'optional'], required: true },
  papers: {
    type: String,
    enum: ['1st', '2nd'],
    required: false,
    default: undefined
  }, // Optional, for SSC/HSC only
  applicableClassLevels: [{
    type: String,
    required: true,
    enum: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'HSC']
  }],
}, { timestamps: true });

module.exports = mongoose.model('Subject', subjectSchema);