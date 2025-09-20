import { useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import Settings from './Settings';

const StudentPortal = () => {
  const { user, logout, profileImage } = useContext(AuthContext);
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [notices, setNotices] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [routines, setRoutines] = useState([]);
  const [selectedDay, setSelectedDay] = useState(new Date().toLocaleDateString('en-US', { weekday: 'long' }));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [notificationModal, setNotificationModal] = useState({ isOpen: false, subject: null, teacher: null });
  const [notificationMessage, setNotificationMessage] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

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

  // Fetch student data
  const fetchStudentData = useCallback(async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/students/student/${user.studentId}`);
      return response.data;
    } catch (err) {
      console.error('Failed to fetch student data:', err);
      return null;
    }
  }, [user]);

  // Fetch subjects for student's class
  const fetchSubjects = useCallback(async (classLevel) => {
    try {
      const mappedLevel = mapClassLevel(classLevel);
      const response = await axios.get(`http://localhost:5000/api/subjects/class/${mappedLevel}`);
      setSubjects(response.data);
    } catch (err) {
      console.error('Failed to fetch subjects:', err);
    }
  }, [mapClassLevel]);

  // Fetch routines for student's class
  const fetchRoutines = useCallback(async (classId) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/routines/by-class/${classId}`);
      setRoutines(response.data);
    } catch (err) {
      console.error('Failed to fetch routines:', err);
    }
  }, []);

  // Send notification to teacher
  const sendNotificationToTeacher = async (subject, teacherId) => {
    try {
      await axios.post('http://localhost:5000/api/notices', {
        title: `Question about ${subject.name}`,
        content: notificationMessage,
        type: 'student_query',
        targetTeacher: teacherId
      }, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      alert('Notification sent to teacher successfully!');
      setNotificationModal({ isOpen: false, subject: null, teacher: null });
      setNotificationMessage('');
    } catch (error) {
      console.error('Failed to send notification:', error);
      alert('Failed to send notification. Please try again.');
    }
  };

  // Filter assignments for current student (simplified - in real app, would check student's enrolled classes)
  const myAssignments = assignments.filter(assignment =>
    classes.some(cls => cls._id === assignment.class)
  );

  // Get today's classes (placeholder logic)
  // const todaysClasses = classes.slice(0, 3); // In real app, would filter by actual schedule

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesRes, assignmentsRes, noticesRes] = await Promise.all([
          axios.get('http://localhost:5000/api/classes'),
          axios.get('http://localhost:5000/api/assignments'),
          axios.get('http://localhost:5000/api/notices')
        ]);
        const classesData = classesRes.data;
        setClasses(classesData);
        setAssignments(assignmentsRes.data);
        setNotices(noticesRes.data);

        // Fetch student data and subjects
        if (user && user.studentId) {
          const student = await fetchStudentData();
          if (student) {
            await fetchSubjects(student.class);
            // Fetch routines for student's class
            const studentClass = classesData.find(cls => cls.level === mapClassLevel(student.class));
            if (studentClass) {
              await fetchRoutines(studentClass._id);
            }
          }
        }
      } catch (err) {
        console.error(err);
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, fetchRoutines, fetchStudentData, fetchSubjects, mapClassLevel]);

  // Motivational quotes
  const motivationalQuotes = [
    "Success is not final, failure is not fatal: It is the courage to continue that counts.",
    "The only way to do great work is to love what you do.",
    "Believe you can and you're halfway there.",
    "The future belongs to those who believe in the beauty of their dreams.",
    "Education is the most powerful weapon which you can use to change the world."
  ];

  const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];

  if (!user || user.role !== 'student') return <div className="text-center mt-10">Access denied</div>;

  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div>
            <div className="bg-gradient-to-r from-blue-100 to-purple-100 p-6 mb-6 rounded-lg shadow">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Hello, {user.name}! 👋</h2>
              <p className="text-gray-600 italic">"{randomQuote}"</p>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-green-100 p-4 rounded-lg shadow text-center">
                <h3 className="font-bold text-gray-800">Assignments Due</h3>
                <p className="text-2xl font-bold text-green-600">
                  {myAssignments.filter(a => new Date(a.dueDate) > new Date() && !a.submitted).length}
                </p>
              </div>
              <div className="bg-blue-100 p-4 rounded-lg shadow text-center">
                <h3 className="font-bold text-gray-800">Grades Released</h3>
                <p className="text-2xl font-bold text-blue-600">
                  {myAssignments.filter(a => a.graded).length}
                </p>
              </div>
              <div className="bg-purple-100 p-4 rounded-lg shadow text-center">
                <h3 className="font-bold text-gray-800">Attendance %</h3>
                <p className="text-2xl font-bold text-purple-600">95%</p>
              </div>
            </div>

            <div className="bg-yellow-100 p-6 mb-6 rounded-lg shadow">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Recent Notices</h2>
              <div className="space-y-3">
                {notices
                  .filter(notice => notice.type === 'academic' || notice.type === 'student')
                  .slice(0, 3)
                  .map(notice => (
                    <div key={notice._id} className="bg-white p-3 rounded border-l-4 border-yellow-400">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-800">{notice.title}</h4>
                          <p className="text-gray-600 text-sm mt-1">{notice.content}</p>
                          <span className={`inline-block px-2 py-1 text-xs rounded mt-2 ${
                            notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {notice.type}
                          </span>
                          {notice.pinned && (
                            <span className="inline-block px-2 py-1 text-xs rounded mt-2 ml-2 bg-red-100 text-red-800">
                              📌 Pinned
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 ml-4">
                          {new Date(notice.createdAt || Date.now()).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="bg-purple-100 p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Learning Resources</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-lg text-center hover:shadow-md transition duration-200">
                  <div className="text-3xl mb-2">📚</div>
                  <h4 className="font-semibold">Study Notes</h4>
                  <p className="text-sm text-gray-600">Download class notes</p>
                </div>
                <div className="bg-white p-4 rounded-lg text-center hover:shadow-md transition duration-200">
                  <div className="text-3xl mb-2">🎥</div>
                  <h4 className="font-semibold">Video Lectures</h4>
                  <p className="text-sm text-gray-600">Watch recorded classes</p>
                </div>
                <div className="bg-white p-4 rounded-lg text-center hover:shadow-md transition duration-200">
                  <div className="text-3xl mb-2">📄</div>
                  <h4 className="font-semibold">Past Papers</h4>
                  <p className="text-sm text-gray-600">Practice exams</p>
                </div>
              </div>
            </div>
          </div>
        );
      case 'assignments':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6">My Assignments</h2>

            <div className="space-y-4">
              <div className="bg-red-50 border-l-4 border-red-400 p-4">
                <h3 className="font-bold text-red-800 mb-2">Due Soon</h3>
                {myAssignments.filter(a => new Date(a.dueDate) > new Date() && !a.submitted).slice(0, 2).map(assignment => (
                  <div key={assignment._id} className="bg-white p-3 rounded mb-2">
                    <h4 className="font-semibold">{assignment.title}</h4>
                    <p className="text-sm text-gray-600">Due: {new Date(assignment.dueDate).toLocaleDateString()}</p>
                    <button className="mt-2 bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600">
                      Submit Assignment
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                <h3 className="font-bold text-yellow-800 mb-2">Submitted</h3>
                {myAssignments.filter(a => a.submitted && !a.graded).slice(0, 2).map(assignment => (
                  <div key={assignment._id} className="bg-white p-3 rounded mb-2">
                    <h4 className="font-semibold">{assignment.title}</h4>
                    <p className="text-sm text-gray-600">Submitted on: {new Date().toLocaleDateString()}</p>
                    <span className="text-sm bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Pending Review</span>
                  </div>
                ))}
              </div>

              <div className="bg-green-50 border-l-4 border-green-400 p-4">
                <h3 className="font-bold text-green-800 mb-2">Graded</h3>
                {myAssignments.filter(a => a.graded).slice(0, 2).map(assignment => (
                  <div key={assignment._id} className="bg-white p-3 rounded mb-2">
                    <h4 className="font-semibold">{assignment.title}</h4>
                    <p className="text-sm text-gray-600">Grade: A+ (95%)</p>
                    <span className="text-sm bg-green-100 text-green-800 px-2 py-1 rounded">Completed</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      case 'exams':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6">Exam Schedule</h2>
            <div className="space-y-4">
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="font-bold text-lg mb-2">Mathematics Final Exam</h3>
                <p className="text-gray-600 mb-2">Date: December 15, 2024</p>
                <div className="bg-red-100 p-3 rounded">
                  <p className="text-red-800 font-semibold">⏰ 5 days remaining</p>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="font-bold text-lg mb-2">Science Mid-term</h3>
                <p className="text-gray-600 mb-2">Date: December 20, 2024</p>
                <div className="bg-yellow-100 p-3 rounded">
                  <p className="text-yellow-800 font-semibold">⏰ 10 days remaining</p>
                </div>
              </div>
            </div>
          </div>
        );
      case 'resources':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6">Learning Resources</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="font-bold text-lg mb-4">📚 Study Materials</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>Mathematics Notes - Chapter 5</span>
                    <button className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600">
                      Download
                    </button>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>Science Lab Report Template</span>
                    <button className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600">
                      Download
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="font-bold text-lg mb-4">🎥 Video Lectures</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>Algebra Fundamentals</span>
                    <button className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600">
                      Watch
                    </button>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>Chemistry Reactions</span>
                    <button className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600">
                      Watch
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'subjects':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6">My Subjects</h2>
            <div className="flex h-full">
              {/* Left Sidebar - Subject List */}
              <div className="w-1/3 bg-white p-4 rounded-lg shadow mr-4">
                <h3 className="font-bold text-lg mb-4">Subjects</h3>
                <div className="space-y-2">
                  {subjects.map(subject => (
                    <button
                      key={subject._id}
                      onClick={() => setSelectedSubject(subject)}
                      className={`w-full text-left p-3 rounded-lg transition duration-200 ${
                        selectedSubject && selectedSubject._id === subject._id
                          ? 'bg-blue-100 text-blue-700'
                          : 'hover:bg-gray-100'
                      }`}
                    >
                      <div className="font-semibold">{subject.name}</div>
                      <div className="text-sm text-gray-600">{subject.type}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Panel - Subject Details */}
              <div className="w-2/3 bg-white p-6 rounded-lg shadow">
                {selectedSubject ? (
                  <div>
                    <h3 className="text-xl font-bold mb-4">{selectedSubject.name}</h3>
                    <div className="space-y-4">
                      <div>
                        <span className="font-semibold">Type:</span> {selectedSubject.type}
                      </div>
                      <div>
                        <span className="font-semibold">Papers:</span> {selectedSubject.papers || 'N/A'}
                      </div>
                      <div>
                        <span className="font-semibold">Applicable Classes:</span>{' '}
                        {selectedSubject.applicableClassLevels.join(', ')}
                      </div>
                      <div className="mt-6">
                        <h4 className="font-semibold mb-2">Subject Content</h4>
                        <p className="text-gray-600 mb-4">
                          Content and materials for {selectedSubject.name} will be displayed here.
                          This includes notes, assignments, and other learning resources.
                        </p>
                        <button
                          onClick={() => setNotificationModal({ isOpen: true, subject: selectedSubject, teacher: null })}
                          className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition duration-200"
                        >
                          📢 Ask Teacher a Question
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-500">
                    <p>Select a subject from the sidebar to view details</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      case 'routine':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6">📅 Class Routine</h2>
            <div className="mb-6">
              <div className="flex space-x-2 overflow-x-auto pb-2">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`px-4 py-2 rounded-lg whitespace-nowrap ${
                      selectedDay === day ? 'bg-blue-500 text-white' : 'bg-gray-200 hover:bg-gray-300'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              {routines
                .filter(r => r.dayOfWeek === selectedDay)
                .sort((a, b) => a.timeSlots[0].startTime.localeCompare(b.timeSlots[0].startTime))
                .map(routine => (
                  <div key={routine._id} className="bg-white p-4 rounded-lg shadow">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-bold text-lg">{routine.subject.name}</h3>
                        <p className="text-gray-600">Teacher: {routine.teacher.name}</p>
                        <p className="text-gray-600">Room: {routine.room}</p>
                      </div>
                      <div className="text-right">
                        {routine.timeSlots.map((slot, idx) => (
                          <p key={idx} className="font-semibold text-lg">{slot.startTime} - {slot.endTime}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              {routines.filter(r => r.dayOfWeek === selectedDay).length === 0 && (
                <p className="text-center text-gray-500 py-8">No classes scheduled for {selectedDay}</p>
              )}
            </div>
          </div>
        );
      case 'messages':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6">Messages</h2>
            <div className="bg-white p-6 rounded-lg shadow">
              <p className="text-gray-600">Messages functionality will be implemented here.</p>
              <div className="mt-4 space-y-2">
                <div className="p-3 bg-gray-50 rounded">
                  <p className="font-semibold">Teacher: Assignment deadline extended</p>
                  <p className="text-sm text-gray-600">2 hours ago</p>
                </div>
                <div className="p-3 bg-gray-50 rounded">
                  <p className="font-semibold">Admin: School holiday notice</p>
                  <p className="text-sm text-gray-600">1 day ago</p>
                </div>
              </div>
            </div>
          </div>
        );
      case 'settings':
        return <Settings />;
      default:
        return <div>Section not found</div>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Left Column - 25% */}
      <div className="w-1/4 bg-white shadow-lg min-h-screen">
        {/* Profile Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="text-center">
            <div className="w-20 h-20 rounded-full bg-green-500 flex items-center justify-center mx-auto mb-4 overflow-hidden">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl text-white">👨‍🎓</span>
              )}
            </div>
            <h3 className="font-bold text-lg">{user.name}</h3>
            <p className="text-gray-600">Student</p>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-4">
          <nav className="space-y-2">
            <button
              onClick={() => setActiveSection('dashboard')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'dashboard' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📊 Dashboard
            </button>
            <button
              onClick={() => setActiveSection('assignments')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'assignments' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📝 Assignments
            </button>
            <button
              onClick={() => setActiveSection('exams')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'exams' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📋 Exams
            </button>
            <button
              onClick={() => setActiveSection('resources')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'resources' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📚 Resources
            </button>
            <button
              onClick={() => setActiveSection('subjects')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'subjects' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📚 Subjects
            </button>
            <button
              onClick={() => setActiveSection('routine')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'routine' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              📅 Routine
            </button>
            <button
              onClick={() => setActiveSection('messages')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'messages' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              💬 Messages
            </button>
            <button
              onClick={() => setActiveSection('settings')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'settings' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
              }`}
            >
              ⚙️ Settings
            </button>
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-3 rounded-lg transition duration-200 hover:bg-red-100 text-red-600"
            >
              🚪 Logout
            </button>
          </nav>
        </div>
      </div>

      {/* Right Column - 75% */}
      <div className="w-3/4">
        {/* Top Section */}
        <div className="bg-white shadow-sm p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-800">Welcome, {user.name}!</h1>
            <div className="text-right">
              <p className="text-sm text-gray-600">Today's Date</p>
              <p className="font-semibold">{new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}</p>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-6">
          {renderContent()}
        </div>
      </div>

      {/* Notification Modal */}
      {notificationModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">
                  Ask Teacher about {notificationModal.subject?.name}
                </h3>
                <button
                  onClick={() => setNotificationModal({ isOpen: false, subject: null, teacher: null })}
                  className="text-gray-500 hover:text-gray-700 text-xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Question/Message
                  </label>
                  <textarea
                    value={notificationMessage}
                    onChange={(e) => setNotificationMessage(e.target.value)}
                    placeholder="Type your question or message to the teacher..."
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setNotificationModal({ isOpen: false, subject: null, teacher: null })}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => sendNotificationToTeacher(notificationModal.subject, notificationModal.teacher)}
                    disabled={!notificationMessage.trim()}
                    className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send Notification
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentPortal;