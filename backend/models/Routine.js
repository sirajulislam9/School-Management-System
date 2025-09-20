const mongoose = require('mongoose');

const routineSchema = new mongoose.Schema({
  classLevel: { type: String, enum: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'SSC'], required: true },
  dayOfWeek: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], required: true },
  period: { type: Number, required: true, min: 1, max: 6 }, // Period number (1-6)
  startTime: { type: String, required: true }, // e.g., "09:00"
  endTime: { type: String, required: true }, // e.g., "09:45"
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  room: { type: String, required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Compound index to prevent conflicts
routineSchema.index({ teacher: 1, dayOfWeek: 1, startTime: 1 }, { unique: true });
routineSchema.index({ room: 1, dayOfWeek: 1, startTime: 1 }, { unique: true });
routineSchema.index({ classLevel: 1, dayOfWeek: 1, period: 1 });

// Static method to generate standard schedule
routineSchema.statics.generateStandardSchedule = function() {
  const schedule = [];
  let currentTime = 9 * 60; // 9:00 AM in minutes
  const periodDuration = 45; // 45 minutes
  const lunchBreak = 45; // 45 minutes after 4th period

  for (let period = 1; period <= 6; period++) {
    const startMinutes = currentTime;
    const endMinutes = startMinutes + periodDuration;

    const startTime = `${Math.floor(startMinutes / 60).toString().padStart(2, '0')}:${(startMinutes % 60).toString().padStart(2, '0')}`;
    const endTime = `${Math.floor(endMinutes / 60).toString().padStart(2, '0')}:${(endMinutes % 60).toString().padStart(2, '0')}`;

    schedule.push({
      period,
      startTime,
      endTime
    });

    currentTime = endMinutes;

    // Add lunch break after 4th period
    if (period === 4) {
      currentTime += lunchBreak;
    }
  }

  return schedule;
};

// Instance method to check for conflicts
routineSchema.methods.checkConflict = async function() {
  const conflicts = await this.constructor.find({
    $or: [
      { teacher: this.teacher, dayOfWeek: this.dayOfWeek, startTime: this.startTime },
      { room: this.room, dayOfWeek: this.dayOfWeek, startTime: this.startTime },
      { classLevel: this.classLevel, dayOfWeek: this.dayOfWeek, period: this.period }
    ],
    _id: { $ne: this._id },
    isActive: true // Only check active routines for conflicts
  });

  return conflicts;
};

// Static method to check for conflicts (used in routes)
routineSchema.statics.checkConflicts = async function(routineData) {
  const conflicts = await this.find({
    $or: [
      { teacher: routineData.teacher, dayOfWeek: routineData.dayOfWeek, startTime: routineData.startTime },
      { room: routineData.room, dayOfWeek: routineData.dayOfWeek, startTime: routineData.startTime },
      { classLevel: routineData.classLevel, dayOfWeek: routineData.dayOfWeek, period: routineData.period }
    ],
    _id: { $ne: routineData._id || null },
    isActive: true
  });

  return conflicts;
};

module.exports = mongoose.model('Routine', routineSchema);