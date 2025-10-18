import { useState, useEffect } from 'react';
import axios from 'axios';

const ClassSchedules = () => {
  const [routines, setRoutines] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [viewMode, setViewMode] = useState('weekly'); // 'weekly' or 'daily'
  const [conflicts, setConflicts] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [availableTeachers, setAvailableTeachers] = useState([]);

  // Form states
  const [routineForm, setRoutineForm] = useState({
    class: '',
    section: 'A',
    dayOfWeek: 'Monday',
    period: 1,
    startTime: '09:00',
    endTime: '09:45',
    subject: '',
    teacher: '',
    room: ''
  });

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const periods = [1, 2, 3, 4, 5, 6];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('[DEBUG] Fetching data for ClassSchedules...');
      const [routinesRes, classesRes, subjectsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/routines', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/classes', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/subjects', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      console.log('[DEBUG] Routines data:', routinesRes.data.length, 'routines');
      console.log('[DEBUG] Classes data:', classesRes.data.length, 'classes');
      console.log('[DEBUG] Subjects data:', subjectsRes.data.length, 'subjects');

      setRoutines(routinesRes.data);
      setClasses(classesRes.data);
      setSubjects(subjectsRes.data);
      detectConflicts(routinesRes.data);
    } catch (error) {
      console.error('[ERROR] Error fetching data:', error);
      console.error('[ERROR] Response data:', error.response?.data);
    } finally {
      setLoading(false);
    }
  };

  const detectConflicts = (routinesData) => {
    const conflictList = [];

    // Check for teacher conflicts (same teacher, same day, same time)
    const teacherSchedule = {};
    routinesData.forEach(routine => {
      const key = `${routine.teacher._id}-${routine.dayOfWeek}-${routine.startTime}`;
      if (teacherSchedule[key]) {
        conflictList.push({
          type: 'teacher_conflict',
          teacher: routine.teacher.name,
          day: routine.dayOfWeek,
          time: routine.startTime,
          routines: [teacherSchedule[key], routine]
        });
      } else {
        teacherSchedule[key] = routine;
      }
    });

    // Check for room conflicts
    const roomSchedule = {};
    routinesData.forEach(routine => {
      const key = `${routine.room}-${routine.dayOfWeek}-${routine.startTime}`;
      if (roomSchedule[key]) {
        conflictList.push({
          type: 'room_conflict',
          room: routine.room,
          day: routine.dayOfWeek,
          time: routine.startTime,
          routines: [roomSchedule[key], routine]
        });
      } else {
        roomSchedule[key] = routine;
      }
    });

    setConflicts(conflictList);
  };

  const updateTimesForPeriod = (period) => {
    const periodTimes = {
      1: { start: '09:00', end: '09:45' },
      2: { start: '09:46', end: '10:30' },
      3: { start: '10:31', end: '11:15' },
      4: { start: '11:16', end: '12:00' },
      5: { start: '12:46', end: '13:30' },
      6: { start: '13:31', end: '14:15' }
    };

    const times = periodTimes[period] || { start: '09:00', end: '09:45' };
    setRoutineForm(prev => ({
      ...prev,
      startTime: times.start,
      endTime: times.end
    }));
  };

  const handleFormChange = (field, value) => {
    setRoutineForm(prev => ({
      ...prev,
      [field]: value
    }));

    if (field === 'period') {
      updateTimesForPeriod(parseInt(value));
    }

    // Update available teachers when class, subject, or section changes
    if (field === 'class' || field === 'subject' || field === 'section') {
      if (routineForm.subject && routineForm.class) {
        getAvailableTeachers().then(teachers => {
          setAvailableTeachers(teachers);
        }).catch(err => {
          console.error('Error updating available teachers:', err);
          setAvailableTeachers([]);
        });
      } else {
        setAvailableTeachers([]);
      }
    }
  };

  const getFilteredSubjects = () => {
    if (!routineForm.class) return [];
    return subjects.filter(subject =>
      subject.applicableClassLevels && subject.applicableClassLevels.includes(routineForm.class)
    );
  };

  const getAvailableTeachers = async () => {
    if (!routineForm.subject || !routineForm.class) return [];

    try {
      console.log('[DEBUG] Getting available teachers for class:', routineForm.class, 'section:', routineForm.section, 'subject:', routineForm.subject);

      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/routines/available-teachers', {
        params: {
          classLevel: routineForm.class,
          section: routineForm.section,
          subject: routineForm.subject
        },
        headers: { 'Authorization': `Bearer ${token}` }
      });

      console.log('[DEBUG] Available teachers from backend:', response.data.map(t => ({ name: t.name, id: t._id })));
      return response.data;
    } catch (error) {
      console.error('[ERROR] Error fetching available teachers:', error);
      // Return empty array to enforce exclusivity - no fallback to all teachers
      return [];
    }
  };

  const checkForConflicts = async () => {
    console.log('[DEBUG] Frontend checking conflicts for form:', routineForm);
    try {
      const response = await axios.post('http://localhost:5000/api/routines/check-conflicts', routineForm, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      console.log('[DEBUG] Frontend received conflict response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error checking conflicts:', error);
      return { hasConflicts: false, conflicts: [] };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log('[DEBUG] Submitting routine form:', routineForm);

    // Check for conflicts before submitting
    const conflictCheck = await checkForConflicts();
    console.log('[DEBUG] Conflict check result:', conflictCheck);
    if (conflictCheck.hasConflicts) {
      const proceed = window.confirm(
        `Schedule conflicts detected:\n${conflictCheck.conflicts.map(c => `- ${c.type}: ${c.details}`).join('\n')}\n\nDo you want to proceed anyway?`
      );
      if (!proceed) return;
    }

    try {
      const token = localStorage.getItem('token');
      const url = editingRoutine
        ? `http://localhost:5000/api/routines/${editingRoutine._id}`
        : 'http://localhost:5000/api/routines';
      const method = editingRoutine ? 'put' : 'post';

      console.log('[DEBUG] Making API call:', method.toUpperCase(), url);
      const response = await axios[method](url, routineForm, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      console.log('[DEBUG] API response:', response.data);
      await fetchData();
      setShowAddModal(false);
      setEditingRoutine(null);
      resetForm();
      alert(editingRoutine ? 'Routine updated successfully!' : 'Routine created successfully!');
    } catch (error) {
      console.error('[ERROR] Error saving routine:', error);
      console.error('[ERROR] Response data:', error.response?.data);
      console.error('[ERROR] Response status:', error.response?.status);
      alert(`Failed to save routine: ${error.response?.data?.error || error.message}`);
    }
  };

  const resetForm = () => {
    setRoutineForm({
      class: '',
      section: 'A',
      dayOfWeek: 'Monday',
      period: 1,
      startTime: '09:00',
      endTime: '09:45',
      subject: '',
      teacher: '',
      room: ''
    });
  };

  const handleEdit = (routine) => {
    console.log('[DEBUG] Editing routine:', routine);
    console.log('[DEBUG] Routine subject:', routine.subject);
    console.log('[DEBUG] Routine teacher:', routine.teacher);

    setEditingRoutine(routine);
    setRoutineForm({
      class: routine.classLevel,
      section: routine.section || 'A',
      dayOfWeek: routine.dayOfWeek,
      period: routine.period,
      startTime: routine.startTime,
      endTime: routine.endTime,
      subject: routine.subject._id,
      teacher: routine.teacher._id,
      room: routine.room
    });

    // Load available teachers for editing
    if (routine.subject._id && routine.classLevel) {
      getAvailableTeachers().then(teachers => {
        setAvailableTeachers(teachers);
      }).catch(err => {
        console.error('Error loading available teachers for edit:', err);
        setAvailableTeachers([]);
      });
    }

    setShowAddModal(true);
  };

  const handleDelete = async (routineId) => {
    if (!window.confirm('Are you sure you want to delete this routine?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/routines/${routineId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      await fetchData();
      alert('Routine deleted successfully!');
    } catch (error) {
      console.error('Error deleting routine:', error);
      alert('Failed to delete routine');
    }
  };


  const filteredRoutines = routines.filter(routine => {
    if (selectedClass && routine.classLevel !== selectedClass) return false;
    if (selectedSection && routine.section !== selectedSection) return false;
    if (viewMode === 'daily' && routine.dayOfWeek !== selectedDay) return false;
    return true;
  });

  if (loading) return <div className="text-center mt-10">Loading...</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">Class Schedule Management</h2>
        <div className="flex space-x-4">
          <button
            onClick={() => setViewMode(viewMode === 'weekly' ? 'daily' : 'weekly')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            {viewMode === 'weekly' ? '📅 Daily View' : '📊 Weekly View'}
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
          >
            + Add Routine
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls._id} value={cls.level}>Class {cls.level}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Section</label>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Sections</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
              <option value="D">Section D</option>
            </select>
          </div>
          {viewMode === 'daily' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {daysOfWeek.map(day => (
                  <option key={day} value={day}>{day}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex items-end">
            <button
              onClick={() => {
                setSelectedClass('');
                setSelectedSection('');
                setSelectedDay('Monday');
              }}
              className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Conflicts Alert */}
      {conflicts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-red-800 mb-2">⚠️ Schedule Conflicts Detected</h3>
          <div className="space-y-2">
            {conflicts.map((conflict, index) => (
              <div key={index} className="text-sm text-red-700">
                <strong>{conflict.type === 'teacher_conflict' ? 'Teacher' : 'Room'} Conflict:</strong>
                {conflict.teacher && ` ${conflict.teacher}`}
                {conflict.room && ` Room ${conflict.room}`}
                on {conflict.day} at {conflict.time}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Schedule View */}
      {viewMode === 'weekly' ? (
        <WeeklyScheduleView
          routines={filteredRoutines}
          selectedClass={selectedClass}
          selectedSection={selectedSection}
          classes={classes}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      ) : (
        <DailyScheduleView
          routines={filteredRoutines}
          selectedDay={selectedDay}
          selectedClass={selectedClass}
          selectedSection={selectedSection}
          classes={classes}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">
                  {editingRoutine ? 'Edit Routine' : 'Add New Routine'}
                </h2>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingRoutine(null);
                    resetForm();
                  }}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Class *</label>
                    <select
                      value={routineForm.class}
                      onChange={(e) => handleFormChange('class', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Class</option>
                      {classes.map(cls => (
                        <option key={cls._id} value={cls.level}>Class {cls.level}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Section *</label>
                    <select
                      value={routineForm.section}
                      onChange={(e) => handleFormChange('section', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="A">Section A</option>
                      <option value="B">Section B</option>
                      <option value="C">Section C</option>
                      <option value="D">Section D</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Day of Week *</label>
                    <select
                      value={routineForm.dayOfWeek}
                      onChange={(e) => handleFormChange('dayOfWeek', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {daysOfWeek.map(day => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Period *</label>
                    <select
                      value={routineForm.period}
                      onChange={(e) => handleFormChange('period', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {periods.map(period => (
                        <option key={period} value={period}>Period {period}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Subject *</label>
                    <select
                      value={routineForm.subject}
                      onChange={(e) => handleFormChange('subject', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                      disabled={!routineForm.class}
                    >
                      <option value="">
                        {routineForm.class ? 'Select Subject' : 'Select a class first'}
                      </option>
                      {getFilteredSubjects().map(subject => (
                        <option key={subject._id} value={subject._id}>{subject.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Teacher *</label>
                    <select
                      value={routineForm.teacher}
                      onChange={(e) => handleFormChange('teacher', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                      disabled={!routineForm.subject}
                    >
                      <option value="">
                        {routineForm.subject ? `Select Teacher (${availableTeachers.length} available)` : 'Select subject first'}
                      </option>
                      {availableTeachers.map(teacher => (
                        <option key={teacher._id} value={teacher.user._id}>{teacher.name} ({teacher.subjects?.join(', ') || 'No subjects'})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Room *</label>
                    <input
                      type="text"
                      value={routineForm.room}
                      onChange={(e) => handleFormChange('room', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Room 101"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Time *</label>
                    <input
                      type="time"
                      value={routineForm.startTime}
                      onChange={(e) => handleFormChange('startTime', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Time *</label>
                    <input
                      type="time"
                      value={routineForm.endTime}
                      onChange={(e) => handleFormChange('endTime', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setEditingRoutine(null);
                      resetForm();
                    }}
                    className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    {editingRoutine ? 'Update Routine' : 'Create Routine'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Weekly Schedule View Component
const WeeklyScheduleView = ({ routines, selectedClass, selectedSection, classes, onEdit, onDelete }) => {
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const periods = [1, 2, 3, 4, 5, 6];

  const getClassesToShow = () => {
    if (selectedClass) {
      return classes.filter(cls => cls.level === selectedClass);
    }
    return classes.slice(0, 3); // Show first 3 classes if no filter
  };

  const getRoutineForSlot = (classLevel, section, day, period) => {
    return routines.find(r =>
      r.classLevel === classLevel &&
      r.section === section &&
      r.dayOfWeek === day &&
      r.period === period
    );
  };

  return (
    <div className="space-y-6">
      {getClassesToShow().map(cls => (
        <div key={cls._id} className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-bold mb-4">Class {cls.level} - Weekly Schedule</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="border border-gray-300 px-4 py-2 bg-gray-50">Period</th>
                  <th className="border border-gray-300 px-4 py-2 bg-gray-50">Time</th>
                  {daysOfWeek.map(day => (
                    <th key={day} className="border border-gray-300 px-4 py-2 bg-gray-50">{day}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map(period => {
                  const periodTimes = {
                    1: '09:00-09:45',
                    2: '09:46-10:30',
                    3: '10:31-11:15',
                    4: '11:16-12:00',
                    5: '12:46-13:30',
                    6: '13:31-14:15'
                  };

                  return (
                    <tr key={period}>
                      <td className="border border-gray-300 px-4 py-2 text-center font-medium">
                        Period {period}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-center text-sm">
                        {periodTimes[period]}
                      </td>
                      {daysOfWeek.map(day => {
                        const routine = getRoutineForSlot(cls.level, selectedSection || 'A', day, period);
                        return (
                          <td key={day} className="border border-gray-300 px-2 py-2">
                            {routine ? (
                              <div className="bg-blue-50 p-2 rounded text-sm">
                                <div className="font-medium">{routine.subject.name}</div>
                                <div className="text-gray-600">{routine.teacher.name}</div>
                                <div className="text-gray-500">Room {routine.room}</div>
                                <div className="flex space-x-1 mt-1">
                                  <button
                                    onClick={() => onEdit(routine)}
                                    className="text-blue-600 hover:text-blue-800 text-xs"
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    onClick={() => onDelete(routine._id)}
                                    className="text-red-600 hover:text-red-800 text-xs"
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="text-gray-400 text-sm text-center">-</div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
};

// Daily Schedule View Component
const DailyScheduleView = ({ routines, selectedDay, selectedClass, selectedSection, classes, onEdit, onDelete }) => {
  const periods = [1, 2, 3, 4, 5, 6];

  const getClassesToShow = () => {
    if (selectedClass) {
      return classes.filter(cls => cls.level === selectedClass);
    }
    return classes.slice(0, 5); // Show first 5 classes if no filter
  };

  const getRoutineForSlot = (classLevel, section, period) => {
    return routines.find(r =>
      r.classLevel === classLevel &&
      r.section === section &&
      r.dayOfWeek === selectedDay &&
      r.period === period
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-xl font-bold mb-4">{selectedDay} Schedule</h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="border border-gray-300 px-4 py-2 bg-gray-50">Period</th>
                <th className="border border-gray-300 px-4 py-2 bg-gray-50">Time</th>
                {getClassesToShow().map(cls => (
                  <th key={cls._id} className="border border-gray-300 px-4 py-2 bg-gray-50">
                    Class {cls.level}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {periods.map(period => {
                const periodTimes = {
                  1: '09:00-09:45',
                  2: '09:46-10:30',
                  3: '10:31-11:15',
                  4: '11:16-12:00',
                  5: '12:46-13:30',
                  6: '13:31-14:15'
                };

                return (
                  <tr key={period}>
                    <td className="border border-gray-300 px-4 py-2 text-center font-medium">
                      Period {period}
                    </td>
                    <td className="border border-gray-300 px-4 py-2 text-center text-sm">
                      {periodTimes[period]}
                    </td>
                    {getClassesToShow().map(cls => {
                      const routine = getRoutineForSlot(cls.level, selectedSection || 'A', period);
                      return (
                        <td key={cls._id} className="border border-gray-300 px-2 py-2">
                          {routine ? (
                            <div className="bg-green-50 p-2 rounded text-sm">
                              <div className="font-medium">{routine.subject.name}</div>
                              <div className="text-gray-600">{routine.teacher.name}</div>
                              <div className="text-gray-500">Room {routine.room}</div>
                              <div className="flex space-x-1 mt-1">
                                <button
                                  onClick={() => onEdit(routine)}
                                  className="text-blue-600 hover:text-blue-800 text-xs"
                                >
                                  ✏️
                                </button>
                                <button
                                  onClick={() => onDelete(routine._id)}
                                  className="text-red-600 hover:text-red-800 text-xs"
                                >
                                  🗑️
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-gray-400 text-sm text-center">-</div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ClassSchedules;