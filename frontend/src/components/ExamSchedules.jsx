import { useState, useEffect } from 'react';
import axios from 'axios';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';


const ExamSchedules = () => {
  const [examSchedules, setExamSchedules] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' or 'list'

  const [formData, setFormData] = useState({
    subject: '',
    class: '',
    date: '',
    startTime: '',
    endTime: '',
    room: '',
    proctor: '',
    examType: 'midterm'
  });

  const [roomConflicts, setRoomConflicts] = useState([]);
  const [proctorConflicts, setProctorConflicts] = useState([]);
  const [classConflicts, setClassConflicts] = useState([]);

  const [filters, setFilters] = useState({
    class: '',
    subject: '',
    examType: '',
    status: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('[DEBUG] Frontend: Fetching exam schedules with token:', token ? 'present' : 'missing');

      const [schedulesRes, classesRes, subjectsRes, teachersRes] = await Promise.all([
        axios.get('http://localhost:5000/api/exam-schedules', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/classes', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/subjects', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/teachers/admin', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      setExamSchedules(schedulesRes.data);
      setClasses(classesRes.data);
      setSubjects(subjectsRes.data);
      setTeachers(teachersRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      console.error('[DEBUG] Frontend: API Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        headers: error.response?.headers,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          headers: error.config?.headers
        }
      });
      console.error('[DEBUG] Frontend: Full error object:', error);
      console.error('[DEBUG] Frontend: Error message:', error.message);
      console.error('[DEBUG] Frontend: Error code:', error.code);
      alert(`Failed to load exam schedules data: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const checkConflicts = async () => {
    if (!formData.date || !formData.startTime || !formData.endTime || !formData.room || !formData.proctor || !formData.class) {
      return;
    }

    try {
      // Check conflicts via backend API
      const response = await axios.post('http://localhost:5000/api/exam-schedules/check-conflicts', {
        date: formData.date,
        startTime: formData.startTime,
        endTime: formData.endTime,
        room: formData.room,
        proctor: formData.proctor,
        class: formData.class,
        excludeId: editingSchedule?._id
      }, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });

      const conflicts = response.data.conflicts || [];

      setRoomConflicts(conflicts.filter(c => c.type === 'room'));
      setProctorConflicts(conflicts.filter(c => c.type === 'proctor'));
      setClassConflicts(conflicts.filter(c => c.type === 'class'));

      return conflicts.length === 0;
    } catch (error) {
      console.error('Error checking conflicts:', error);
      // Fallback to frontend checking if backend fails
      const conflicts = [];

      // Check room conflicts
      const roomConflict = examSchedules.find(schedule =>
        schedule.date === formData.date &&
        schedule.room === formData.room &&
        schedule._id !== (editingSchedule?._id || '') &&
        ((schedule.startTime <= formData.endTime && schedule.endTime >= formData.startTime))
      );
      if (roomConflict) {
        conflicts.push({
          type: 'room',
          message: `Room ${formData.room} is already booked during this time`,
          conflictingSchedule: roomConflict
        });
      }

      // Check proctor conflicts
      const proctorConflict = examSchedules.find(schedule =>
        schedule.date === formData.date &&
        (schedule.proctor._id || schedule.proctor) === formData.proctor &&
        schedule._id !== (editingSchedule?._id || '') &&
        ((schedule.startTime <= formData.endTime && schedule.endTime >= formData.startTime))
      );
      if (proctorConflict) {
        conflicts.push({
          type: 'proctor',
          message: 'Selected proctor is already assigned to another exam during this time',
          conflictingSchedule: proctorConflict
        });
      }

      // Check class conflicts
      const classConflict = examSchedules.find(schedule =>
        schedule.date === formData.date &&
        schedule.class._id === formData.class &&
        schedule._id !== (editingSchedule?._id || '') &&
        ((schedule.startTime <= formData.endTime && schedule.endTime >= formData.startTime))
      );
      if (classConflict) {
        conflicts.push({
          type: 'class',
          message: 'Selected class already has an exam scheduled during this time',
          conflictingSchedule: classConflict
        });
      }

      setRoomConflicts(conflicts.filter(c => c.type === 'room'));
      setProctorConflicts(conflicts.filter(c => c.type === 'proctor'));
      setClassConflicts(conflicts.filter(c => c.type === 'class'));

      return conflicts.length === 0;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check for conflicts before submitting
    const noConflicts = await checkConflicts();
    if (!noConflicts) {
      alert('Please resolve conflicts before saving the exam schedule.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const url = editingSchedule
        ? `http://localhost:5000/api/exam-schedules/${editingSchedule._id}`
        : 'http://localhost:5000/api/exam-schedules';

      const method = editingSchedule ? 'put' : 'post';

      const response = await axios[method](url, formData, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (editingSchedule) {
        setExamSchedules(prev => prev.map(schedule =>
          schedule._id === editingSchedule._id ? response.data : schedule
        ));
      } else {
        setExamSchedules(prev => [...prev, response.data]);
      }

      resetForm();
      alert(`Exam schedule ${editingSchedule ? 'updated' : 'created'} successfully!`);
    } catch (error) {
      console.error('Error saving exam schedule:', error);
      if (error.response?.data?.conflicts) {
        alert(`Conflicts detected: ${error.response.data.conflicts.map(c => c.message).join(', ')}`);
      } else {
        alert(`Failed to ${editingSchedule ? 'update' : 'create'} exam schedule: ${error.response?.data?.error || error.message}`);
      }
    }
  };

  const handleEdit = (schedule) => {
    setEditingSchedule(schedule);
    setFormData({
      subject: schedule.subject._id,
      class: schedule.class._id,
      date: new Date(schedule.date).toISOString().split('T')[0],
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      room: schedule.room,
      proctor: schedule.proctor._id || schedule.proctor,
      examType: schedule.examType
    });
    setShowForm(true);
  };

  const handleDelete = async (scheduleId) => {
    if (!window.confirm('Are you sure you want to delete this exam schedule?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/exam-schedules/${scheduleId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setExamSchedules(prev => prev.filter(schedule => schedule._id !== scheduleId));
      alert('Exam schedule deleted successfully!');
    } catch (error) {
      console.error('Error deleting exam schedule:', error);
      alert('Failed to delete exam schedule');
    }
  };

  const handleStatusChange = async (scheduleId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`http://localhost:5000/api/exam-schedules/${scheduleId}`, { status: newStatus }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setExamSchedules(prev => prev.map(schedule =>
        schedule._id === scheduleId ? response.data : schedule
      ));
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update exam status');
    }
  };

  const resetForm = () => {
    setFormData({
      subject: '',
      class: '',
      date: '',
      startTime: '',
      endTime: '',
      room: '',
      proctor: '',
      examType: 'midterm'
    });
    setEditingSchedule(null);
    setShowForm(false);
    setRoomConflicts([]);
    setProctorConflicts([]);
    setClassConflicts([]);
  };

  const filteredSchedules = examSchedules.filter(schedule => {
    if (filters.class && schedule.class._id !== filters.class) return false;
    if (filters.subject && schedule.subject._id !== filters.subject) return false;
    if (filters.examType && schedule.examType !== filters.examType) return false;
    if (filters.status && schedule.status !== filters.status) return false;
    return true;
  });

  // Prepare events for calendar view
  const calendarEvents = filteredSchedules.map(schedule => ({
    id: schedule._id,
    title: `${schedule.subject.name} - ${schedule.class.name}${schedule.section ? ` ${schedule.section}` : ''}`,
    start: new Date(`${schedule.date.split('T')[0]}T${schedule.startTime}`),
    end: new Date(`${schedule.date.split('T')[0]}T${schedule.endTime}`),
    backgroundColor: schedule.examType === 'final' ? '#EF4444' :
                    schedule.examType === 'quiz' ? '#10B981' :
                    schedule.examType === 'practical' ? '#F59E0B' : '#3B82F6',
    borderColor: schedule.examType === 'final' ? '#DC2626' :
                 schedule.examType === 'quiz' ? '#059669' :
                 schedule.examType === 'practical' ? '#D97706' : '#2563EB',
    textColor: '#FFFFFF',
    extendedProps: {
      schedule: schedule
    }
  }));


  const handleEventClick = (clickInfo) => {
    handleEdit(clickInfo.event.extendedProps.schedule);
  };

  if (loading) return <div className="text-center mt-10">Loading exam schedules...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Exam Schedule Management</h2>
        <div className="flex space-x-2">
          <button
            onClick={() => setViewMode(viewMode === 'calendar' ? 'list' : 'calendar')}
            className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
          >
            {viewMode === 'calendar' ? '📋 List View' : '📅 Calendar View'}
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            + Add Exam Schedule
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Class</label>
            <select
              value={filters.class}
              onChange={(e) => setFilters({...filters, class: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls._id} value={cls._id}>{cls.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Subject</label>
            <select
              value={filters.subject}
              onChange={(e) => setFilters({...filters, subject: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Subjects</option>
              {subjects.map(subject => (
                <option key={subject._id} value={subject._id}>{subject.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Type</label>
            <select
              value={filters.examType}
              onChange={(e) => setFilters({...filters, examType: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              <option value="midterm">Midterm</option>
              <option value="final">Final</option>
              <option value="quiz">Quiz</option>
              <option value="practical">Practical</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
        {(filters.class || filters.subject || filters.examType || filters.status) && (
          <button
            onClick={() => setFilters({ class: '', subject: '', examType: '', status: '' })}
            className="mt-4 px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
          >
            Clear All Filters
          </button>
        )}
      </div>

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-8 rounded-3xl shadow-2xl border border-white/30">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20">
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
              initialView="dayGridMonth"
              events={calendarEvents}
              eventClick={handleEventClick}
              height={700}
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay'
              }}
              buttonText={{
                today: 'Today',
                month: 'Month',
                week: 'Week',
                day: 'Day'
              }}
            />
          </div>
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="grid grid-cols-1 gap-4">
          {filteredSchedules.map(schedule => (
            <div key={schedule._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition duration-200">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-2">
                    <h3 className="font-bold text-lg">{schedule.subject.name}</h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      schedule.examType === 'midterm' ? 'bg-blue-100 text-blue-800' :
                      schedule.examType === 'final' ? 'bg-red-100 text-red-800' :
                      schedule.examType === 'quiz' ? 'bg-green-100 text-green-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {schedule.examType}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      schedule.status === 'scheduled' ? 'bg-gray-100 text-gray-800' :
                      schedule.status === 'ongoing' ? 'bg-blue-100 text-blue-800' :
                      schedule.status === 'completed' ? 'bg-green-100 text-green-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {schedule.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                    <div>
                      <p className="font-semibold">Class:</p>
                      <p>{schedule.class.name} - {schedule.class.level}</p>
                    </div>
                    <div>
                      <p className="font-semibold">Date:</p>
                      <p>{new Date(schedule.date).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="font-semibold">Time:</p>
                      <p>{schedule.startTime} - {schedule.endTime}</p>
                    </div>
                    <div>
                      <p className="font-semibold">Room:</p>
                      <p>{schedule.room}</p>
                    </div>
                    <div>
                      <p className="font-semibold">Proctor:</p>
                      <p>{schedule.proctor.name}</p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col space-y-2 ml-4">
                  <select
                    value={schedule.status}
                    onChange={(e) => handleStatusChange(schedule._id, e.target.value)}
                    className="px-2 py-1 border border-gray-300 rounded text-xs"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  <button
                    onClick={() => handleEdit(schedule)}
                    className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => handleDelete(schedule._id)}
                    className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">
                {editingSchedule ? 'Edit Exam Schedule' : 'Add New Exam Schedule'}
              </h3>
              <button
                onClick={resetForm}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject *</label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Subject</option>
                    {subjects.map(subject => (
                      <option key={subject._id} value={subject._id}>{subject.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Class *</label>
                  <select
                    value={formData.class}
                    onChange={(e) => {
                      setFormData({...formData, class: e.target.value});
                      // Check conflicts when class changes
                      setTimeout(checkConflicts, 100);
                    }}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                      classConflicts.length > 0
                        ? 'border-red-300 focus:ring-red-500'
                        : 'border-gray-300 focus:ring-blue-500'
                    }`}
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls._id} value={cls._id}>{cls.name} - {cls.level}</option>
                    ))}
                  </select>
                  {classConflicts.length > 0 && (
                    <p className="text-red-500 text-xs mt-1">
                      ⚠️ {classConflicts[0].message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => {
                      setFormData({...formData, date: e.target.value});
                      // Check conflicts when date changes
                      setTimeout(checkConflicts, 100);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Exam Type *</label>
                  <select
                    value={formData.examType}
                    onChange={(e) => setFormData({...formData, examType: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="midterm">Midterm</option>
                    <option value="final">Final</option>
                    <option value="quiz">Quiz</option>
                    <option value="practical">Practical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time *</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => {
                      setFormData({...formData, startTime: e.target.value});
                      // Check conflicts when time changes
                      setTimeout(checkConflicts, 100);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Time *</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => {
                      setFormData({...formData, endTime: e.target.value});
                      // Check conflicts when time changes
                      setTimeout(checkConflicts, 100);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room *</label>
                  <input
                    type="text"
                    value={formData.room}
                    onChange={(e) => {
                      setFormData({...formData, room: e.target.value});
                      // Check conflicts when room changes
                      setTimeout(checkConflicts, 100);
                    }}
                    placeholder="e.g., Room 101"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                      roomConflicts.length > 0
                        ? 'border-red-300 focus:ring-red-500'
                        : 'border-gray-300 focus:ring-blue-500'
                    }`}
                    required
                  />
                  {roomConflicts.length > 0 && (
                    <p className="text-red-500 text-xs mt-1">
                      ⚠️ {roomConflicts[0].message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proctor *</label>
                  <select
                    value={formData.proctor}
                    onChange={(e) => {
                      setFormData({...formData, proctor: e.target.value});
                      // Check conflicts when proctor changes
                      setTimeout(checkConflicts, 100);
                    }}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                      proctorConflicts.length > 0
                        ? 'border-red-300 focus:ring-red-500'
                        : 'border-gray-300 focus:ring-blue-500'
                    }`}
                    required
                  >
                    <option value="">Select Proctor</option>
                    {teachers.filter(teacher => teacher.isActive).map(teacher => (
                      <option key={teacher._id} value={teacher.user._id}>
                        {teacher.name} ({teacher.rank || 'Teacher'})
                      </option>
                    ))}
                  </select>
                  {proctorConflicts.length > 0 && (
                    <p className="text-red-500 text-xs mt-1">
                      ⚠️ {proctorConflicts[0].message}
                    </p>
                  )}
                </div>
              </div>

              {/* Conflict Summary */}
              {(roomConflicts.length > 0 || proctorConflicts.length > 0 || classConflicts.length > 0) && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <h4 className="text-red-800 font-semibold mb-2">⚠️ Conflicts Detected</h4>
                  <div className="space-y-1">
                    {roomConflicts.map((conflict, index) => (
                      <p key={index} className="text-red-700 text-sm">• {conflict.message}</p>
                    ))}
                    {proctorConflicts.map((conflict, index) => (
                      <p key={index} className="text-red-700 text-sm">• {conflict.message}</p>
                    ))}
                    {classConflicts.map((conflict, index) => (
                      <p key={index} className="text-red-700 text-sm">• {conflict.message}</p>
                    ))}
                  </div>
                  <p className="text-red-600 text-sm mt-2">
                    Please resolve these conflicts before saving the exam schedule.
                  </p>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={roomConflicts.length > 0 || proctorConflicts.length > 0 || classConflicts.length > 0}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {editingSchedule ? 'Update Schedule' : 'Create Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamSchedules;