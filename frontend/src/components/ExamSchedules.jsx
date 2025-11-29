import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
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
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDaySchedules, setSelectedDaySchedules] = useState([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState([]);

  const [formData, setFormData] = useState({
    subject: '',
    class: '',
    date: '',
    startTime: '',
    endTime: '',
    room: '',
    proctors: [],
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

  // Function to determine automatic status based on current time
  const getAutomaticStatus = (schedule) => {
    // If manually cancelled, keep cancelled status
    if (schedule.status === 'cancelled') {
      return 'cancelled';
    }

    const now = new Date();
    const examDate = new Date(schedule.date);
    const [startHour, startMinute] = schedule.startTime.split(':').map(Number);
    const [endHour, endMinute] = schedule.endTime.split(':').map(Number);

    // Set exam start and end times
    const examStart = new Date(examDate);
    examStart.setHours(startHour, startMinute, 0, 0);

    const examEnd = new Date(examDate);
    examEnd.setHours(endHour, endMinute, 0, 0);

    // If exam end time has passed, mark as completed
    if (now > examEnd) {
      return 'completed';
    }
    // If current time is within exam time, mark as ongoing
    else if (now >= examStart && now <= examEnd) {
      return 'ongoing';
    }
    // Otherwise, keep as scheduled
    else {
      return 'scheduled';
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Update selected day schedules and upcoming schedules when data changes
  useEffect(() => {
    updateSelectedDaySchedules();
    updateUpcomingSchedules();
  }, [examSchedules, selectedDate]);

  const updateSelectedDaySchedules = () => {
    const schedulesForDay = examSchedules.filter(schedule =>
      schedule.date.split('T')[0] === selectedDate
    ).sort((a, b) => a.startTime.localeCompare(b.startTime));
    setSelectedDaySchedules(schedulesForDay);
  };

  const updateUpcomingSchedules = () => {
    const today = new Date().toISOString().split('T')[0];
    const upcoming = examSchedules
      .filter(schedule => schedule.date.split('T')[0] >= today)
      .sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;
        return a.startTime.localeCompare(b.startTime);
      })
      .slice(0, 10); // Show next 10 upcoming exams
    setUpcomingSchedules(upcoming);
  };

  // Auto-update status based on time
  useEffect(() => {
    const updateStatuses = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      const updates = [];

      examSchedules.forEach(schedule => {
        const automaticStatus = getAutomaticStatus(schedule);
        // Only auto-update if the automatic status differs from current status
        // and it's not manually cancelled
        if (automaticStatus !== schedule.status && schedule.status !== 'cancelled') {
          updates.push({
            id: schedule._id,
            status: automaticStatus
          });
        }
      });

      // Update statuses in backend
      for (const update of updates) {
        try {
          await axios.put(`http://localhost:5000/api/exam-schedules/${update.id}`, {
            status: update.status
          }, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
        } catch (error) {
          console.error('Error auto-updating status:', error);
        }
      }

      // Refresh data if any updates were made
      if (updates.length > 0) {
        fetchData();
      }
    };

    // Check every minute
    const interval = setInterval(updateStatuses, 60000);

    // Also check immediately
    updateStatuses();

    return () => clearInterval(interval);
  }, [examSchedules]);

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
      setTeachers(teachersRes.data.teachers || teachersRes.data);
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
    if (!formData.date || !formData.startTime || !formData.endTime || !formData.room || !formData.proctors || formData.proctors.length === 0 || !formData.class) {
      return;
    }

    try {
      // Check conflicts via backend API
      const response = await axios.post('http://localhost:5000/api/exam-schedules/check-conflicts', {
        date: formData.date,
        startTime: formData.startTime,
        endTime: formData.endTime,
        room: formData.room,
        proctor: formData.proctors, // Pass the array directly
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

      // Check proctor conflicts - check if any of the selected proctors are already assigned
      const proctorConflict = examSchedules.find(schedule =>
        schedule.date === formData.date &&
        schedule.proctors && schedule.proctors.some(scheduleProctor =>
          formData.proctors.some(selectedProctor => (scheduleProctor._id || scheduleProctor) === selectedProctor)
        ) &&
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

    // Validate proctors
    if (!formData.proctors || formData.proctors.length === 0) {
      alert('At least one proctor must be selected.');
      return;
    }

    if (formData.proctors.length > 3) {
      alert('Maximum 3 proctors allowed per exam.');
      return;
    }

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

      const submitData = {
        ...formData,
        proctors: formData.proctors
      };
      const response = await axios[method](url, submitData, {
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
      proctors: schedule.proctors ? schedule.proctors.map(p => p._id) : [],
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
      proctors: [],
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
  const calendarEvents = filteredSchedules.map(schedule => {
    const automaticStatus = getAutomaticStatus(schedule);
    return {
      id: schedule._id,
      title: `${schedule.subject.name} - ${schedule.class.name}${schedule.section ? ` ${schedule.section}` : ''}`,
      start: new Date(`${schedule.date.split('T')[0]}T${schedule.startTime}`),
      end: new Date(`${schedule.date.split('T')[0]}T${schedule.endTime}`),
      backgroundColor: schedule.examType === 'final' ? '#DC2626' :
                      schedule.examType === 'quiz' ? '#059669' :
                      schedule.examType === 'practical' ? '#D97706' : '#2563EB',
      borderColor: schedule.examType === 'final' ? '#B91C1C' :
                    schedule.examType === 'quiz' ? '#047857' :
                    schedule.examType === 'practical' ? '#B45309' : '#1D4ED8',
      textColor: '#FFFFFF',
      extendedProps: {
        schedule: schedule,
        examType: schedule.examType,
        room: schedule.room,
        proctor: schedule.proctors && schedule.proctors.length > 0 ? schedule.proctors[0].name : 'No proctor',
        status: automaticStatus
      },
      className: `exam-event-${schedule.examType} exam-status-${automaticStatus}`,
      display: 'block'
    };
  });


  const handleEventClick = (clickInfo) => {
    const schedule = clickInfo.event.extendedProps.schedule;
    const status = getAutomaticStatus(schedule);

    // Don't allow editing of completed/past exams
    if (status === 'completed') {
      alert('Cannot edit completed exams. This exam has already passed.');
      return;
    }

    handleEdit(schedule);
  };

  if (loading) return <div className="text-center mt-10">Loading exam schedules...</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden"
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-400/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-purple-400/10 rounded-full blur-3xl"></div>
      </div>

      <div className="flex-1 relative z-10 p-4 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex justify-between items-center">
            <motion.h2
              className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
            Exam Schedule Management
            </motion.h2>
            <motion.div
              className="flex space-x-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <motion.button
                onClick={() => setViewMode(viewMode === 'calendar' ? 'list' : 'calendar')}
                className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-2xl hover:from-gray-600 hover:to-gray-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="flex items-center space-x-2">
                  <span>{viewMode === 'calendar' ? '📋' : '📅'}</span>
                  <span>{viewMode === 'calendar' ? 'List View' : 'Calendar View'}</span>
                </span>
              </motion.button>
              <motion.button
                onClick={() => setShowForm(true)}
                className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-6 py-3 rounded-2xl hover:from-indigo-700 hover:to-indigo-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="flex items-center space-x-2">
                  <span>+</span>
                  <span>Add Exam Schedule</span>
                </span>
              </motion.button>
            </motion.div>
          </div>

          {/* Filters */}
          <motion.div
            className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Class</label>
            <select
              value={filters.class}
              onChange={(e) => setFilters({...filters, class: e.target.value})}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls._id} value={cls._id}>{cls.name}</option>
              ))}
            </select>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Subject</label>
            <select
              value={filters.subject}
              onChange={(e) => setFilters({...filters, subject: e.target.value})}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
            >
              <option value="">All Subjects</option>
              {subjects.map(subject => (
                <option key={subject._id} value={subject._id}>{subject.name}</option>
              ))}
            </select>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Type</label>
            <select
              value={filters.examType}
              onChange={(e) => setFilters({...filters, examType: e.target.value})}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
            >
              <option value="">All Types</option>
              <option value="midterm">Midterm</option>
              <option value="final">Final</option>
              <option value="quiz">Quiz</option>
              <option value="practical">Practical</option>
            </select>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
            >
              <option value="">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </motion.div>
            </div>
            {(filters.class || filters.subject || filters.examType || filters.status) && (
              <motion.button
                onClick={() => setFilters({ class: '', subject: '', examType: '', status: '' })}
                className="mt-6 px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-600 hover:to-gray-700 transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Clear All Filters
              </motion.button>
            )}
          </motion.div>

          {/* Calendar View */}
          {viewMode === 'calendar' && (
            <motion.div
              className="bg-gradient-to-br from-indigo-50 to-purple-50 p-8 rounded-3xl shadow-2xl border border-white/30"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
            >
              {/* Legend */}
              <div className="mb-6 bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20">
                <h4 className="text-lg font-bold text-gray-800 mb-4">Exam Types Legend</h4>
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-blue-600 rounded"></div>
                    <span className="text-sm font-medium text-gray-700">Midterm</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-red-600 rounded"></div>
                    <span className="text-sm font-medium text-gray-700">Final</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-green-600 rounded"></div>
                    <span className="text-sm font-medium text-gray-700">Quiz</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-orange-600 rounded"></div>
                    <span className="text-sm font-medium text-gray-700">Practical</span>
                  </div>
                </div>
              </div>

              {/* Calendar and Details Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Calendar Section (75% width) */}
                <div className="lg:col-span-3">
                  <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20">
                    <FullCalendar
                      plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                      initialView="dayGridMonth"
                      events={calendarEvents}
                      eventClick={handleEventClick}
                      dateClick={(info) => {
                        setSelectedDate(info.dateStr);
                      }}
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
                      eventMouseEnter={(info) => {
                        const schedule = info.event.extendedProps.schedule;
                        const automaticStatus = getAutomaticStatus(schedule);
                        const proctorNames = schedule.proctors && schedule.proctors.length > 0
                          ? schedule.proctors.map(proctor => proctor.name).join(', ')
                          : 'No proctor assigned';
                        const tooltip = document.createElement('div');
                        tooltip.className = 'calendar-tooltip';
                        tooltip.innerHTML = `
                          <div class="bg-gray-900 text-white p-3 rounded-lg shadow-lg text-sm max-w-xs">
                            <div class="font-bold mb-2">${schedule.subject.name}</div>
                            <div class="space-y-1">
                              <div><span class="font-medium">Class:</span> ${schedule.class.name}</div>
                              <div><span class="font-medium">Time:</span> ${schedule.startTime} - ${schedule.endTime}</div>
                              <div><span class="font-medium">Room:</span> ${schedule.room}</div>
                              <div><span class="font-medium">Proctor:</span> ${proctorNames}</div>
                              <div><span class="font-medium">Status:</span> ${automaticStatus}</div>
                            </div>
                          </div>
                        `;
                        tooltip.style.position = 'absolute';
                        tooltip.style.zIndex = '9999';
                        tooltip.style.pointerEvents = 'none';
                        document.body.appendChild(tooltip);

                        const rect = info.el.getBoundingClientRect();
                        tooltip.style.left = `${rect.left + rect.width / 2}px`;
                        tooltip.style.top = `${rect.top - 10}px`;
                        tooltip.style.transform = 'translateX(-50%) translateY(-100%)';

                        info.el.addEventListener('mouseleave', () => {
                          document.body.removeChild(tooltip);
                        });
                      }}
                      eventContent={(eventInfo) => {
                        const schedule = eventInfo.event.extendedProps.schedule;
                        return {
                          html: `
                            <div class="p-2 text-xs font-medium leading-tight">
                              <div class="font-bold truncate">${schedule.subject.name}</div>
                              <div class="truncate">${schedule.class.name}</div>
                              <div class="text-xs opacity-90">${schedule.startTime} - ${schedule.endTime}</div>
                              <div class="text-xs opacity-90">Room ${schedule.room}</div>
                            </div>
                          `
                        };
                      }}
                      dayMaxEvents={3}
                      moreLinkClick="popover"
                      eventDisplay="block"
                      eventTimeFormat={{
                        hour: '2-digit',
                        minute: '2-digit',
                        meridiem: false
                      }}
                      slotMinTime="08:00:00"
                      slotMaxTime="18:00:00"
                      businessHours={{
                        daysOfWeek: [1, 2, 3, 4, 5], // Monday - Friday
                        startTime: '08:00',
                        endTime: '18:00'
                      }}
                      nowIndicator={true}
                      slotDuration="00:30:00"
                      snapDuration="00:15:00"
                    />
                  </div>
                </div>

                {/* Details Section (25% width) */}
                <div className="lg:col-span-1">
                  <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 h-[700px] flex flex-col">
                    {/* Selected Day Schedules */}
                    <div className="p-4 border-b border-gray-200">
                      <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center space-x-2">
                        <span>📅</span>
                        <span>{new Date(selectedDate).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric'
                        })}</span>
                      </h3>
                      <div className="space-y-3 max-h-48 overflow-y-auto">
                        {selectedDaySchedules.length > 0 ? (
                          selectedDaySchedules.map((schedule, index) => (
                            <motion.div
                              key={schedule._id}
                              className={`p-3 rounded-lg border transition-all ${
                                getAutomaticStatus(schedule) === 'completed'
                                  ? 'bg-gray-50 border-gray-200 cursor-not-allowed opacity-60'
                                  : 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 cursor-pointer hover:shadow-md'
                              }`}
                              whileHover={getAutomaticStatus(schedule) !== 'completed' ? { scale: 1.02 } : {}}
                              onClick={() => {
                                if (getAutomaticStatus(schedule) === 'completed') {
                                  alert('Cannot edit completed exams. This exam has already passed.');
                                  return;
                                }
                                handleEdit(schedule);
                              }}
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.1 }}
                            >
                              <div className="text-sm font-semibold text-gray-800 truncate">
                                {schedule.subject.name}
                              </div>
                              <div className="text-xs text-gray-600">
                                {schedule.class.name} • {schedule.startTime}-{schedule.endTime}
                              </div>
                              <div className="text-xs text-gray-500">
                                Room {schedule.room}
                              </div>
                            </motion.div>
                          ))
                        ) : (
                          <div className="text-center py-8 text-gray-500">
                            <div className="text-2xl mb-2">📭</div>
                            <p className="text-sm">No exams scheduled</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Upcoming Exams */}
                    <div className="p-4 flex-1">
                      <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center space-x-2">
                        <span>⏰</span>
                        <span>Upcoming</span>
                      </h3>
                      <div className="space-y-2 max-h-full overflow-y-auto">
                        {upcomingSchedules.length > 0 ? (
                          upcomingSchedules.map((schedule, index) => (
                            <motion.div
                              key={schedule._id}
                              className={`p-2 rounded-lg border transition-all ${
                                getAutomaticStatus(schedule) === 'completed'
                                  ? 'bg-gray-50 border-gray-200 cursor-not-allowed opacity-60'
                                  : 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 cursor-pointer hover:shadow-md'
                              }`}
                              whileHover={getAutomaticStatus(schedule) !== 'completed' ? { scale: 1.02 } : {}}
                              onClick={() => {
                                if (getAutomaticStatus(schedule) === 'completed') {
                                  alert('Cannot edit completed exams. This exam has already passed.');
                                  return;
                                }
                                setSelectedDate(schedule.date.split('T')[0]);
                                handleEdit(schedule);
                              }}
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                            >
                              <div className="text-xs font-semibold text-gray-800 truncate">
                                {schedule.subject.name}
                              </div>
                              <div className="text-xs text-gray-600">
                                {new Date(schedule.date).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric'
                                })} • {schedule.startTime}
                              </div>
                              <div className="text-xs text-gray-500">
                                {schedule.class.name}
                              </div>
                            </motion.div>
                          ))
                        ) : (
                          <div className="text-center py-4 text-gray-500">
                            <p className="text-sm">No upcoming exams</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <motion.div
              className="grid grid-cols-1 gap-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {filteredSchedules.map((schedule, index) => (
                <motion.div
                  key={schedule._id}
                  className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2"
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-4">
                        <h3 className="font-bold text-xl text-gray-800">{schedule.subject.name}</h3>
                        <motion.span
                          className={`px-3 py-1 rounded-full text-sm font-medium ${
                            schedule.examType === 'midterm' ? 'bg-blue-100 text-blue-800' :
                            schedule.examType === 'final' ? 'bg-red-100 text-red-800' :
                            schedule.examType === 'quiz' ? 'bg-green-100 text-green-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}
                          whileHover={{ scale: 1.05 }}
                        >
                          {schedule.examType}
                        </motion.span>
                        <motion.span
                          className={`px-3 py-1 rounded-full text-sm font-medium ${
                            getAutomaticStatus(schedule) === 'scheduled' ? 'bg-gray-100 text-gray-800' :
                            getAutomaticStatus(schedule) === 'ongoing' ? 'bg-blue-100 text-blue-800' :
                            getAutomaticStatus(schedule) === 'completed' ? 'bg-green-100 text-green-800' :
                            'bg-red-100 text-red-800'
                          }`}
                          whileHover={{ scale: 1.05 }}
                        >
                          {getAutomaticStatus(schedule)}
                        </motion.span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-6 text-sm">
                        <div className="bg-indigo-50 p-3 rounded-xl">
                          <p className="font-semibold text-indigo-800">Class:</p>
                          <p className="text-indigo-600">{schedule.class.name}</p>
                        </div>
                        <div className="bg-purple-50 p-3 rounded-xl">
                          <p className="font-semibold text-purple-800">Date:</p>
                          <p className="text-purple-600">{new Date(schedule.date).toLocaleDateString()}</p>
                        </div>
                        <div className="bg-green-50 p-3 rounded-xl">
                          <p className="font-semibold text-green-800">Time:</p>
                          <p className="text-green-600">{schedule.startTime} - {schedule.endTime}</p>
                        </div>
                        <div className="bg-orange-50 p-3 rounded-xl">
                          <p className="font-semibold text-orange-800">Room:</p>
                          <p className="text-orange-600">{schedule.room}</p>
                        </div>
                        <div className="bg-pink-50 p-3 rounded-xl">
                          <p className="font-semibold text-pink-800">Proctor:</p>
                          <p className="text-pink-600">
                            {schedule.proctors && schedule.proctors.length > 0
                              ? schedule.proctors.map(proctor => proctor.name).join(', ')
                              : 'No proctor assigned'
                            }
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col space-y-3 ml-6">
                      <select
                        value={schedule.status}
                        onChange={(e) => handleStatusChange(schedule._id, e.target.value)}
                        disabled={getAutomaticStatus(schedule) === 'completed'}
                        className={`px-3 py-2 border rounded-xl text-sm bg-white/50 backdrop-blur-sm focus:outline-none focus:ring-2 transition-all duration-200 ${
                          getAutomaticStatus(schedule) === 'completed'
                            ? 'border-gray-300 text-gray-500 cursor-not-allowed bg-gray-100/50'
                            : 'border-gray-200 focus:ring-indigo-500'
                        }`}
                      >
                        <option value="scheduled">Scheduled</option>
                        <option value="ongoing">Ongoing</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <motion.button
                        onClick={() => {
                          if (getAutomaticStatus(schedule) === 'completed') {
                            alert('Cannot edit completed exams. This exam has already passed.');
                            return;
                          }
                          handleEdit(schedule);
                        }}
                        disabled={getAutomaticStatus(schedule) === 'completed'}
                        className={`p-3 rounded-2xl transition-all duration-300 transform shadow-lg ${
                          getAutomaticStatus(schedule) === 'completed'
                            ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                            : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 hover:shadow-xl'
                        }`}
                        whileHover={getAutomaticStatus(schedule) !== 'completed' ? { scale: 1.1, rotate: 5 } : {}}
                        whileTap={getAutomaticStatus(schedule) !== 'completed' ? { scale: 0.9 } : {}}
                      >
                        <span className="text-sm">✏️</span>
                      </motion.button>
                      <motion.button
                        onClick={() => {
                          if (getAutomaticStatus(schedule) === 'completed') {
                            alert('Cannot delete completed exams. This exam has already passed.');
                            return;
                          }
                          handleDelete(schedule._id);
                        }}
                        disabled={getAutomaticStatus(schedule) === 'completed'}
                        className={`p-3 rounded-2xl transition-all duration-300 transform shadow-lg ${
                          getAutomaticStatus(schedule) === 'completed'
                            ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                            : 'bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 hover:shadow-xl'
                        }`}
                        whileHover={getAutomaticStatus(schedule) !== 'completed' ? { scale: 1.1, rotate: -5 } : {}}
                        whileTap={getAutomaticStatus(schedule) !== 'completed' ? { scale: 0.9 } : {}}
                      >
                        <span className="text-sm">🗑️</span>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Form Modal */}
          {showForm && (
            <motion.div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ duration: 0.3 }}
              >
                {/* Header */}
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-2xl font-bold">
                        {editingSchedule ? 'Edit Exam Schedule' : 'Add New Exam Schedule'}
                      </h3>
                      <p className="text-indigo-100 mt-1">Schedule exams with conflict detection</p>
                    </div>
                    <motion.button
                      onClick={resetForm}
                      className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <span className="text-2xl">✕</span>
                    </motion.button>
                  </div>
                </div>

                <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">

                <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Subject *</label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                    required
                  >
                    <option value="">Select Subject</option>
                    {subjects.map(subject => (
                      <option key={subject._id} value={subject._id}>{subject.name}</option>
                    ))}
                  </select>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Class *</label>
                  <select
                    value={formData.class}
                    onChange={(e) => {
                      setFormData({...formData, class: e.target.value});
                      // Check conflicts when class changes
                      setTimeout(checkConflicts, 100);
                    }}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all duration-200 bg-white/50 backdrop-blur-sm ${
                      classConflicts.length > 0
                        ? 'border-red-300 focus:ring-red-500 bg-red-50/50'
                        : 'border-gray-200 focus:ring-indigo-500'
                    }`}
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls._id} value={cls._id}>{cls.name} - {cls.level}</option>
                    ))}
                  </select>
                  {classConflicts.length > 0 && (
                    <motion.p
                      className="text-red-500 text-sm mt-2 flex items-center space-x-2"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <span>⚠️</span>
                      <span>{classConflicts[0].message}</span>
                    </motion.p>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Date *</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => {
                      setFormData({...formData, date: e.target.value});
                      // Check conflicts when date changes
                      setTimeout(checkConflicts, 100);
                    }}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                    required
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Exam Type *</label>
                  <select
                    value={formData.examType}
                    onChange={(e) => setFormData({...formData, examType: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                    required
                  >
                    <option value="midterm">Midterm</option>
                    <option value="final">Final</option>
                    <option value="quiz">Quiz</option>
                    <option value="practical">Practical</option>
                  </select>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Start Time *</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => {
                      setFormData({...formData, startTime: e.target.value});
                      // Check conflicts when time changes
                      setTimeout(checkConflicts, 100);
                    }}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                    required
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">End Time *</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => {
                      setFormData({...formData, endTime: e.target.value});
                      // Check conflicts when time changes
                      setTimeout(checkConflicts, 100);
                    }}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                    required
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Room *</label>
                  <input
                    type="text"
                    value={formData.room}
                    onChange={(e) => {
                      setFormData({...formData, room: e.target.value});
                      // Check conflicts when room changes
                      setTimeout(checkConflicts, 100);
                    }}
                    placeholder="e.g., Room 101"
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all duration-200 bg-white/50 backdrop-blur-sm ${
                      roomConflicts.length > 0
                        ? 'border-red-300 focus:ring-red-500 bg-red-50/50'
                        : 'border-gray-200 focus:ring-indigo-500'
                    }`}
                    required
                  />
                  {roomConflicts.length > 0 && (
                    <motion.p
                      className="text-red-500 text-sm mt-2 flex items-center space-x-2"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <span>⚠️</span>
                      <span>{roomConflicts[0].message}</span>
                    </motion.p>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.8 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Proctors * (1-3)</label>
                  <div className="space-y-2">
                    {teachers.filter(teacher => teacher.isActive).map(teacher => (
                      <label key={teacher._id} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.proctors.includes(teacher.user._id)}
                          onChange={(e) => {
                            const isChecked = e.target.checked;
                            const proctorId = teacher.user._id;
                            let newProctors = [...formData.proctors];

                            if (isChecked) {
                              // Add proctor if not already selected and under limit
                              if (newProctors.length >= 3) {
                                alert('Maximum 3 proctors allowed per exam');
                                return;
                              }
                              if (!newProctors.includes(proctorId)) {
                                newProctors.push(proctorId);
                              }
                            } else {
                              // Remove proctor
                              newProctors = newProctors.filter(id => id !== proctorId);
                            }

                            setFormData({...formData, proctors: newProctors});
                            // Check conflicts when proctors change
                            setTimeout(checkConflicts, 100);
                          }}
                          className="w-4 h-4 text-indigo-600 bg-gray-100 border-gray-300 rounded focus:ring-indigo-500 focus:ring-2"
                          disabled={!formData.proctors.includes(teacher.user._id) && formData.proctors.length >= 3}
                        />
                        <div className="flex-1">
                          <span className="font-medium text-gray-800">{teacher.name}</span>
                          <span className="text-sm text-gray-500 ml-2">({teacher.rank || 'Teacher'})</span>
                        </div>
                      </label>
                    ))}
                  </div>
                  {formData.proctors.length === 0 && (
                    <p className="text-red-500 text-sm mt-2">At least one proctor must be selected</p>
                  )}
                  {formData.proctors.length > 3 && (
                    <p className="text-red-500 text-sm mt-2">Maximum 3 proctors allowed</p>
                  )}
                  {proctorConflicts.length > 0 && (
                    <motion.p
                      className="text-red-500 text-sm mt-2 flex items-center space-x-2"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <span>⚠️</span>
                      <span>{proctorConflicts[0].message}</span>
                    </motion.p>
                  )}
                </motion.div>
              </div>

              {/* Conflict Summary */}
              {(roomConflicts.length > 0 || proctorConflicts.length > 0 || classConflicts.length > 0) && (
                <motion.div
                  className="bg-red-50/80 backdrop-blur-sm border border-red-200 rounded-2xl p-6 mb-6"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <h4 className="text-red-800 font-bold mb-3 flex items-center space-x-2">
                    <span className="text-xl">⚠️</span>
                    <span>Conflicts Detected</span>
                  </h4>
                  <div className="space-y-2">
                    {roomConflicts.map((conflict, index) => (
                      <motion.p
                        key={index}
                        className="text-red-700 text-sm flex items-center space-x-2"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <span>•</span>
                        <span>{conflict.message}</span>
                      </motion.p>
                    ))}
                    {proctorConflicts.map((conflict, index) => (
                      <motion.p
                        key={index}
                        className="text-red-700 text-sm flex items-center space-x-2"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <span>•</span>
                        <span>{conflict.message}</span>
                      </motion.p>
                    ))}
                    {classConflicts.map((conflict, index) => (
                      <motion.p
                        key={index}
                        className="text-red-700 text-sm flex items-center space-x-2"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <span>•</span>
                        <span>{conflict.message}</span>
                      </motion.p>
                    ))}
                  </div>
                  <p className="text-red-600 text-sm mt-4 font-medium">
                    Please resolve these conflicts before saving the exam schedule.
                  </p>
                </motion.div>
              )}

              <motion.div
                className="flex justify-end space-x-4 pt-6 border-t border-gray-100"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
              >
                <motion.button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all duration-200 font-medium"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Cancel
                </motion.button>
                <motion.button
                  type="submit"
                  disabled={
                    roomConflicts.length > 0 ||
                    proctorConflicts.length > 0 ||
                    classConflicts.length > 0 ||
                    !formData.proctors ||
                    formData.proctors.length === 0 ||
                    formData.proctors.length > 3
                  }
                  className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {editingSchedule ? 'Update Schedule' : 'Create Schedule'}
                </motion.button>
              </motion.div>
                </form>
                </div>
              </motion.div>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ExamSchedules;