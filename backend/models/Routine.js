const mongoose = require('mongoose');

const routineSchema = new mongoose.Schema({
  classLevel: { type: String, enum: ['Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'], required: true },
  section: { type: String, required: true, default: 'A' }, // Add section field
  dayOfWeek: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], required: true },
  period: { type: Number, required: true, min: 1, max: 6 }, // Period number (1-6)
  startTime: { type: String, required: true }, // e.g., "09:00"
  endTime: { type: String, required: true }, // e.g., "09:45"
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  room: { type: String, required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Indexes for performance
routineSchema.index({ teacher: 1, dayOfWeek: 1, startTime: 1 });
routineSchema.index({ room: 1, dayOfWeek: 1, period: 1 });
routineSchema.index({ classLevel: 1, section: 1, dayOfWeek: 1, period: 1 });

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
      { classLevel: this.classLevel, section: this.section, dayOfWeek: this.dayOfWeek, period: this.period }
    ],
    _id: { $ne: this._id },
    isActive: true // Only check active routines for conflicts
  });

  return conflicts;
};

// Static method to check for conflicts (used in routes)
routineSchema.statics.checkConflicts = async function(routineData) {
  console.log('[DEBUG] checkConflicts called with:', routineData);

  const teacherConflictQuery = {
    teacher: routineData.teacher,
    dayOfWeek: routineData.dayOfWeek,
    startTime: routineData.startTime,
    isActive: true
  };
  if (routineData._id) teacherConflictQuery._id = { $ne: routineData._id };

  const classPeriodConflictQuery = {
    classLevel: routineData.classLevel,
    section: routineData.section,
    dayOfWeek: routineData.dayOfWeek,
    period: routineData.period,
    isActive: true
  };
  if (routineData._id) classPeriodConflictQuery._id = { $ne: routineData._id };

  const roomConflictQuery = {
    room: routineData.room,
    dayOfWeek: routineData.dayOfWeek,
    startTime: routineData.startTime,
    isActive: true
  };
  if (routineData._id) roomConflictQuery._id = { $ne: routineData._id };

  console.log('[DEBUG] Teacher conflict query:', teacherConflictQuery);
  console.log('[DEBUG] Class period conflict query:', classPeriodConflictQuery);
  console.log('[DEBUG] Room conflict query:', roomConflictQuery);

  const conflicts = await this.find({
    $or: [
      teacherConflictQuery,
      classPeriodConflictQuery,
      roomConflictQuery
    ]
  });

  console.log('[DEBUG] Raw conflicts found:', conflicts.length, conflicts.map(c => ({
    id: c._id,
    teacher: c.teacher,
    room: c.room,
    classLevel: c.classLevel,
    section: c.section,
    dayOfWeek: c.dayOfWeek,
    period: c.period,
    startTime: c.startTime
  })));

  return conflicts;
};

module.exports = mongoose.model('Routine', routineSchema);