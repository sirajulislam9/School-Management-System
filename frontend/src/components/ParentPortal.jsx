import { useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import Messages from './Messages';
import Notifications from './Notifications';
import Settings from './Settings';
import ParentAttendanceView from './ParentAttendanceView';
import SupportTickets from './SupportTickets';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import schoolLogo from '../assets/school-logo.png';
import { motion } from 'framer-motion';

gsap.registerPlugin(ScrollTrigger);

const ParentPortal = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [childData, setChildData] = useState({
    attendance: [],
    assignments: [],
    fees: [],
    subjects: [],
    grades: []
  });
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState(null);
  const [newsNotices, setNewsNotices] = useState({ news: [], notices: [] });
  const [routines, setRoutines] = useState([]);
  const [selectedDay, setSelectedDay] = useState(new Date().toLocaleDateString('en-US', { weekday: 'long' }));
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // Map class levels from student format to subject format
  const mapClassLevel = useCallback((classLevel) => {
    const mapping = {
      'Reception': 'Reception',
      'Year 1': 'Year 1',
      'Year 2': 'Year 2',
      'Year 3': 'Year 3',
      'Year 4': 'Year 4',
      'Year 5': 'Year 5',
      'Year 6': 'Year 6',
      'Year 7': 'Year 7',
      'Year 8': 'Year 8',
      'Year 9': 'Year 9',
      'Year 10': 'Year 10',
      'Year 11': 'Year 11',
      'Year 12': 'Year 12',
      'Year 13': 'Year 13'
    };
    return mapping[classLevel] || classLevel;
  }, []);

  const fetchChildData = useCallback(async (childId) => {
    try {
      const [attendanceRes, assignmentsRes, feesRes, subjectsRes, gradesRes] = await Promise.all([
        axios.get(`http://localhost:5000/api/parents/children/${childId}/attendance?month=${new Date().getMonth() + 1}&year=${new Date().getFullYear()}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        axios.get(`http://localhost:5000/api/parents/children/${childId}/assignments`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        axios.get(`http://localhost:5000/api/parents/children/${childId}/fees`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        axios.get(`http://localhost:5000/api/parents/children/${childId}/subjects`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        axios.get(`http://localhost:5000/api/parents/children/${childId}/grades`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        })
      ]);

      setChildData({
        attendance: attendanceRes.data,
        assignments: assignmentsRes.data,
        fees: feesRes.data,
        subjects: subjectsRes.data,
        grades: gradesRes.data
      });
    } catch (error) {
      console.error('Error fetching child data:', error);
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
  }, [fetchChildData, mapClassLevel, fetchRoutines]);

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

  useEffect(() => {
    // Check if token exists (user might still be loading from token)
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/parent/login');
      return;
    }

    // If user is loaded and not a parent, redirect
    if (user && user.role !== 'Parent') {
      navigate('/parent/login');
      return;
    }

    // If user is loaded and is a parent, fetch data
    if (user && user.role === 'Parent') {
      fetchChildren();
      fetchNewsNotices();
    }
  }, [user, navigate, fetchChildren, fetchNewsNotices]);

  // GSAP animations
  useEffect(() => {
    gsap.fromTo('.parent-card',
      {
        opacity: 0,
        y: 30,
        scale: 0.95
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.8,
        stagger: 0.15,
        ease: 'back.out(1.7)',
        delay: 0.2
      }
    );

    gsap.fromTo('.menu-item',
      {
        opacity: 0,
        x: -20,
        scale: 0.95
      },
      {
        opacity: 1,
        x: 0,
        scale: 1,
        duration: 0.6,
        stagger: 0.08,
        ease: 'back.out(1.7)',
        delay: 0.5
      }
    );

    // Floating background elements animation
    gsap.to('.floating-bg-1', {
      y: '+=20',
      duration: 4,
      ease: 'power1.inOut',
      yoyo: true,
      repeat: -1
    });

    gsap.to('.floating-bg-2', {
      y: '-=15',
      duration: 3,
      ease: 'power1.inOut',
      yoyo: true,
      repeat: -1,
      delay: 1
    });

    gsap.to('.floating-bg-3', {
      x: '+=10',
      y: '+=10',
      duration: 5,
      ease: 'power1.inOut',
      yoyo: true,
      repeat: -1,
      delay: 0.5
    });

    gsap.to('.floating-bg-4', {
      x: '-=15',
      y: '+=25',
      duration: 6,
      ease: 'power1.inOut',
      yoyo: true,
      repeat: -1,
      delay: 1.5
    });

    gsap.to('.floating-bg-5', {
      x: '+=20',
      y: '-=10',
      duration: 4.5,
      ease: 'power1.inOut',
      yoyo: true,
      repeat: -1,
      delay: 2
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

  // Check if student has submitted an assignment
  const getSubmissionStatus = (assignment) => {
    if (!selectedChild) return null;
    return assignment.submissions?.find(sub => sub.student._id === selectedChild.user._id);
  };

  const handlePayFee = async (feeId) => {
    try {
      const response = await axios.post(`http://localhost:5000/api/parents/fees/${feeId}/pay`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      if (response.data) {
        // Refresh fees data
        fetchChildData(selectedChild.user._id);
        alert('Payment successful! Admin has been notified.');
      }
    } catch (error) {
      console.error('Payment error:', error);
      alert('Payment failed. Please try again.');
    }
  };

  if (!user || user.role !== 'Parent') {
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
    <motion.div
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="floating-bg-1 absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-green-400/20 to-teal-400/20 rounded-full blur-3xl"></div>
        <div className="floating-bg-2 absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-pink-400/20 rounded-full blur-3xl"></div>
        <div className="floating-bg-3 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-blue-400/10 rounded-full blur-3xl"></div>
        <div className="floating-bg-4 absolute top-1/4 right-1/4 w-48 h-48 bg-gradient-to-br from-purple-400/15 to-pink-400/15 rounded-full blur-2xl"></div>
        <div className="floating-bg-5 absolute bottom-1/4 left-1/4 w-56 h-56 bg-gradient-to-br from-indigo-400/10 to-blue-400/10 rounded-full blur-3xl"></div>
      </div>

      {/* Left Sidebar */}
      <div className="w-80 bg-white/95 backdrop-blur-xl shadow-2xl min-h-screen border-r border-white/20 relative z-10 lg:block hidden">
        {/* Profile Section */}
        <div className="p-8 border-b border-gray-100/50">
          <div className="text-center">
            <div className="relative inline-block mb-6">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center shadow-xl overflow-hidden ring-4 ring-white/50">
                <span className="text-3xl text-white">👨‍👩‍👧‍👦</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-lg"></div>
            </div>
            <h3 className="font-bold text-xl text-gray-800 mb-1">{user.name}</h3>
            <p className="text-green-600 font-medium mb-2">Parent</p>
            <div className="bg-gray-50/80 rounded-xl p-3">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-800">Role:</span> Parent
              </p>
            </div>
          </div>
        </div>

        {/* Children Selection */}
        {children.length > 0 && (
          <div className="p-6 border-b border-gray-100/50">
            <h4 className="font-semibold text-gray-700 mb-4">Select Child</h4>
            <div className="space-y-3">
              {children.map((child) => (
                <button
                  key={child._id}
                  onClick={() => handleChildChange(child)}
                  className={`w-full text-left px-4 py-3 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] group ${
                    selectedChild?.user._id === child.user._id
                      ? 'bg-gradient-to-r from-green-500 to-teal-600 text-white shadow-xl shadow-green-500/25'
                      : 'hover:bg-white/80 hover:shadow-lg text-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                      <span className="text-sm">👨‍🎓</span>
                    </div>
                    <div>
                      <div className="font-medium">{child.name}</div>
                      <div className="text-sm opacity-80">
                        Class {child.class} - {child.section} | Roll {child.rollNumber}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Navigation Menu */}
        <div className="p-6">
          <nav className="space-y-2">
            {[
              { id: 'overview', label: 'Overview', icon: '📊' },
              { id: 'attendance', label: 'Attendance', icon: '📅' },
              { id: 'grades', label: 'Grades', icon: '📈' },
              { id: 'assignments', label: 'Assignments', icon: '📝' },
              { id: 'fees', label: 'Fees', icon: '💰' },
              { id: 'routine', label: 'Routine', icon: '📅' },
              { id: 'messages', label: 'Messages', icon: '💬' },
              { id: 'notifications', label: 'Notifications', icon: '🔔' },
              { id: 'news', label: 'Notices', icon: '📰' },
              { id: 'support', label: 'Support', icon: '🎫' },
              { id: 'settings', label: 'Settings', icon: '⚙️' }
            ].map((item, index) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`menu-item w-full text-left px-5 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] group ${
                  activeTab === item.id
                    ? 'bg-gradient-to-r from-green-500 to-teal-600 text-white shadow-xl shadow-green-500/25'
                    : 'hover:bg-white/80 hover:shadow-lg text-gray-700'
                }`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-center space-x-3">
                  <span className={`text-lg transition-transform duration-300 ${
                    activeTab === item.id ? 'scale-110' : 'group-hover:scale-110'
                  }`}>
                    {item.icon}
                  </span>
                  <span className="font-medium">{item.label}</span>
                </div>
              </button>
            ))}
            <div className="pt-4 border-t border-gray-100/50">
              <button
                onClick={handleLogout}
                className="menu-item w-full text-left px-5 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] hover:bg-red-50 hover:shadow-lg text-red-600 font-medium"
              >
                <div className="flex items-center space-x-3">
                  <span className="text-lg">🚪</span>
                  <span>Logout</span>
                </div>
              </button>
            </div>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative z-10 lg:ml-0">
        {/* Mobile Header */}
        <header className="lg:hidden bg-white/95 backdrop-blur-xl border-b border-white/20 px-6 py-4 shadow-sm">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
                <img
                  src={schoolLogo}
                  alt="School Logo"
                  className="w-6 h-6 object-contain"
                />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-800">Parent Portal</h1>
                <p className="text-xs text-gray-600">Hi, {user.name}!</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-600">Today</p>
              <p className="font-semibold text-gray-800 text-sm">
                {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {selectedChild ? (
              <>
                {/* Child Info Header */}
                <div className="bg-gradient-to-r from-green-600 via-teal-600 to-cyan-700 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden mb-8">
                  <div className="absolute inset-0 bg-black/10"></div>
                  <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                  <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                  <div className="relative z-10">
                    <div className="flex items-center space-x-4 mb-4">
                      <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                        <span className="text-3xl">👨‍👩‍👧‍👦</span>
                      </div>
                      <div>
                        <h2 className="text-4xl font-bold mb-2">Hello, {user.name}!</h2>
                        <p className="text-green-100 text-lg">Welcome to your child's academic dashboard</p>
                      </div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                      <p className="text-white/90 italic text-lg font-medium">
                        "The best inheritance a parent can give to their children is a few minutes of their time each day."
                      </p>
                    </div>
                  </div>
                </div>

                {/* Child Info Card */}
                <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-2xl border border-white/20 mb-8">
                  <div className="flex items-center space-x-6">
                    <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg">
                      <span className="text-3xl text-white">👨‍🎓</span>
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-800 mb-2">{selectedChild.name}</h2>
                      <div className="flex items-center space-x-6 text-sm text-gray-600">
                        <span>Student ID: {selectedChild.studentId}</span>
                        <span>Class: {selectedChild.class} - {selectedChild.section}</span>
                        <span>Roll: {selectedChild.rollNumber}</span>
                      </div>
                    </div>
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
                    <h3 className="text-3xl font-heading font-bold text-green-800">{childData.assignments.filter(a => getSubmissionStatus(a) && getSubmissionStatus(a).status === 'graded').length}</h3>
                    <p className="text-green-600 font-sans text-lg">Graded Assignments</p>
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
                <ParentAttendanceView selectedChild={selectedChild} />
              )}

              {activeTab === 'grades' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-3xl font-heading font-bold text-gray-800">📊 My Grades</h2>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Subject</label>
                      <select
                        value={selectedSubjectFilter?._id || ''}
                        onChange={(e) => {
                          const selectedId = e.target.value;
                          setSelectedSubjectFilter(selectedId ? childData.subjects.find(s => s._id === selectedId) : null);
                        }}
                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">All Subjects</option>
                        {childData.subjects.map(subject => (
                          <option key={subject._id} value={subject._id}>{subject.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Overall Statistics */}
                  <div className="bg-white p-6 my-6 rounded-lg shadow">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">
                      {selectedSubjectFilter ? `${selectedSubjectFilter.name} Performance` : 'Overall Performance'}
                    </h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">
                            {(selectedSubjectFilter ? childData.assignments.filter(a => a.subject._id === selectedSubjectFilter._id) : childData.assignments).filter(a => {
                              const submission = getSubmissionStatus(a);
                              return submission && submission.status === 'graded';
                            }).length + (selectedSubjectFilter ? childData.grades.filter(g => g.subject._id === selectedSubjectFilter._id) : childData.grades).length}
                          </div>
                          <div className="text-sm text-gray-600">Total Grades</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">
                            {(() => {
                              const filteredAssignments = selectedSubjectFilter ? childData.assignments.filter(a => a.subject._id === selectedSubjectFilter._id) : childData.assignments;
                              const filteredGrades = selectedSubjectFilter ? childData.grades.filter(g => g.subject._id === selectedSubjectFilter._id) : childData.grades;
                              const gradedAssignments = filteredAssignments.filter(a => {
                                const submission = getSubmissionStatus(a);
                                return submission && submission.status === 'graded';
                              });
                              const allGrades = [
                                ...gradedAssignments.map(a => parseInt(getSubmissionStatus(a).grade || 0)),
                                ...filteredGrades.map(g => parseInt(g.grade || 0))
                              ];
                              if (allGrades.length === 0) return '0.0';
                              const average = allGrades.reduce((sum, grade) => sum + grade, 0) / allGrades.length;
                              return average.toFixed(1);
                            })()}/100
                          </div>
                          <div className="text-sm text-gray-600">Overall Average</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-600">
                            {(selectedSubjectFilter ? childData.assignments.filter(a => a.subject._id === selectedSubjectFilter._id) : childData.assignments).filter(a => {
                              const submission = getSubmissionStatus(a);
                              return submission && submission.status === 'graded' && parseInt(submission.grade) >= 90;
                            }).length + (selectedSubjectFilter ? childData.grades.filter(g => g.subject._id === selectedSubjectFilter._id && parseInt(g.grade) >= 90) : childData.grades.filter(g => parseInt(g.grade) >= 90)).length}
                          </div>
                          <div className="text-sm text-gray-600">A Grades (90+)</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-orange-600">
                            {(selectedSubjectFilter ? childData.assignments.filter(a => a.subject._id === selectedSubjectFilter._id) : childData.assignments).filter(a => {
                              const submission = getSubmissionStatus(a);
                              return submission && submission.status === 'graded' && parseInt(submission.grade) < 60;
                            }).length + (selectedSubjectFilter ? childData.grades.filter(g => g.subject._id === selectedSubjectFilter._id && parseInt(g.grade) < 60) : childData.grades.filter(g => parseInt(g.grade) < 60)).length}
                          </div>
                          <div className="text-sm text-gray-600">Needs Improvement {'<'}60</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-red-600">
                            {(selectedSubjectFilter ? childData.assignments.filter(a => a.subject._id === selectedSubjectFilter._id) : childData.assignments).filter(a => {
                              const submission = getSubmissionStatus(a);
                              return submission && submission.status === 'graded' && parseInt(submission.grade) < 40;
                            }).length + (selectedSubjectFilter ? childData.grades.filter(g => g.subject._id === selectedSubjectFilter._id && parseInt(g.grade) < 40) : childData.grades.filter(g => parseInt(g.grade) < 40)).length}
                          </div>
                          <div className="text-sm text-gray-600">Failed ({'<'}40)</div>
                        </div>
                      </div>
                    </div>

                  {(() => {
                    const filteredAssignments = selectedSubjectFilter ? childData.assignments.filter(a => a.subject._id === selectedSubjectFilter._id) : childData.assignments;
                    const filteredGrades = selectedSubjectFilter ? childData.grades.filter(g => g.subject._id === selectedSubjectFilter._id) : childData.grades;
                    const gradedAssignments = filteredAssignments.filter(a => {
                      const submission = getSubmissionStatus(a);
                      return submission && submission.status === 'graded';
                    });

                    // Combine assignment grades and exam grades
                    const allGrades = [
                      ...gradedAssignments.map(assignment => ({
                        type: 'assignment',
                        id: assignment._id,
                        title: assignment.title,
                        description: assignment.description,
                        subject: assignment.subject,
                        teacher: assignment.teacher,
                        grade: getSubmissionStatus(assignment).grade,
                        submittedAt: getSubmissionStatus(assignment).submittedAt,
                        gradedAt: getSubmissionStatus(assignment).gradedAt,
                        feedback: getSubmissionStatus(assignment).feedback,
                        examDate: null
                      })),
                      ...filteredGrades.map(grade => ({
                        type: 'exam',
                        id: grade._id,
                        title: grade.examType || 'Exam',
                        description: `Exam Grade - ${grade.examType || 'Exam'}`,
                        subject: grade.subject,
                        teacher: grade.teacher,
                        grade: grade.grade,
                        submittedAt: null,
                        gradedAt: grade.createdAt,
                        feedback: grade.feedback,
                        examDate: grade.examDate
                      }))
                    ].sort((a, b) => new Date(b.gradedAt || b.examDate) - new Date(a.gradedAt || a.examDate));

                    if (allGrades.length === 0) {
                      return (
                        <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                          <div className="text-5xl mb-4">📊</div>
                          <h3 className="text-xl font-bold text-gray-600 mb-2">
                            {selectedSubjectFilter ? `No Grades for ${selectedSubjectFilter.name}` : 'No Grades Yet'}
                          </h3>
                          <p className="text-gray-500 text-sm max-w-xs mx-auto">
                            {selectedSubjectFilter
                              ? `Your child hasn't been graded for any assignments or exams in ${selectedSubjectFilter.name} yet.`
                              : 'Your child\'s assignments and exams haven\'t been graded yet.'
                            }
                          </p>
                        </div>
                      );
                    }

                    if (selectedSubjectFilter) {
                      // Show grades for selected subject without grouping
                      return (
                        <div className="bg-white p-6 rounded-lg shadow">
                          <h3 className="text-xl font-bold text-gray-800 mb-4">{selectedSubjectFilter.name}</h3>
                          <div className="space-y-3">
                            {allGrades.map(grade => (
                              <div key={`${grade.type}-${grade.id}`} className="border rounded-lg p-4 bg-gray-50">
                                <div className="flex justify-between items-start mb-3">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                      <h4 className="font-semibold text-lg">{grade.title}</h4>
                                      <span className={`px-2 py-1 text-xs rounded-full ${
                                        grade.type === 'assignment' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                                      }`}>
                                        {grade.type === 'assignment' ? 'Assignment' : 'Exam'}
                                      </span>
                                    </div>
                                    <p className="text-gray-600 text-sm mb-2">{grade.description}</p>
                                    <div className="text-sm text-gray-500 space-y-1">
                                      <p><strong>Teacher:</strong> {grade.teacher?.name || 'N/A'}</p>
                                      {grade.type === 'assignment' ? (
                                        <>
                                          <p><strong>Submitted:</strong> {new Date(grade.submittedAt).toLocaleDateString()}</p>
                                          <p><strong>Graded:</strong> {new Date(grade.gradedAt).toLocaleDateString()}</p>
                                        </>
                                      ) : (
                                        <p><strong>Exam Date:</strong> {new Date(grade.examDate).toLocaleDateString()}</p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-3xl font-bold text-green-600">{grade.grade}/100</div>
                                    <div className="text-sm text-gray-500">Grade</div>
                                  </div>
                                </div>

                                {grade.feedback && (
                                  <div className="bg-blue-50 p-3 rounded-lg border-l-4 border-blue-400">
                                    <h5 className="font-semibold text-blue-800 mb-1">Teacher's Feedback:</h5>
                                    <p className="text-blue-700">{grade.feedback}</p>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>

                          {/* Subject Average */}
                          <div className="mt-4 pt-4 border-t border-gray-200">
                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-gray-700">Subject Average:</span>
                              <span className="text-xl font-bold text-blue-600">
                                {(allGrades.reduce((sum, grade) => sum + parseInt(grade.grade || 0), 0) / allGrades.length).toFixed(1)}/100
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    } else {
                      // Group grades by subject when no filter
                      return (
                        <div className="space-y-6">
                          {Object.entries(
                            allGrades.reduce((acc, grade) => {
                              const subjectName = grade.subject?.name || 'Unknown Subject';
                              if (!acc[subjectName]) {
                                acc[subjectName] = [];
                              }
                              acc[subjectName].push(grade);
                              return acc;
                            }, {})
                          ).map(([subjectName, subjectGrades]) => (
                            <div key={subjectName} className="bg-white p-6 rounded-lg shadow">
                              <h3 className="text-xl font-bold text-gray-800 mb-4">{subjectName}</h3>
                              <div className="space-y-3">
                                {subjectGrades.map(grade => (
                                  <div key={`${grade.type}-${grade.id}`} className="border rounded-lg p-4 bg-gray-50">
                                    <div className="flex justify-between items-start mb-3">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                          <h4 className="font-semibold text-lg">{grade.title}</h4>
                                          <span className={`px-2 py-1 text-xs rounded-full ${
                                            grade.type === 'assignment' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                                          }`}>
                                            {grade.type === 'assignment' ? 'Assignment' : 'Exam'}
                                          </span>
                                        </div>
                                        <p className="text-gray-600 text-sm mb-2">{grade.description}</p>
                                        <div className="text-sm text-gray-500 space-y-1">
                                          <p><strong>Teacher:</strong> {grade.teacher?.name || 'N/A'}</p>
                                          {grade.type === 'assignment' ? (
                                            <>
                                              <p><strong>Submitted:</strong> {new Date(grade.submittedAt).toLocaleDateString()}</p>
                                              <p><strong>Graded:</strong> {new Date(grade.gradedAt).toLocaleDateString()}</p>
                                            </>
                                          ) : (
                                            <p><strong>Exam Date:</strong> {new Date(grade.examDate).toLocaleDateString()}</p>
                                          )}
                                        </div>
                                      </div>
                                      <div className="text-right">
                                        <div className="text-3xl font-bold text-green-600">{grade.grade}/100</div>
                                        <div className="text-sm text-gray-500">Grade</div>
                                      </div>
                                    </div>

                                    {grade.feedback && (
                                      <div className="bg-blue-50 p-3 rounded-lg border-l-4 border-blue-400">
                                        <h5 className="font-semibold text-blue-800 mb-1">Teacher's Feedback:</h5>
                                        <p className="text-blue-700">{grade.feedback}</p>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>

                              {/* Subject Average */}
                              <div className="mt-4 pt-4 border-t border-gray-200">
                                <div className="flex justify-between items-center">
                                  <span className="font-semibold text-gray-700">Subject Average:</span>
                                  <span className="text-xl font-bold text-blue-600">
                                    {(subjectGrades.reduce((sum, grade) => sum + parseInt(grade.grade || 0), 0) / subjectGrades.length).toFixed(1)}/100
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    }
                  })()}
                </div>
              )}

              {activeTab === 'assignments' && (
                <div className="space-y-8">
                  <div className="flex justify-between items-center">
                    <h2 className="text-3xl font-heading font-bold text-gray-800">📝 Assignments</h2>
                    <button
                      onClick={() => fetchChildData(selectedChild.user._id)}
                      className="bg-gray-600 text-white px-6 py-3 rounded-2xl hover:bg-gray-700 transition-colors font-sans"
                    >
                      🔄 Refresh
                    </button>
                  </div>

                  {childData.assignments.length === 0 ? (
                    <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-3xl border border-white/20 shadow-2xl">
                      <div className="text-5xl mb-4">📝</div>
                      <h3 className="text-xl font-heading font-bold text-gray-600 mb-2">No Assignments Yet</h3>
                      <p className="text-gray-500 font-sans text-sm max-w-xs mx-auto">
                        Your child hasn't been assigned any assignments yet.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {/* Due Soon */}
                      <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/20">
                        <h3 className="text-xl font-heading font-bold text-red-600 mb-6">📅 Due Soon</h3>
                        {childData.assignments.filter(a => {
                          const submission = getSubmissionStatus(a);
                          return new Date(a.dueDate) > new Date() && !submission;
                        }).length === 0 ? (
                          <p className="text-gray-500 font-sans">No assignments due soon</p>
                        ) : (
                          <div className="space-y-4">
                            {childData.assignments.filter(a => {
                              const submission = getSubmissionStatus(a);
                              return new Date(a.dueDate) > new Date() && !submission;
                            }).map(assignment => (
                              <div key={assignment._id} className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-white/40 shadow-lg">
                                <div className="flex justify-between items-start mb-4">
                                  <div className="flex-1">
                                    <h4 className="font-heading font-semibold text-lg text-gray-800">{assignment.title}</h4>
                                    <p className="text-gray-600 font-sans text-sm mb-3">{assignment.description}</p>
                                    <div className="text-sm text-gray-500 font-sans space-y-1">
                                      <p><strong>Subject:</strong> {assignment.subject?.name || 'N/A'}</p>
                                      <p><strong>Due:</strong> {new Date(assignment.dueDate).toLocaleDateString()}</p>
                                      <p><strong>Teacher:</strong> <span className="text-blue-600 font-semibold">{assignment.teacher?.name || 'N/A'}</span></p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <span className="bg-red-100 text-red-800 px-4 py-2 rounded-full text-sm font-sans shadow-md">
                                      Due Soon
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Submitted */}
                      <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/20">
                        <h3 className="text-xl font-heading font-bold text-yellow-600 mb-6">📤 Submitted</h3>
                        {childData.assignments.filter(a => {
                          const submission = getSubmissionStatus(a);
                          return submission && submission.status === 'submitted';
                        }).length === 0 ? (
                          <p className="text-gray-500 font-sans">No submitted assignments</p>
                        ) : (
                          <div className="space-y-4">
                            {childData.assignments.filter(a => {
                              const submission = getSubmissionStatus(a);
                              return submission && submission.status === 'submitted';
                            }).map(assignment => {
                              const submission = getSubmissionStatus(assignment);
                              return (
                                <div key={assignment._id} className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-white/40 shadow-lg">
                                  <div className="flex justify-between items-start mb-4">
                                    <div className="flex-1">
                                      <h4 className="font-heading font-semibold text-lg text-gray-800">{assignment.title}</h4>
                                      <p className="text-gray-600 font-sans text-sm mb-3">{assignment.description}</p>
                                      <div className="text-sm text-gray-500 font-sans space-y-1">
                                        <p><strong>Subject:</strong> {assignment.subject?.name || 'N/A'}</p>
                                        <p><strong>Submitted:</strong> {new Date(submission.submittedAt).toLocaleDateString()}</p>
                                        <p><strong>Teacher:</strong> <span className="text-blue-600 font-semibold">{assignment.teacher?.name || 'N/A'}</span></p>
                                      </div>
                                    </div>
                                    <span className="bg-yellow-100 text-yellow-800 px-4 py-2 rounded-full text-sm font-sans shadow-md">
                                      Pending Review
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Graded */}
                      <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/20">
                        <h3 className="text-xl font-heading font-bold text-green-600 mb-6">✅ Graded</h3>
                        {(() => {
                          // Group assignments by subject
                          const subjectStats = childData.subjects.reduce((acc, subject) => {
                            const subjectAssignments = childData.assignments.filter(a => a.subject._id === subject._id);
                            const gradedAssignments = subjectAssignments.filter(a => {
                              const submission = getSubmissionStatus(a);
                              return submission && submission.status === 'graded';
                            });

                            if (subjectAssignments.length > 0) {
                              acc.push({
                                subject: subject,
                                totalAssignments: subjectAssignments.length,
                                gradedCount: gradedAssignments.length
                              });
                            }

                            return acc;
                          }, []);

                          return subjectStats.length === 0 ? (
                            <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-3xl border border-white/20 shadow-2xl">
                              <div className="text-5xl mb-4">📊</div>
                              <h3 className="text-xl font-heading font-bold text-gray-600 mb-2">No Graded Assignments</h3>
                              <p className="text-gray-500 font-sans text-sm max-w-xs mx-auto">
                                Your child's assignments haven't been graded yet.
                              </p>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                              {subjectStats.map(({ subject, totalAssignments, gradedCount }) => (
                                <div key={subject._id} className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-white/40 shadow-lg card text-center">
                                  <h4 className="font-heading font-bold text-lg text-gray-800 mb-4">{subject.name}</h4>
                                  <div className="space-y-3">
                                    <div>
                                      <div className="text-3xl font-heading font-bold text-green-600">{gradedCount}</div>
                                      <div className="text-sm text-gray-600 font-sans">Grades Obtained</div>
                                    </div>
                                    <div>
                                      <div className="text-2xl font-heading font-bold text-blue-600">{totalAssignments}</div>
                                      <div className="text-sm text-gray-600 font-sans">Total Assignments</div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'fees' && (
                <div className="space-y-6">
                  {childData.fees.map((fee) => {
                    // Handle both old and new fee structures
                    const feeType = fee.feeItems && fee.feeItems.length > 0 ? fee.feeItems[0].feeType : fee.feeType;
                    const amount = fee.totalAmount || fee.amount;
                    const description = fee.feeItems && fee.feeItems.length > 0 ? fee.feeItems[0].description : fee.description;

                    return (
                      <div key={fee._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 parent-card">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-heading font-bold text-xl">{feeType || 'Fee'} - {fee.invoiceNumber || fee._id.slice(-8)}</h4>
                            <p className="text-gray-600 font-sans">{description || fee.description}</p>
                            <p className="text-sm text-gray-500 font-sans">
                              Due: {new Date(fee.dueDate).toLocaleDateString()}
                            </p>
                            {fee.memoNumber && (
                              <p className="text-sm text-gray-500 font-sans">
                                Memo: {fee.memoNumber}
                              </p>
                            )}
                          </div>
                          <div className="text-right ml-4">
                            <div className="text-2xl font-heading font-bold text-green-600">${amount}</div>
                            <div className="mt-2">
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
                            {fee.status === 'pending' && (
                              <button
                                onClick={() => handlePayFee(fee._id)}
                                className="mt-3 px-6 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-sans text-sm"
                              >
                                Pay Online
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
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
                  <h2 className="text-3xl font-heading font-bold text-gray-800">📅 Class Routine</h2>
                  <div className="mb-8">
                    <div className="flex space-x-3 overflow-x-auto pb-2">
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                        <button
                          key={day}
                          onClick={() => setSelectedDay(day)}
                          className={`px-6 py-3 rounded-xl whitespace-nowrap transition-all duration-300 transform hover:scale-105 font-sans ${
                            selectedDay === day ? 'bg-blue-500 text-white shadow-lg' : 'bg-white/80 backdrop-blur-sm border border-white/30 hover:bg-white/90 shadow-md'
                          }`}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                  </div>
                  {routines.filter(r => r.dayOfWeek === selectedDay).length === 0 ? (
                    <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-3xl border border-white/20 shadow-2xl">
                      <div className="text-4xl mb-4">📅</div>
                      <p className="text-gray-500 font-sans text-lg">No classes scheduled for {selectedDay}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      {routines
                        .filter(r => r.dayOfWeek === selectedDay)
                        .sort((a, b) => a.startTime.localeCompare(b.startTime))
                        .map(routine => (
                          <div key={routine._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-xl border border-white/30 card">
                            <div className="text-center">
                              <h3 className="font-heading font-bold text-lg text-gray-800 mb-3">{routine.subject?.name || 'Unknown Subject'}</h3>
                              <p className="text-gray-600 font-sans mb-2">Teacher: <span className="text-blue-600 font-semibold">{routine.teacher?.name || 'Unknown Teacher'}</span></p>
                              <p className="text-gray-600 font-sans mb-4">Room: {routine.room}</p>
                              <div className="bg-gradient-to-r from-green-100 to-blue-100 p-3 rounded-xl">
                                <p className="font-heading font-bold text-lg text-green-700">{routine.startTime} - {routine.endTime}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <Settings />
              )}

              {activeTab === 'news' && (
                <div className="space-y-8">
                  <h2 className="text-3xl font-heading font-bold text-gray-800">📰 School Notices</h2>
                  {newsNotices.notices.length === 0 ? (
                    <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-3xl border border-white/20 shadow-2xl">
                      <div className="text-5xl mb-4">📰</div>
                      <h3 className="text-xl font-heading font-bold text-gray-600 mb-2">No Notices Yet</h3>
                      <p className="text-gray-500 font-sans text-sm max-w-xs mx-auto">
                        There are no school notices at the moment.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {newsNotices.notices.map((notice) => (
                        <div key={notice._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/20 card">
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex-1">
                              <h4 className="font-heading font-semibold text-gray-800 mb-1">{notice.title}</h4>
                              <p className="text-gray-600 font-sans text-sm">{notice.content}</p>
                              <div className="flex gap-2 mt-3">
                                <span className={`inline-block px-3 py-1 text-xs rounded-full font-sans ${
                                  notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                                  notice.type === 'general' ? 'bg-green-100 text-green-800' :
                                  'bg-purple-100 text-purple-800'
                                }`}>
                                  {notice.type || 'general'}
                                </span>
                                {notice.pinned && (
                                  <span className="inline-block px-3 py-1 text-xs rounded-full bg-red-100 text-red-800 font-sans">
                                    📌 Pinned
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="text-xs text-gray-500 font-sans ml-4">
                              {new Date(notice.createdAt || Date.now()).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'support' && (
                <SupportTickets />
              )}
            </>
          ) : (
            <div className="text-center py-12 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300 shadow-2xl">
              <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                <span className="text-4xl">👨‍👩‍👧‍👦</span>
              </div>
              <h3 className="text-xl font-bold text-gray-600 mb-2">No Children Found</h3>
              <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                Your children haven't been registered yet. Please contact school administration.
              </p>
            </div>
          )}
          </div>
        </main>
      </div>
    </motion.div>
  );
};

export default ParentPortal;
