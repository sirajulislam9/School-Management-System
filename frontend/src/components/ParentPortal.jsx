import { useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import Messages from './Messages';
import Notifications from './Notifications';
import Settings from './Settings';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const ParentPortal = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [childData, setChildData] = useState({
    attendance: [],
    grades: [],
    assignments: [],
    fees: []
  });
  const [newsNotices, setNewsNotices] = useState({ news: [], notices: [] });
  const [routines, setRoutines] = useState([]);
  const [selectedDay, setSelectedDay] = useState(new Date().toLocaleDateString('en-US', { weekday: 'long' }));
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // Map class levels from student format to subject format
  const mapClassLevel = useCallback((classLevel) => {
    const mapping = {
      '1': 'I',
      '2': 'II',
      '3': 'III',
      '4': 'IV',
      '5': 'V',
      '6': 'VI',
      '7': 'VII',
      '8': 'VIII',
      '9': 'IX',
      '10': 'X',
      'SSC': 'SSC',
      'HSC': 'HSC'
    };
    return mapping[classLevel] || classLevel;
  }, []);

  const fetchChildData = useCallback(async (childId) => {
    try {
      const [attendanceRes, gradesRes, assignmentsRes, feesRes] = await Promise.all([
        axios.get(`http://localhost:5000/api/parents/children/${childId}/attendance?month=${new Date().getMonth() + 1}&year=${new Date().getFullYear()}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        axios.get(`http://localhost:5000/api/parents/children/${childId}/grades`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        axios.get(`http://localhost:5000/api/parents/children/${childId}/assignments`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        axios.get(`http://localhost:5000/api/parents/children/${childId}/fees`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        })
      ]);

      setChildData({
        attendance: attendanceRes.data,
        grades: gradesRes.data,
        assignments: assignmentsRes.data,
        fees: feesRes.data
      });
    } catch (error) {
      console.error('Error fetching child data:', error);
    }
  }, []);

  const fetchChildren = useCallback(async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/parents/children', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setChildren(response.data);
      if (response.data.length > 0) {
        setSelectedChild(response.data[0]);
        fetchChildData(response.data[0].user._id);
        fetchRoutines(mapClassLevel(response.data[0].class));
      }
    } catch (error) {
      console.error('Error fetching children:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchChildData, mapClassLevel]);

  const fetchNewsNotices = useCallback(async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/parents/news-notices', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setNewsNotices(response.data);
    } catch (error) {
      console.error('Error fetching news and notices:', error);
    }
  }, []);

  const fetchRoutines = useCallback(async (classLevel) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/routines/by-class/${classLevel}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setRoutines(response.data);
    } catch (error) {
      console.error('Error fetching routines:', error);
    }
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'parent') {
      navigate('/parent/login');
      return;
    }
    fetchChildren();
    fetchNewsNotices();
  }, [user, navigate, fetchChildren, fetchNewsNotices]);

  // GSAP animations
  useEffect(() => {
    gsap.from('.parent-card', {
      opacity: 0,
      y: 50,
      duration: 0.8,
      stagger: 0.2,
      ease: 'power2.out'
    });

    gsap.from('.parent-menu-item', {
      opacity: 0,
      x: -30,
      duration: 0.6,
      stagger: 0.1,
      delay: 0.3,
      ease: 'power2.out'
    });
  }, []);

  const handleChildChange = (child) => {
    setSelectedChild(child);
    fetchChildData(child.user._id);
    fetchRoutines(mapClassLevel(child.class));
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getAttendancePercentage = () => {
    if (childData.attendance.length === 0) return 0;
    const presentDays = childData.attendance.filter(a => a.status === 'present').length;
    return Math.round((presentDays / childData.attendance.length) * 100);
  };


  const getPendingFees = () => {
    return childData.fees.filter(fee => fee.status === 'pending');
  };

  if (!user || user.role !== 'parent') {
    return (
      <div className="text-center mt-10 p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
          <h2 className="text-xl font-bold text-red-800 mb-4">Access Denied</h2>
          <p className="text-red-600 mb-4">
            You need to be logged in as a parent to access this page.
          </p>
          <button
            onClick={() => navigate('/parent/login')}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Go to Parent Login
          </button>
        </div>
      </div>
    );
  }

  if (loading) return <div className="text-center mt-10">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Left Sidebar */}
      <div className="w-1/4 bg-white shadow-lg min-h-screen">
        {/* Profile Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="text-center">
            <div className="w-20 h-20 rounded-full bg-green-500 flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-white">👨‍👩‍👧‍👦</span>
            </div>
            <h3 className="font-bold text-lg">{user.name}</h3>
            <p className="text-gray-600">Parent</p>
          </div>
        </div>

        {/* Children Selection */}
        {children.length > 0 && (
          <div className="p-4 border-b border-gray-200">
            <h4 className="font-semibold text-gray-700 mb-3">Select Child</h4>
            <div className="space-y-2">
              {children.map((child) => (
                <button
                  key={child._id}
                  onClick={() => handleChildChange(child)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition duration-200 ${
                    selectedChild?.user._id === child.user._id
                      ? 'bg-green-100 text-green-700'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  <div className="font-medium">{child.name}</div>
                  <div className="text-sm text-gray-500">
                    Class {child.class} - {child.section} | Roll {child.rollNumber}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Navigation Menu */}
        <div className="p-4">
          <nav className="space-y-2">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'overview' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📊 Overview
            </button>
            <button
              onClick={() => setActiveTab('attendance')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'attendance' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📅 Attendance
            </button>
            <button
              onClick={() => setActiveTab('grades')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'grades' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📈 Grades
            </button>
            <button
              onClick={() => setActiveTab('assignments')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'assignments' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📝 Assignments
            </button>
            <button
              onClick={() => setActiveTab('fees')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'fees' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              💰 Fees
            </button>
            <button
              onClick={() => setActiveTab('routine')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'routine' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📅 Routine
            </button>
            <button
              onClick={() => setActiveTab('messages')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'messages' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              💬 Messages
            </button>
            <button
              onClick={() => setActiveTab('notifications')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'notifications' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              🔔 Notifications
            </button>
            <button
              onClick={() => setActiveTab('news')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'news' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📰 News & Notices
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 parent-menu-item ${
                activeTab === 'settings' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              ⚙️ Settings
            </button>
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-3 rounded-lg transition duration-200 hover:bg-red-100 text-red-600 parent-menu-item"
            >
              🚪 Logout
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-3/4">
        {/* Header */}
        <div className="bg-white shadow-sm p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-800">Parent Portal</h1>
            <div className="text-right">
              <p className="text-sm text-gray-600">Welcome back,</p>
              <p className="font-semibold">{user.name}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {selectedChild ? (
            <>
              {/* Child Info Header */}
              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 mb-8 parent-card">
                <h2 className="text-2xl font-heading font-bold mb-4">{selectedChild.name}</h2>
                <div className="flex items-center space-x-6 text-sm text-gray-600 font-sans">
                  <span>Student ID: {selectedChild.studentId}</span>
                  <span>Class: {selectedChild.class} - {selectedChild.section}</span>
                  <span>Roll: {selectedChild.rollNumber}</span>
                </div>
              </div>

              {/* Tab Content */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
                  <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center parent-card">
                    <h3 className="text-3xl font-heading font-bold text-blue-800">{getAttendancePercentage()}%</h3>
                    <p className="text-blue-600 font-sans text-lg">Attendance Rate</p>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center parent-card">
                    <h3 className="text-3xl font-heading font-bold text-green-800">{childData.grades.length}</h3>
                    <p className="text-green-600 font-sans text-lg">Total Grades</p>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center parent-card">
                    <h3 className="text-3xl font-heading font-bold text-orange-800">{childData.assignments.length}</h3>
                    <p className="text-orange-600 font-sans text-lg">Assignments</p>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center parent-card">
                    <h3 className="text-3xl font-heading font-bold text-red-800">{getPendingFees().length}</h3>
                    <p className="text-red-600 font-sans text-lg">Pending Fees</p>
                  </div>
                </div>
              )}

              {activeTab === 'attendance' && (
                <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 parent-card">
                  <h3 className="text-2xl font-heading font-bold mb-6">Monthly Attendance</h3>
                  <div className="grid grid-cols-7 gap-4">
                    {childData.attendance.map((record, index) => (
                      <div
                        key={index}
                        className={`p-4 text-center text-sm rounded-2xl font-sans ${
                          record.status === 'present'
                            ? 'bg-green-100 text-green-800'
                            : record.status === 'absent'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        <div className="font-bold text-lg">{new Date(record.date).getDate()}</div>
                        <div className="text-xs capitalize">{record.status}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'grades' && (
                <div className="space-y-6">
                  {childData.grades.map((grade) => (
                    <div key={grade._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 parent-card">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-heading font-bold text-xl">{grade.subject.name}</h4>
                          <p className="text-gray-600 font-sans">{grade.examName} - {grade.examType}</p>
                          <p className="text-sm text-gray-500 font-sans">
                            {new Date(grade.examDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-heading font-bold text-blue-600">{grade.grade}</div>
                          <div className="text-sm text-gray-600 font-sans">
                            {grade.marksObtained}/{grade.totalMarks} ({grade.percentage}%)
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'assignments' && (
                <div className="space-y-6">
                  {childData.assignments.map((assignment) => (
                    <div key={assignment._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 parent-card">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-heading font-bold text-xl">{assignment.title}</h4>
                          <p className="text-gray-600 font-sans">{assignment.subject.name}</p>
                          <p className="text-sm text-gray-500 font-sans">
                            Due: {new Date(assignment.dueDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`px-4 py-2 rounded-2xl text-sm font-sans ${
                            new Date(assignment.dueDate) < new Date()
                              ? 'bg-red-100 text-red-800'
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {new Date(assignment.dueDate) < new Date() ? 'Overdue' : 'Pending'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'fees' && (
                <div className="space-y-6">
                  {childData.fees.map((fee) => (
                    <div key={fee._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 parent-card">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-heading font-bold text-xl">{fee.feeType} Fee</h4>
                          <p className="text-gray-600 font-sans">{fee.description}</p>
                          <p className="text-sm text-gray-500 font-sans">
                            Due: {new Date(fee.dueDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-heading font-bold text-green-600">${fee.amount}</div>
                          <span className={`px-4 py-2 rounded-2xl text-sm font-sans ${
                            fee.status === 'paid'
                              ? 'bg-green-100 text-green-800'
                              : fee.status === 'overdue'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {fee.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'messages' && (
                <Messages userRole="parent" userId={user._id} />
              )}

              {activeTab === 'notifications' && (
                <Notifications userId={user._id} />
              )}

              {activeTab === 'routine' && (
                <div className="space-y-8">
                  <h3 className="text-2xl font-heading font-bold">📅 Class Routine</h3>
                  <div className="mb-8">
                    <div className="flex space-x-4 overflow-x-auto pb-4">
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                        <button
                          key={day}
                          onClick={() => setSelectedDay(day)}
                          className={`px-6 py-3 rounded-2xl whitespace-nowrap font-sans transition duration-200 ${
                            selectedDay === day ? 'bg-blue-500 text-white' : 'bg-gray-200 hover:bg-gray-300'
                          }`}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-6">
                    {routines
                      .filter(r => r.dayOfWeek === selectedDay)
                      .sort((a, b) => a.startTime.localeCompare(b.startTime))
                      .map(routine => (
                        <div key={routine._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 parent-card">
                          <div className="flex justify-between items-center">
                            <div>
                              <h4 className="font-heading font-bold text-xl">{routine.subject?.name || 'Unknown Subject'}</h4>
                              <p className="text-gray-600 font-sans">Teacher: {routine.teacher?.name || 'Unknown Teacher'}</p>
                              <p className="text-gray-600 font-sans">Room: {routine.room}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-heading font-semibold text-lg">{routine.startTime} - {routine.endTime}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    {routines.filter(r => r.dayOfWeek === selectedDay).length === 0 && (
                      <p className="text-center text-gray-500 py-8 font-sans">No classes scheduled for {selectedDay}</p>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <Settings />
              )}

              {activeTab === 'news' && (
                <div className="space-y-8">
                  <div>
                    <h3 className="text-2xl font-heading font-bold mb-6">School News</h3>
                    <div className="space-y-6">
                      {newsNotices.news.map((item) => (
                        <div key={item._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 parent-card">
                          <h4 className="font-heading font-bold text-xl">{item.title}</h4>
                          <p className="text-gray-600 mt-4 font-sans">{item.content}</p>
                          <p className="text-sm text-gray-500 mt-4 font-sans">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-2xl font-heading font-bold mb-6">School Notices</h3>
                    <div className="space-y-6">
                      {newsNotices.notices.map((notice) => (
                        <div key={notice._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 parent-card">
                          <h4 className="font-heading font-bold text-xl">{notice.title}</h4>
                          <p className="text-gray-600 mt-4 font-sans">{notice.content}</p>
                          <p className="text-sm text-gray-500 mt-4 font-sans">
                            {new Date(notice.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-3xl border-2 border-dashed border-gray-300 parent-card">
              <div className="text-5xl mb-4">👨‍👩‍👧‍👦</div>
              <h3 className="text-xl font-heading font-bold text-gray-600 mb-2">No Children Found</h3>
              <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4 font-sans">
                Your children haven't been registered yet. Please contact school administration.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ParentPortal;