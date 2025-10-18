const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  // School Information
  schoolName: {
    type: String,
    required: true,
    default: 'School Management System'
  },
  schoolAddress: {
    type: String,
    required: function() {
      // Only require schoolAddress when it's being explicitly set or updated
      return this.isModified('schoolAddress');
    },
    default: 'School Address Not Set'
  },
  schoolPhone: {
    type: String,
    default: ''
  },
  schoolEmail: {
    type: String,
    default: ''
  },
  schoolWebsite: {
    type: String,
    default: ''
  },
  schoolLogo: {
    type: String, // URL or path to logo
    default: ''
  },

  // Academic Year Configuration
  currentAcademicYear: {
    type: String,
    required: true,
    default: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`
  },
  academicYearStart: {
    type: Date,
    default: () => {
      const now = new Date();
      return new Date(now.getFullYear(), 0, 1); // January 1st of current year
    }
  },
  academicYearEnd: {
    type: Date,
    default: () => {
      const now = new Date();
      return new Date(now.getFullYear() + 1, 0, 1); // January 1st of next year
    }
  },

  // Grading System
  gradingSystem: {
    type: String,
    enum: ['percentage', 'letter', 'gpa'],
    default: 'percentage'
  },
  gradeScale: [{
    grade: String,
    minScore: Number,
    maxScore: Number,
    description: String
  }],
  passingGrade: {
    type: Number,
    default: 40 // 40% for percentage system
  },

  // Currency Settings
  currency: {
    type: String,
    default: 'USD'
  },
  currencySymbol: {
    type: String,
    default: '$'
  },
  currencyPosition: {
    type: String,
    enum: ['before', 'after'],
    default: 'before'
  },

  // Timezone Configuration
  timezone: {
    type: String,
    default: 'UTC'
  },
  dateFormat: {
    type: String,
    default: 'DD/MM/YYYY'
  },
  timeFormat: {
    type: String,
    enum: ['12', '24'],
    default: '24'
  },

  // System Settings
  language: {
    type: String,
    default: 'en'
  },
  theme: {
    type: String,
    enum: ['light', 'dark', 'auto'],
    default: 'light'
  },
  maintenanceMode: {
    type: Boolean,
    default: false
  },

  // Notification Settings
  emailNotifications: {
    type: Boolean,
    default: true
  },
  smsNotifications: {
    type: Boolean,
    default: false
  },
  // Message Preferences
  messagePreferences: {
    email: { type: Boolean, default: true },
    sms: { type: Boolean, default: false },
    inApp: { type: Boolean, default: true },
    urgentOnly: { type: Boolean, default: false },
    messageTypes: {
      general: { type: Boolean, default: true },
      attendance: { type: Boolean, default: true },
      grades: { type: Boolean, default: true },
      assignment: { type: Boolean, default: true },
      fee: { type: Boolean, default: true },
      urgent: { type: Boolean, default: true }
    }
  },

  // Fee Settings
  feeReminderDays: {
    type: Number,
    default: 7
  },
  lateFeePercentage: {
    type: Number,
    default: 5
  }
}, {
  timestamps: true
});

// Ensure only one settings document exists
settingsSchema.pre('save', async function(next) {
  if (this.isNew) {
    const existing = await this.constructor.findOne();
    if (existing) {
      throw new Error('Only one settings document can exist');
    }
  }
  next();
});

// Static method to get the settings
settingsSchema.statics.getSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

module.exports = mongoose.model('Settings', settingsSchema);