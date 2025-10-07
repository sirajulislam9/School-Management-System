import { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import Settings from './Settings';

const TeacherPortal = () => {
  const { user, logout, profileImage } = useContext(AuthContext);
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [notices, setNotices] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedDayRoutines, setSelectedDayRoutines] = useState([]);
  const [selectedHoliday, setSelectedHoliday] = useState(null);
  const [selectedDayDate, setSelectedDayDate] = useState(null);
  const [scheduleDate, setScheduleDate] = useState(new Date());
  const [scheduleRoutines, setScheduleRoutines] = useState([]);
  const [upcomingRoutines, setUpcomingRoutines] = useState([]);

  // Assignment management state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    description: '',
    subject: '',
    classId: '',
    dueDate: '',
    scheduledReleaseDate: '',
    status: 'draft',
    assignedSubjects: []
  });

  useEffect(() => {
    if (!user || (!user._id && !user.id)) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Check cache first
        const cacheKey = `teacher_dashboard_${user._id || user.id}`;
        const cached = localStorage.getItem(cacheKey);
        const cacheTime = localStorage.getItem(`${cacheKey}_time`);
        const now = Date.now();
        const cacheExpiry = 5 * 60 * 1000; // 5 minutes

        if (cached && cacheTime && (now - parseInt(cacheTime)) < cacheExpiry) {
          const cachedData = JSON.parse(cached);
          setClasses(cachedData.classes);
          setAssignments(cachedData.assignments);
          setNotices(cachedData.notices);
          setHolidays(cachedData.holidays);
          setScheduleRoutines(cachedData.scheduleRoutines);
          setUpcomingRoutines(cachedData.upcomingRoutines);
          setScheduleDate(new Date(cachedData.scheduleDate));
          setLoading(false);
          return;
        }

        const today = new Date();
        const dayOfWeek = today.getDay();
        let schedDate = new Date(today);
        if (dayOfWeek === 5 || dayOfWeek === 6) { // Friday or Saturday
          schedDate.setDate(today.getDate() + 1);
        }
        setScheduleDate(schedDate);
        const scheduleDateStr = schedDate.getFullYear() + '-' + String(schedDate.getMonth() + 1).padStart(2, '0') + '-' + String(schedDate.getDate()).padStart(2, '0');

        // Get tomorrow's date for upcoming routines
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.getFullYear() + '-' + String(tomorrow.getMonth() + 1).padStart(2, '0') + '-' + String(tomorrow.getDate()).padStart(2, '0');

        const [classesRes, assignmentsRes, noticesRes, holidaysRes, scheduleRoutinesRes, teacherRoutinesRes, upcomingRoutinesRes] = await Promise.all([
          axios.get('http://localhost:5000/api/classes', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }),
          axios.get('http://localhost:5000/api/assignments', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }),
          axios.get('http://localhost:5000/api/notices', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }),
          axios.get('http://localhost:5000/api/holidays', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }),
          axios.get(`http://localhost:5000/api/routines/by-teacher/${user._id || user.id}/date/${scheduleDateStr}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }).catch(() => ({ data: [] })), // Handle case where no routines for the date
          axios.get(`http://localhost:5000/api/routines/by-teacher/${user._id || user.id}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }).catch(() => ({ data: [] })), // Handle case where no routines
          axios.get(`http://localhost:5000/api/routines/by-teacher/${user._id || user.id}/date/${tomorrowStr}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }).catch(() => ({ data: [] })) // Handle case where no routines for tomorrow
        ]);

        // Get unique class levels from teacher's routines
        const teacherClassLevels = [...new Set(teacherRoutinesRes.data.map(routine => routine.classLevel))];

        // Filter classes based on teacher's assigned class levels
        const filteredClasses = classesRes.data.filter(cls => teacherClassLevels.includes(cls.level));
        const filteredAssignments = assignmentsRes.data.filter(assignment =>
          assignment.teacher === (user._id || user.id)
        );

        setClasses(filteredClasses);
        setAssignments(filteredAssignments);
        setNotices(noticesRes.data);
        setHolidays(holidaysRes.data);
        setScheduleRoutines(scheduleRoutinesRes.data || []);
        setUpcomingRoutines(upcomingRoutinesRes.data || []);

        // Cache the data
        const dataToCache = {
          classes: filteredClasses,
          assignments: filteredAssignments,
          notices: noticesRes.data,
          holidays: holidaysRes.data,
          scheduleRoutines: scheduleRoutinesRes.data || [],
          upcomingRoutines: upcomingRoutinesRes.data || [],
          scheduleDate: schedDate.toISOString()
        };
        localStorage.setItem(cacheKey, JSON.stringify(dataToCache));
        localStorage.setItem(`${cacheKey}_time`, now.toString());
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Assignment management functions
  const handleCreateAssignment = () => {
    // Get assigned subjects for this teacher
    const assignedSubjects = [];
    classes.forEach(cls => {
      cls.teacherAssignments?.forEach(ta => {
        if (ta.teacher._id === (user._id || user.id)) {
          assignedSubjects.push({
            subject: ta.subject,
            class: cls
          });
        }
      });
    });

    setAssignmentForm({
      title: '',
      description: '',
      subject: '',
      classId: '',
      dueDate: '',
      scheduledReleaseDate: '',
      status: 'draft',
      assignedSubjects // Add assigned subjects to form
    });
    setEditingAssignment(null);
    setShowCreateModal(true);
  };

  const handleEditAssignment = (assignment) => {
    // Get assigned subjects for this teacher
    const assignedSubjects = [];
    classes.forEach(cls => {
      cls.teacherAssignments?.forEach(ta => {
        if (ta.teacher._id === (user._id || user.id)) {
          assignedSubjects.push({
            subject: ta.subject,
            class: cls
          });
        }
      });
    });

    setAssignmentForm({
      title: assignment.title,
      description: assignment.description,
      subject: assignment.subject?._id || assignment.subject,
      classId: assignment.class?._id || assignment.class,
      dueDate: assignment.dueDate ? new Date(assignment.dueDate).toISOString().split('T')[0] : '',
      scheduledReleaseDate: assignment.scheduledReleaseDate ? new Date(assignment.scheduledReleaseDate).toISOString().split('T')[0] : '',
      status: assignment.status,
      assignedSubjects // Add assigned subjects to form
    });
    setEditingAssignment(assignment);
    setShowCreateModal(true);
  };

  const handleDeleteAssignment = async (assignmentId) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/assignments/${assignmentId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      setAssignments(assignments.filter(assignment => assignment._id !== assignmentId));
    } catch (error) {
      console.error('Error deleting assignment:', error);
      alert('Failed to delete assignment');
    }
  };

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();

    try {
      const assignmentData = {
        title: assignmentForm.title,
        description: assignmentForm.description,
        subject: assignmentForm.subject,
        class: assignmentForm.classId,
        dueDate: assignmentForm.dueDate,
        scheduledReleaseDate: assignmentForm.scheduledReleaseDate || undefined,
        status: assignmentForm.status
      };

      if (editingAssignment) {
        // Update existing assignment
        const response = await axios.put(
          `http://localhost:5000/api/assignments/${editingAssignment._id}`,
          assignmentData,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }
        );

        setAssignments(assignments.map(assignment =>
          assignment._id === editingAssignment._id ? response.data : assignment
        ));
      } else {
        // Create new assignment
        const response = await axios.post(
          'http://localhost:5000/api/assignments',
          assignmentData,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }
        );

        setAssignments([...assignments, response.data]);
      }

      setShowCreateModal(false);
    } catch (error) {
      console.error('Error saving assignment:', error);
      alert('Failed to save assignment: ' + (error.response?.data?.error || error.message));
    }
  };

  // Access control
  if (!user || user.role !== 'teacher') {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to access this page.</p>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const renderDashboard = () => (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-blue-50 p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Welcome back, {user.name}!
        </h2>
        <p className="text-gray-600">
          You have {classes.length} classes and {assignments.length} assignments
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Total Classes</h3>
          <p className="text-3xl font-bold text-blue-600">{classes.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Total Assignments</h3>
          <p className="text-3xl font-bold text-green-600">{assignments.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Total Students</h3>
          <p className="text-3xl font-bold text-purple-600">
            {classes.reduce((sum, cls) => sum + (cls.students?.length || 0), 0)}
          </p>
        </div>
      </div>

      {/* Upcoming Holidays */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Upcoming Holidays</h3>
        {holidays.length > 0 ? (
          <div className="space-y-3">
            {holidays
              .filter(holiday => new Date(holiday.startDate) >= new Date())
              .slice(0, 3)
              .map(holiday => (
                <div key={holiday._id} className="border-l-4 border-green-500 pl-4">
                  <h4 className="font-semibold text-gray-800">{holiday.title}</h4>
                  <p className="text-gray-600 text-sm mt-1">
                    {new Date(holiday.startDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                    {holiday.endDate && new Date(holiday.startDate).toDateString() !== new Date(holiday.endDate).toDateString() && (
                      <> to {new Date(holiday.endDate).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}</>
                    )}
                  </p>
                  {holiday.description && (
                    <p className="text-gray-500 text-xs mt-1">{holiday.description}</p>
                  )}
                </div>
              ))}
          </div>
        ) : (
          <p className="text-gray-500">No upcoming holidays</p>
        )}
      </div>

      {/* Schedule */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-xl font-bold text-gray-800 mb-4">
          Schedule for {scheduleDate.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </h3>
        {scheduleRoutines.length > 0 ? (
          <div className="space-y-3">
            {scheduleRoutines.map(routine => (
              <div key={routine._id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center space-x-4">
                    <span className="font-semibold text-gray-800">
                      Period {routine.period}
                    </span>
                    <span className="text-gray-600">
                      {routine.startTime} - {routine.endTime}
                    </span>
                    <span className="text-blue-600 font-medium">
                      {routine.subject?.name || 'N/A'}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    Class {routine.classLevel} • Room {routine.room}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No classes scheduled for this day</p>
        )}
      </div>

      {/* Recent Notices */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Recent Notices</h3>
        {notices.length > 0 ? (
          <div className="space-y-3">
            {notices.slice(0, 3).map(notice => (
              <div key={notice._id} className="border-l-4 border-blue-500 pl-4">
                <h4 className="font-semibold text-gray-800">{notice.title}</h4>
                <p className="text-gray-600 text-sm mt-1">
                  {notice.content?.substring(0, 100)}...
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(notice.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No notices available</p>
        )}
      </div>
    </div>
  );

  const renderClassSection = () => {
    // Get assigned subjects for this teacher
    const assignedSubjects = [];
    classes.forEach(cls => {
      cls.teacherAssignments?.forEach(ta => {
        if (ta.teacher._id === (user._id || user.id)) {
          assignedSubjects.push({
            subject: ta.subject,
            class: cls
          });
        }
      });
    });

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-800">Class Section</h2>
        </div>

        {/* Assigned Subjects */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-bold text-gray-800 mb-4">My Assigned Subjects</h3>
          {assignedSubjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assignedSubjects.map((item, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <h4 className="font-semibold text-lg text-blue-600">{item.subject.name}</h4>
                  <p className="text-gray-600">Class: {item.class.name} - Section {item.class.section}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No subjects assigned yet</p>
          )}
        </div>

        {/* Upcoming Classes */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Next Day's Classes</h3>
          {upcomingRoutines.length > 0 ? (
            <div className="space-y-3">
              {upcomingRoutines.map(routine => (
                <div key={routine._id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center space-x-4">
                      <span className="font-semibold text-gray-800">
                        Period {routine.period}
                      </span>
                      <span className="text-gray-600">
                        {routine.startTime} - {routine.endTime}
                      </span>
                      <span className="text-blue-600 font-medium">
                        {routine.subject?.name || 'N/A'}
                      </span>
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      Class {routine.classLevel} - Section {routine.section} • Room {routine.room}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No classes scheduled for tomorrow</p>
          )}
        </div>
      </div>
    );
  };

  const renderAssignments = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">My Assignments</h2>
        <button
          onClick={handleCreateAssignment}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
        >
          + Create Assignment
        </button>
      </div>

      {assignments.length > 0 ? (
        <div className="space-y-4">
          {assignments.map(assignment => (
            <div key={assignment._id} className="bg-white p-6 rounded-lg shadow">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-800 mb-2">
                    {assignment.title}
                  </h3>
                  <p className="text-gray-600 mb-2">{assignment.description}</p>
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <span>Class: {assignment.class?.name || 'N/A'}</span>
                    <span>Subject: {assignment.subject?.name || 'N/A'}</span>
                    <span>Due: {new Date(assignment.dueDate).toLocaleDateString()}</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      assignment.status === 'published'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {assignment.status}
                    </span>
                  </div>
                  {assignment.submissions && (
                    <div className="mt-2 text-sm text-blue-600">
                      {assignment.submissions.length} submission(s)
                    </div>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEditAssignment(assignment)}
                    className="text-blue-600 hover:text-blue-800 px-3 py-1 rounded"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteAssignment(assignment._id)}
                    className="text-red-600 hover:text-red-800 px-3 py-1 rounded"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No assignments found</p>
          <p className="text-gray-400">Create your first assignment to get started</p>
        </div>
      )}

      {/* Assignment Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingAssignment ? 'Edit Assignment' : 'Create New Assignment'}
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitAssignment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={assignmentForm.title}
                  onChange={(e) => setAssignmentForm({...assignmentForm, title: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={assignmentForm.description}
                  onChange={(e) => setAssignmentForm({...assignmentForm, description: e.target.value})}
                  rows="4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject *
                  </label>
                  <select
                    value={assignmentForm.subject}
                    onChange={(e) => setAssignmentForm({...assignmentForm, subject: e.target.value, classId: ''})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Subject</option>
                    {assignmentForm.assignedSubjects?.map((item, index) => (
                      <option key={index} value={item.subject._id}>
                        {item.subject.name} (Class {item.class.level} - Section {item.class.section})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Class *
                  </label>
                  <select
                    value={assignmentForm.classId}
                    onChange={(e) => setAssignmentForm({...assignmentForm, classId: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    disabled={!assignmentForm.subject}
                  >
                    <option value="">Select Class</option>
                    {assignmentForm.assignedSubjects
                      ?.filter(item => item.subject._id === assignmentForm.subject)
                      .map((item, index) => (
                        <option key={index} value={item.class._id}>
                          {item.class.name} ({item.class.level} - Section {item.class.section})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    value={assignmentForm.dueDate}
                    onChange={(e) => setAssignmentForm({...assignmentForm, dueDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Release Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={assignmentForm.scheduledReleaseDate}
                    onChange={(e) => setAssignmentForm({...assignmentForm, scheduledReleaseDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={assignmentForm.status}
                  onChange={(e) => setAssignmentForm({...assignmentForm, status: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  {editingAssignment ? 'Update Assignment' : 'Create Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  const renderSchedule = () => {
    const currentMonth = selectedDate.getMonth();
    const currentYear = selectedDate.getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Helper function to get date string in local time (GMT+6)
    const getLocalDateString = (date) => {
      return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
    };

    // Fixed off days (Friday = 5, Saturday = 6)
    const isOffDay = (dayIndex) => dayIndex === 6 || dayIndex === 5;

    // Get holiday for date
    const getHoliday = (date) => {
      const dateStr = getLocalDateString(date);
      return holidays.find(holiday => {
        const startStr = getLocalDateString(new Date(holiday.startDate));
        const endStr = holiday.endDate ? getLocalDateString(new Date(holiday.endDate)) : startStr;
        return dateStr >= startStr && dateStr <= endStr;
      });
    };

    const handleDayClick = async (day) => {
      const clickedDate = new Date(currentYear, currentMonth, day);

      const holiday = getHoliday(clickedDate);
      if (holiday) {
        setSelectedHoliday(holiday);
        setSelectedDayRoutines([]);
        setSelectedDayDate(clickedDate);
        return;
      }

      // Don't fetch routines for off days
      if (isOffDay(clickedDate.getDay())) {
        setSelectedDayRoutines([]);
        setSelectedHoliday(null);
        setSelectedDayDate(null);
        return;
      }

      try {
        const response = await axios.get(
          `http://localhost:5000/api/routines/by-teacher/${user._id || user.id}/date/${getLocalDateString(clickedDate)}`,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }
        );

        setSelectedDayRoutines(response.data);
        setSelectedHoliday(null);
        setSelectedDayDate(clickedDate);
      } catch (error) {
        console.error('Error fetching routines:', error);
        setSelectedDayRoutines([]);
        setSelectedHoliday(null);
        setSelectedDayDate(null);
      }
    };

    const handleMonthChange = (direction) => {
      const newDate = new Date(selectedDate);
      newDate.setMonth(newDate.getMonth() + direction);
      setSelectedDate(newDate);
    };

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-800">My Schedule</h2>
        </div>

        {/* Legend */}
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-lg font-semibold mb-3">Calendar Legend</h3>
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-blue-100 border border-blue-300 rounded mr-2"></div>
              <span>Today</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-gray-100 border border-gray-300 rounded mr-2"></div>
              <span>Regular Day</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-red-100 border border-red-300 rounded mr-2"></div>
              <span>Off Day (Fri/Sat)</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-green-100 border border-green-300 rounded mr-2"></div>
              <span>Holiday</span>
            </div>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => handleMonthChange(-1)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            ← Previous
          </button>
          <h3 className="text-xl font-bold text-gray-800">
            {monthNames[currentMonth]} {currentYear}
          </h3>
          <button
            onClick={() => handleMonthChange(1)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Next →
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="grid grid-cols-7 gap-2 mb-4">
            {dayNames.map(day => (
              <div key={day} className="text-center font-bold text-gray-700 py-2">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {/* Empty cells for days before the first day of the month */}
            {Array.from({ length: firstDayOfMonth }, (_, i) => (
              <div key={`empty-${i}`} className="h-12"></div>
            ))}

            {/* Days of the month */}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const date = new Date(currentYear, currentMonth, day);
              const dayOfWeek = date.getDay();
              const isToday = new Date().toDateString() === date.toDateString();
              const offDay = isOffDay(dayOfWeek);
              const holiday = getHoliday(date);

              let dayClass = 'h-12 rounded-lg border hover:bg-blue-50 transition-colors ';
              if (isToday) {
                dayClass += 'bg-blue-100 border-blue-300 ';
              } else if (offDay) {
                dayClass += 'bg-red-100 border-red-300 ';
              } else if (holiday) {
                dayClass += 'bg-green-100 border-green-300 ';
              } else {
                dayClass += 'border-gray-200 ';
              }

              return (
                <button
                  key={day}
                  onClick={() => handleDayClick(day)}
                  className={dayClass}
                  disabled={offDay}
                  title={holiday ? holiday.title : offDay ? 'Off Day' : ''}
                >
                  <div className="text-center">
                    <div>{day}</div>
                    {holiday && (
                      <div className="text-xs text-green-700 font-medium truncate">
                        {holiday.title.length > 6 ? holiday.title.substring(0, 6) + '...' : holiday.title}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Routines */}
        {selectedDayRoutines.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Schedule for {selectedDayDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </h3>

            <div className="space-y-3">
              {selectedDayRoutines.map(routine => (
                <div key={routine._id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center space-x-4">
                      <span className="font-semibold text-gray-800">
                        Period {routine.period}
                      </span>
                      <span className="text-gray-600">
                        {routine.startTime} - {routine.endTime}
                      </span>
                      <span className="text-blue-600 font-medium">
                        {routine.subject?.name || 'N/A'}
                      </span>
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      Class {routine.classLevel} • Room {routine.room}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Selected Holiday */}
        {selectedHoliday && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Holiday on {selectedDayDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </h3>

            <div className="space-y-3">
              <div className="border rounded-lg p-4">
                <h4 className="font-semibold text-gray-800">{selectedHoliday.title}</h4>
                <p className="text-gray-600 mt-1">{selectedHoliday.description}</p>
                <p className="text-sm text-gray-500 mt-2">
                  {new Date(selectedHoliday.startDate).toLocaleDateString()}
                  {selectedHoliday.endDate && new Date(selectedHoliday.startDate).toDateString() !== new Date(selectedHoliday.endDate).toDateString() && (
                    <> to {new Date(selectedHoliday.endDate).toLocaleDateString()}</>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {(selectedDayRoutines.length === 0 && !selectedHoliday) && (
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <p className="text-gray-500">
              {selectedDayRoutines === null ?
                'Click on a regular day to view your schedule' :
                'No classes scheduled for this day'
              }
            </p>
          </div>
        )}
      </div>
    );
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return renderDashboard();
      case 'class-section':
        return renderClassSection();
      case 'assignments':
        return renderAssignments();
      case 'schedule':
        return renderSchedule();
      case 'settings':
        return <Settings />;
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg min-h-screen">
        {/* Profile Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center mx-auto mb-4">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="w-full h-full object-cover rounded-full" />
              ) : (
                <span className="text-2xl text-white">👨‍🏫</span>
              )}
            </div>
            <h3 className="font-bold text-lg text-gray-800">{user.name}</h3>
            <p className="text-gray-600">Teacher</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4">
          <div className="space-y-2">
            <button
              onClick={() => setActiveSection('dashboard')}
              className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                activeSection === 'dashboard'
                  ? 'bg-blue-100 text-blue-700'
                  : 'hover:bg-gray-100'
              }`}
            >
              📊 Dashboard
            </button>
            <button
              onClick={() => setActiveSection('class-section')}
              className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                activeSection === 'class-section'
                  ? 'bg-blue-100 text-blue-700'
                  : 'hover:bg-gray-100'
              }`}
            >
              📚 Class Section
            </button>
            <button
              onClick={() => setActiveSection('assignments')}
              className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                activeSection === 'assignments'
                  ? 'bg-blue-100 text-blue-700'
                  : 'hover:bg-gray-100'
              }`}
            >
              📝 Assignments
            </button>
            <button
              onClick={() => setActiveSection('schedule')}
              className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                activeSection === 'schedule'
                  ? 'bg-blue-100 text-blue-700'
                  : 'hover:bg-gray-100'
              }`}
            >
              📅 Schedule
            </button>
            <button
              onClick={() => setActiveSection('settings')}
              className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                activeSection === 'settings'
                  ? 'bg-blue-100 text-blue-700'
                  : 'hover:bg-gray-100'
              }`}
            >
              ⚙️ Settings
            </button>
          </div>
        </nav>

        {/* Logout Button */}
        <div className="absolute bottom-0 w-64 p-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="w-full bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors"
          >
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8">
        {renderContent()}
      </div>
    </div>
  );
};

export default TeacherPortal;