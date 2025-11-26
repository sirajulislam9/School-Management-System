import { useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import Settings from './Settings';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import { ResponsiveBar } from '@nivo/bar';
import { ResponsiveLine } from '@nivo/line';
import { ResponsivePie } from '@nivo/pie';
import { motion } from 'framer-motion';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend);

gsap.registerPlugin(ScrollTrigger);

import StudentAttendanceView from './StudentAttendanceView';
const StudentPortal = () => {
  const { user, logout, profileImage, authChecked } = useContext(AuthContext);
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
  const [resources, setResources] = useState([]);
  const [submissionModal, setSubmissionModal] = useState({ isOpen: false, assignment: null });
  const [submissionForm, setSubmissionForm] = useState({
    content: '',
    file: null
  });
  const [isDragOver, setIsDragOver] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [questionModal, setQuestionModal] = useState({ isOpen: false, subject: null });
  const [questionForm, setQuestionForm] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState(null);
  const [examSchedules, setExamSchedules] = useState([]);
  const [examSubjectFilter, setExamSubjectFilter] = useState(null);
  const [examTypeFilter, setExamTypeFilter] = useState(null);
  const [examStatusFilter, setExamStatusFilter] = useState(null);

  // Course management state
  const [courses, setCourses] = useState([]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);

  // Library state
  const [borrowings, setBorrowings] = useState([]);


  const handleLogout = () => {
    logout();
    navigate('/student-login', { replace: true });
  };

  // Map class levels from student format to subject format (consistent with AddClassModal)
  const mapClassLevel = useCallback((classLevel) => {
    // Use the same class levels as defined in AddClassModal.jsx
    const classLevels = [
      'Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6',
      'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'
    ];

    // If the classLevel is already in the correct format, return it
    if (classLevels.includes(classLevel)) {
      return classLevel;
    }

    // Handle numeric class levels (convert to Year format)
    const numericLevel = parseInt(classLevel);
    if (!isNaN(numericLevel) && numericLevel >= 1 && numericLevel <= 13) {
      return `Year ${numericLevel}`;
    }

    // Return as-is if no mapping found
    return classLevel;
  }, []);


  // Get student data from user object (now available from token)
  const getStudentData = useCallback(() => {
    if (user && user.role.toLowerCase() === 'student') {
      return {
        studentId: user.studentId,
        class: user.class,
        rollNumber: user.rollNumber,
        name: user.name
      };
    }
    return null;
  }, [user]);

  // Fetch student data from database if needed
  const fetchStudentData = useCallback(async () => {
    if (user && user.role.toLowerCase() === 'student' && user.studentId) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(`http://localhost:5000/api/students/student/${user.studentId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        return response.data;
      } catch (err) {
        console.error('Failed to fetch student data:', err);
        return null;
      }
    }
    return null;
  }, [user]);

  // Fetch subjects for student's class
  const fetchSubjects = useCallback(async (classLevel) => {
    try {
      const token = localStorage.getItem('token');
      const mappedLevel = mapClassLevel(classLevel);
      const response = await axios.get(`http://localhost:5000/api/subjects/class/${mappedLevel}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubjects(response.data);
    } catch (err) {
      console.error('Failed to fetch subjects:', err);
    }
  }, [mapClassLevel]);

  // Fetch routines for student's class
  const fetchRoutines = useCallback(async (classLevel) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/routines/by-class/${classLevel}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRoutines(response.data);
    } catch (err) {
      console.error('Failed to fetch routines:', err);
    }
  }, []);

  // Fetch resources for student's class and subject
  const fetchResources = useCallback(async (classLevel, subjectId) => {
    if (!classLevel || !subjectId) return;

    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/resources/student/${encodeURIComponent(classLevel)}/${subjectId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setResources(response.data);
    } catch (err) {
      console.error('Failed to fetch resources:', err);
      setResources([]);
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

  // Ask question to teacher
  const askQuestion = async (subject) => {
    try {
      await axios.post('http://localhost:5000/api/questions', {
        subject: subject._id,
        question: questionForm
      }, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      alert('Question sent to teacher successfully!');
      setQuestionModal({ isOpen: false, subject: null });
      setQuestionForm('');

      // Refresh questions
      fetchQuestions();
    } catch (error) {
      console.error('Failed to send question:', error);
      alert('Failed to send question. Please try again.');
    }
  };

  // Fetch questions
  const fetchQuestions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/questions', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setQuestions(response.data);
    } catch (error) {
      console.error('Failed to fetch questions:', error);
    }
  };

  // Mark question as read
  const markQuestionAsRead = async (questionId) => {
    try {
      await axios.put(`http://localhost:5000/api/questions/${questionId}/read`, {}, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      // Update local state
      setQuestions(questions.map(q =>
        q._id === questionId ? { ...q, isReadByStudent: true } : q
      ));
    } catch (error) {
      console.error('Failed to mark question as read:', error);
    }
  };

  // Filter assignments for current student (assignments for their class level)
  const myAssignments = assignments.filter(assignment =>
    classes.some(cls => cls._id === (assignment.class?._id || assignment.class))
  );

  // Handle assignment submission
  const handleSubmitAssignment = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();
      formData.append('content', submissionForm.content);

      if (submissionForm.file) {
        formData.append('file', submissionForm.file);
      }

      await axios.post(
        `http://localhost:5000/api/assignments/${submissionModal.assignment._id}/submit`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      alert('Assignment submitted successfully!');
      setSubmissionModal({ isOpen: false, assignment: null });
      setSubmissionForm({ content: '', file: null });

      // Refresh assignments
      const response = await axios.get('http://localhost:5000/api/assignments', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setAssignments(response.data);
    } catch (error) {
      console.error('Error submitting assignment:', error);
      alert('Failed to submit assignment: ' + (error.response?.data?.error || error.message));
    }
  };

  // Handle file selection
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg',
                           'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

      if (!allowedTypes.includes(file.type)) {
        alert('Invalid file type. Only PDF, JPG, PNG, DOC, and DOCX files are allowed.');
        return;
      }

      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        alert('File size too large. Maximum size is 10MB.');
        return;
      }

      setSubmissionForm({...submissionForm, file: file});
    }
  };

  // Handle drag and drop
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect({ target: { files: [files[0]] } });
    }
  };

  const fetchAssignments = useCallback(async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/assignments', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setAssignments(response.data);
    } catch (error) {
      console.error('Error fetching assignments:', error);
    }
  }, []);

  // Check if student has submitted an assignment
  const getSubmissionStatus = (assignment) => {
    if (!user) return null;
    return assignment.submissions?.find(sub => sub.student._id === user._id);
  };

  // Get today's classes (placeholder logic)
  // const todaysClasses = classes.slice(0, 3); // In real app, would filter by actual schedule

  useEffect(() => {
    // Wait for auth check to complete before proceeding
    if (!authChecked) {
      return;
    }

    const fetchData = async () => {
      const token = localStorage.getItem('token');

      // Check if user is authenticated
      if (!user || !token) {
        setError('Please log in to access your portal');
        setLoading(false);
        // Redirect to student login immediately
        navigate('/student-login', { replace: true });
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [classesRes, assignmentsRes, noticesRes, questionsRes, coursesRes, borrowingsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/classes', { headers }),
          axios.get('http://localhost:5000/api/assignments', { headers }),
          axios.get('http://localhost:5000/api/notices', { headers }),
          axios.get('http://localhost:5000/api/questions', { headers }),
          axios.get('http://localhost:5000/api/courses', { headers }),
          axios.get('http://localhost:5000/api/borrowings/my', { headers })
        ]);
        const classesData = classesRes.data;
        setClasses(classesData);
        setAssignments(assignmentsRes.data);
        setNotices(noticesRes.data);
        setQuestions(questionsRes.data);
        setCourses(coursesRes.data);
        setBorrowings(borrowingsRes.data);

        // Get student data and subjects
        if (user && user.role.toLowerCase() === 'student') {
          const student = getStudentData();
          if (student && student.class) {
            await fetchSubjects(student.class);
            // Fetch routines for student's class level
            await fetchRoutines(mapClassLevel(student.class));
            // Fetch exam schedules for student's class level
            try {
              const examResponse = await axios.get(`http://localhost:5000/api/exam-schedules/student/class/${encodeURIComponent(student.class)}`, { headers });
              setExamSchedules(examResponse.data);
            } catch (examErr) {
              console.error('Failed to fetch exam schedules:', examErr);
              setExamSchedules([]);
            }
          } else if (user.studentId) {
            // Fallback: fetch student data from database
            const dbStudent = await fetchStudentData();
            if (dbStudent && dbStudent.class) {
              await fetchSubjects(dbStudent.class);
              await fetchRoutines(mapClassLevel(dbStudent.class));
              try {
                const examResponse = await axios.get(`http://localhost:5000/api/exam-schedules/student/class/${encodeURIComponent(dbStudent.class)}`, { headers });
                setExamSchedules(examResponse.data);
              } catch (examErr) {
                console.error('Failed to fetch exam schedules:', examErr);
                setExamSchedules([]);
              }
            }
          }

          // Fetch enrolled courses for the student
          if (user.studentId) {
            try {
              const enrolledResponse = await axios.get(`http://localhost:5000/api/enrollments/student/${user.studentId}`, { headers });
              setEnrolledCourses(enrolledResponse.data);
            } catch (enrollErr) {
              console.error('Failed to fetch enrolled courses:', enrollErr);
              setEnrolledCourses([]);
            }
          }
        }
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401) {
          setError('Session expired. Redirecting to login...');
          // Clear token and redirect to login
          localStorage.removeItem('token');
          logout();
          // Navigate to student login page with replace to prevent back navigation
          navigate('/student-login', { replace: true });
        } else {
          setError('Failed to load data');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, fetchRoutines, getStudentData, fetchSubjects, mapClassLevel, logout, authChecked, navigate, fetchStudentData]);

  // Modern animations - only run when user is authenticated and content is loaded
  useEffect(() => {
    if (user && !loading && !error) {
      // Staggered entrance animations for menu items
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
          delay: 0.2
        }
      );

      // Animate dashboard cards with bounce effect
      gsap.fromTo('.dashboard-card',
        {
          opacity: 0,
          y: 30,
          scale: 0.9
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.8,
          stagger: 0.15,
          ease: 'back.out(1.7)',
          delay: 0.5
        }
      );

      // Animate charts with fade-in and slide-up
      gsap.fromTo('.chart-container',
        {
          opacity: 0,
          y: 40
        },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          stagger: 0.2,
          ease: 'power2.out',
          delay: 0.8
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
    }
  }, [user, loading, error]);

  // Fetch resources when subject is selected
  useEffect(() => {
    const loadResources = async () => {
      if (selectedSubject && user && user.role.toLowerCase() === 'student') {
        const student = getStudentData();
        if (student && student.class) {
          await fetchResources(mapClassLevel(student.class), selectedSubject._id);
        } else if (user.studentId) {
          // Fallback: fetch student data from database
          const dbStudent = await fetchStudentData();
          if (dbStudent && dbStudent.class) {
            await fetchResources(mapClassLevel(dbStudent.class), selectedSubject._id);
          }
        }
      }
    };

    loadResources();
  }, [selectedSubject, user, fetchResources, getStudentData, mapClassLevel, fetchStudentData]);

  // Set default subject filter
  useEffect(() => {
    if (subjects.length > 0 && !selectedSubjectFilter) {
      setSelectedSubjectFilter(subjects[0]);
    }
  }, [subjects, selectedSubjectFilter]);

  // Motivational quotes
  const motivationalQuotes = [
    "Success is not final, failure is not fatal: It is the courage to continue that counts.",
    "The only way to do great work is to love what you do.",
    "Believe you can and you're halfway there.",
    "The future belongs to those who believe in the beauty of their dreams.",
    "Education is the most powerful weapon which you can use to change the world."
  ];

  const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];

  // Wait for auth check to complete
  if (!authChecked) {
    return <div className="text-center mt-10">Checking authentication...</div>;
  }

  if (!user || user.role.toLowerCase() !== 'student') {
    console.log('Access denied - user:', user);
    return <div className="text-center mt-10">Access denied. Please log in as a student.</div>;
  }

  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div className="space-y-8">
            {/* Welcome Section */}
            <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">👋</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">Hello, {user.name}!</h2>
                    <p className="text-blue-100 text-lg">Welcome back to your learning dashboard</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">"{randomQuote}"</p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="dashboard-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📝</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Assignments Due</h3>
                    <p className="text-3xl font-bold text-red-500 mt-1">
                      {myAssignments.filter(a => new Date(a.dueDate) > new Date() && !getSubmissionStatus(a)).length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="dashboard-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📊</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Average Grade</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {(() => {
                        const graded = myAssignments.filter(a => {
                          const submission = getSubmissionStatus(a);
                          return submission && submission.status === 'graded';
                        });
                        if (graded.length === 0) return '0.0';
                        const average = graded.reduce((sum, a) => {
                          const sub = getSubmissionStatus(a);
                          return sum + (sub ? parseInt(sub.grade) || 0 : 0);
                        }, 0) / graded.length;
                        return average.toFixed(1);
                      })()}/100
                    </p>
                  </div>
                </div>
              </div>

              <div className="dashboard-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📈</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Attendance %</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">95%</p>
                  </div>
                </div>
              </div>

              <div className="dashboard-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📚</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Active Subjects</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">{subjects.length}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Grade Distribution Chart */}
              <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📊</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Grade Distribution</h3>
                </div>
                <div className="h-80">
                  <ResponsiveBar
                    data={(() => {
                      const gradeRanges = { 'A (90-100)': 0, 'B (80-89)': 0, 'C (70-79)': 0, 'D (60-69)': 0, 'F (0-59)': 0 };
                      myAssignments.forEach(assignment => {
                        const submission = getSubmissionStatus(assignment);
                        if (submission && submission.status === 'graded') {
                          const grade = parseInt(submission.grade);
                          if (grade >= 90) gradeRanges['A (90-100)']++;
                          else if (grade >= 80) gradeRanges['B (80-89)']++;
                          else if (grade >= 70) gradeRanges['C (70-79)']++;
                          else if (grade >= 60) gradeRanges['D (60-69)']++;
                          else gradeRanges['F (0-59)']++;
                        }
                      });
                      return Object.entries(gradeRanges).map(([grade, count]) => ({ grade, count }));
                    })()}
                    keys={['count']}
                    indexBy="grade"
                    margin={{ top: 20, right: 20, bottom: 60, left: 60 }}
                    padding={0.4}
                    colors={['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6']}
                    borderRadius={8}
                    axisBottom={{
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                    }}
                    axisLeft={{
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                    }}
                    enableLabel={false}
                    theme={{
                      axis: {
                        ticks: {
                          text: {
                            fill: '#6B7280',
                            fontSize: 12,
                            fontWeight: 500,
                          },
                        },
                      },
                    }}
                  />
                </div>
              </div>

              {/* Upcoming Exams Chart */}
              <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📝</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Upcoming Exams</h3>
                </div>
                <div className="h-80">
                  <ResponsivePie
                    data={(() => {
                      const examTypes = {};
                      const studentClass = user?.class;
                      examSchedules
                        .filter(exam => (exam.class?.level === studentClass || exam.class?.level === mapClassLevel(studentClass)) && new Date(exam.date) >= new Date())
                        .slice(0, 5)
                        .forEach(exam => {
                          const type = exam.examType || 'Other';
                          examTypes[type] = (examTypes[type] || 0) + 1;
                        });
                      return Object.entries(examTypes).map(([type, count], index) => ({
                        id: type,
                        label: type,
                        value: count,
                        color: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'][index % 5]
                      }));
                    })()}
                    margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
                    innerRadius={0.6}
                    padAngle={2}
                    cornerRadius={8}
                    activeOuterRadiusOffset={8}
                    colors={{ datum: 'data.color' }}
                    borderWidth={2}
                    borderColor={{ from: 'color', modifiers: [['darker', 0.2]] }}
                    enableArcLinkLabels={false}
                    arcLabelsSkipAngle={10}
                    arcLabelsTextColor={{ from: 'color', modifiers: [['darker', 2]] }}
                    theme={{
                      labels: {
                        text: {
                          fontSize: 14,
                          fill: '#374151',
                          fontWeight: 600,
                        },
                      },
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Performance Trend Chart */}
            <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-8">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📈</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Performance Trend</h3>
              </div>
              <div className="h-96">
                <Line
                  data={{
                    labels: (() => {
                      const last7Days = [];
                      for (let i = 6; i >= 0; i--) {
                        const date = new Date();
                        date.setDate(date.getDate() - i);
                        last7Days.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
                      }
                      return last7Days;
                    })(),
                    datasets: [{
                      label: 'Average Grade',
                      data: (() => {
                        const last7Days = [];
                        for (let i = 6; i >= 0; i--) {
                          const date = new Date();
                          date.setDate(date.getDate() - i);
                          const dayAssignments = myAssignments.filter(a => {
                            const submission = getSubmissionStatus(a);
                            return submission && submission.status === 'graded' &&
                                   new Date(submission.gradedAt).toDateString() === date.toDateString();
                          });
                          const avg = dayAssignments.length > 0
                            ? dayAssignments.reduce((sum, a) => {
                                const sub = getSubmissionStatus(a);
                                return sum + (sub ? parseInt(sub.grade) || 0 : 0);
                              }, 0) / dayAssignments.length
                            : null;
                          last7Days.push(avg);
                        }
                        return last7Days;
                      })(),
                      borderColor: '#3B82F6',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      tension: 0.4,
                      fill: true,
                      pointBackgroundColor: '#3B82F6',
                      pointBorderColor: '#ffffff',
                      pointBorderWidth: 2,
                      pointRadius: 6,
                      pointHoverRadius: 8,
                    }]
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: false,
                      },
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                          callback: function(value) {
                            return value + '%';
                          },
                          font: {
                            size: 12,
                            weight: '500',
                          }
                        },
                        grid: {
                          color: 'rgba(0, 0, 0, 0.05)',
                        }
                      },
                      x: {
                        ticks: {
                          font: {
                            size: 12,
                            weight: '500',
                          }
                        },
                        grid: {
                          color: 'rgba(0, 0, 0, 0.05)',
                        }
                      }
                    },
                    elements: {
                      point: {
                        hoverBorderWidth: 3,
                      }
                    }
                  }}
                />
              </div>
            </div>

            {/* Recent Activity */}
            <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">🔔</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Recent Notices</h2>
              </div>
              <div className="space-y-4">
                {notices
                  .filter(notice => notice.type === 'academic' || notice.type === 'student')
                  .slice(0, 3)
                  .map((notice, index) => (
                    <div key={notice._id} className="bg-gradient-to-r from-white to-gray-50/50 p-6 rounded-2xl border border-gray-100/50 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1" style={{ animationDelay: `${index * 100}ms` }}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                              <span className="text-blue-600 text-sm">📢</span>
                            </div>
                            <h4 className="font-bold text-gray-800 text-lg">{notice.title}</h4>
                          </div>
                          <p className="text-gray-600 text-sm leading-relaxed mb-4">{notice.content}</p>
                          <div className="flex gap-2">
                            <span className={`inline-flex items-center px-3 py-1 text-xs rounded-full font-semibold ${
                              notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                              'bg-green-100 text-green-800'
                            }`}>
                              {notice.type === 'academic' ? '🎓 Academic' : '👨‍🎓 Student'}
                            </span>
                            {notice.pinned && (
                              <span className="inline-flex items-center px-3 py-1 text-xs rounded-full bg-red-100 text-red-800 font-semibold">
                                📌 Pinned
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <span className="text-xs text-gray-500 font-medium">
                            {new Date(notice.createdAt || Date.now()).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        );
      case 'assignments':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                      <span className="text-3xl">📝</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">My Assignments</h2>
                      <p className="text-orange-100 text-lg">Track your academic progress and submissions</p>
                    </div>
                  </div>
                  <button
                    onClick={fetchAssignments}
                    className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg"
                  >
                    <span className="flex items-center space-x-2">
                      <span>🔄</span>
                      <span className="font-medium">Refresh</span>
                    </span>
                  </button>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "The beautiful thing about learning is that no one can take it away from you."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">⏰</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Due Soon</h3>
                    <p className="text-3xl font-bold text-red-500 mt-1">
                      {myAssignments.filter(a => {
                        const submission = getSubmissionStatus(a);
                        return new Date(a.dueDate) > new Date() && !submission;
                      }).length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📤</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Submitted</h3>
                    <p className="text-3xl font-bold text-yellow-500 mt-1">
                      {myAssignments.filter(a => {
                        const submission = getSubmissionStatus(a);
                        return submission && submission.status === 'submitted';
                      }).length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✅</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Graded</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">
                      {myAssignments.filter(a => {
                        const submission = getSubmissionStatus(a);
                        return submission && submission.status === 'graded';
                      }).length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📊</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Average Grade</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {(() => {
                        const graded = myAssignments.filter(a => {
                          const submission = getSubmissionStatus(a);
                          return submission && submission.status === 'graded';
                        });
                        if (graded.length === 0) return '0.0';
                        const average = graded.reduce((sum, a) => {
                          const sub = getSubmissionStatus(a);
                          return sum + (sub ? parseInt(sub.grade) || 0 : 0);
                        }, 0) / graded.length;
                        return average.toFixed(1);
                      })()}/100
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {myAssignments.length === 0 ? (
              <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <span className="text-4xl">📝</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Assignments Yet</h3>
                <p className="text-gray-500 text-lg max-w-md mx-auto">
                  Your teachers haven't assigned any assignments yet. Check back later!
                </p>
                <div className="mt-6 text-6xl">🎓</div>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Due Soon */}
                <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl flex items-center justify-center">
                      <span className="text-white text-lg">⏰</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800">Due Soon</h3>
                  </div>
                  {myAssignments.filter(a => {
                    const submission = getSubmissionStatus(a);
                    return new Date(a.dueDate) > new Date() && !submission;
                  }).length === 0 ? (
                    <div className="text-center py-8">
                      <div className="text-4xl mb-4">🎉</div>
                      <p className="text-gray-500 text-lg">All caught up! No assignments due soon.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {myAssignments.filter(a => {
                        const submission = getSubmissionStatus(a);
                        return new Date(a.dueDate) > new Date() && !submission;
                      }).map(assignment => (
                        <div key={assignment._id} className="bg-gradient-to-r from-white to-red-50/30 p-6 rounded-3xl border border-red-100/50 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                                  <span className="text-white text-lg">📝</span>
                                </div>
                                <div>
                                  <h4 className="font-bold text-xl text-gray-800">{assignment.title}</h4>
                                  <p className="text-gray-600 font-medium">{assignment.subject?.name || 'Unknown Subject'}</p>
                                </div>
                              </div>
                              <p className="text-gray-700 text-sm leading-relaxed mb-4">{assignment.description}</p>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                <div className="flex items-center space-x-2">
                                  <span className="text-blue-500">👨‍🏫</span>
                                  <span className="text-gray-700 font-medium">{assignment.teacher?.name || 'Unknown Teacher'}</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <span className="text-red-500">📅</span>
                                  <span className="text-gray-700 font-medium">
                                    Due: {new Date(assignment.dueDate).toLocaleDateString('en-US', {
                                      weekday: 'long',
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric'
                                    })}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end space-y-3">
                              <div className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-lg">
                                {(() => {
                                  const daysLeft = Math.ceil((new Date(assignment.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
                                  return daysLeft > 0 ? `${daysLeft} days left` : 'Due today!';
                                })()}
                              </div>
                              <button
                                onClick={() => {
                                  setSubmissionModal({ isOpen: true, assignment });
                                  setSubmissionForm({ content: '', file: null });
                                }}
                                className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-6 py-3 rounded-2xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
                              >
                                Submit Assignment
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Submitted */}
                <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center">
                      <span className="text-white text-lg">📤</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800">Submitted</h3>
                  </div>
                  {myAssignments.filter(a => {
                    const submission = getSubmissionStatus(a);
                    return submission && submission.status === 'submitted';
                  }).length === 0 ? (
                    <div className="text-center py-8">
                      <div className="text-4xl mb-4">📤</div>
                      <p className="text-gray-500 text-lg">No assignments submitted yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {myAssignments.filter(a => {
                        const submission = getSubmissionStatus(a);
                        return submission && submission.status === 'submitted';
                      }).map(assignment => {
                        const submission = getSubmissionStatus(assignment);
                        return (
                          <div key={assignment._id} className="bg-gradient-to-r from-white to-yellow-50/30 p-6 rounded-3xl border border-yellow-100/50 shadow-lg">
                            <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4">
                              <div className="flex-1">
                                <div className="flex items-center space-x-3 mb-3">
                                  <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                                    <span className="text-white text-lg">📝</span>
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-xl text-gray-800">{assignment.title}</h4>
                                    <p className="text-gray-600 font-medium">{assignment.subject?.name || 'Unknown Subject'}</p>
                                  </div>
                                </div>
                                <p className="text-gray-700 text-sm leading-relaxed mb-4">{assignment.description}</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-blue-500">👨‍🏫</span>
                                    <span className="text-gray-700 font-medium">{assignment.teacher?.name || 'Unknown Teacher'}</span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-green-500">📅</span>
                                    <span className="text-gray-700 font-medium">
                                      Submitted: {new Date(submission.submittedAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-lg">
                                Pending Review
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Graded */}
                <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                  <div className="flex items-center space-x-3 mb-6">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                      <span className="text-white text-lg">✅</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800">Graded Assignments</h3>
                  </div>
                  {(() => {
                    // Group assignments by subject
                    const subjectStats = subjects.reduce((acc, subject) => {
                      const subjectAssignments = myAssignments.filter(a => a.subject._id === subject._id);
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
                      <div className="text-center py-12 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                        <div className="w-20 h-20 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                          <span className="text-3xl">📊</span>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-600 mb-3">No Graded Assignments</h3>
                        <p className="text-gray-500 text-lg max-w-md mx-auto">
                          Your teachers haven't graded any assignments yet.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Subject Summary Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {subjectStats.map(({ subject, totalAssignments, gradedCount }) => (
                            <div key={subject._id} className="bg-gradient-to-br from-white to-green-50/30 p-6 rounded-3xl border border-green-100/50 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                              <div className="text-center">
                                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg mx-auto mb-4">
                                  <span className="text-white text-lg">📚</span>
                                </div>
                                <h4 className="font-bold text-lg text-gray-800 mb-4">{subject.name}</h4>
                                <div className="space-y-3">
                                  <div>
                                    <div className="text-3xl font-bold text-green-600">{gradedCount}</div>
                                    <div className="text-sm text-gray-600 font-medium">Grades Obtained</div>
                                  </div>
                                  <div>
                                    <div className="text-2xl font-bold text-blue-600">{totalAssignments}</div>
                                    <div className="text-sm text-gray-600 font-medium">Total Assignments</div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Individual Graded Assignments */}
                        <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl border border-white/20">
                          <h4 className="text-xl font-bold text-gray-800 mb-6">Recent Grades</h4>
                          <div className="space-y-4">
                            {myAssignments.filter(a => {
                              const submission = getSubmissionStatus(a);
                              return submission && submission.status === 'graded';
                            }).slice(0, 5).map(assignment => {
                              const submission = getSubmissionStatus(assignment);
                              return (
                                <div key={assignment._id} className="bg-gradient-to-r from-white to-gray-50/50 p-4 rounded-2xl border border-gray-100/50">
                                  <div className="flex justify-between items-center">
                                    <div className="flex-1">
                                      <h5 className="font-semibold text-gray-800">{assignment.title}</h5>
                                      <p className="text-sm text-gray-600">{assignment.subject?.name} • {assignment.teacher?.name}</p>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-2xl font-bold text-green-600">{submission.grade}/100</div>
                                      <div className="text-xs text-gray-500">
                                        {new Date(submission.gradedAt).toLocaleDateString()}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        );
      case 'subjects':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">📚</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">My Subjects</h2>
                    <p className="text-purple-100 text-lg">Explore your academic curriculum</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "The more that you read, the more things you will know. The more that you learn, the more places you'll go."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📚</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Subjects</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">{subjects.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🎓</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Core Subjects</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {subjects.filter(s => s.type === 'main').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🔧</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Optional Subjects</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">
                      {subjects.filter(s => s.type === 'optional').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">❓</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Questions Asked</h3>
                    <p className="text-3xl font-bold text-orange-500 mt-1">
                      {questions.filter(q => q.student === user._id).length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {subjects.length === 0 ? (
              <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <span className="text-4xl">📚</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Subjects Assigned</h3>
                <p className="text-gray-500 text-lg max-w-md mx-auto">
                  Your subjects haven't been assigned yet. Please contact your administrator.
                </p>
                <div className="mt-6 text-6xl">🎓</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Subject List */}
                <div className="lg:col-span-1">
                  <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-2xl border border-white/20">
                    <div className="flex items-center space-x-3 mb-6">
                      <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-500 rounded-xl flex items-center justify-center">
                        <span className="text-white text-lg">📋</span>
                      </div>
                      <h3 className="text-xl font-bold text-gray-800">Subject List</h3>
                    </div>
                    <div className="space-y-3">
                      {subjects.map(subject => (
                        <button
                          key={subject._id}
                          onClick={() => setSelectedSubject(subject)}
                          className={`w-full text-left p-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] ${
                            selectedSubject && selectedSubject._id === subject._id
                              ? 'bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-xl shadow-purple-500/25'
                              : 'bg-gray-50 hover:bg-white hover:shadow-lg text-gray-700'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <div className={`w-3 h-3 rounded-full ${
                              selectedSubject && selectedSubject._id === subject._id
                                ? 'bg-white'
                                : subject.type === 'main' ? 'bg-blue-500' : 'bg-green-500'
                            }`}></div>
                            <div className="flex-1">
                              <div className={`font-bold text-sm ${
                                selectedSubject && selectedSubject._id === subject._id ? 'text-white' : 'text-gray-800'
                              }`}>
                                {subject.name}
                              </div>
                              <div className={`text-xs mt-1 ${
                                selectedSubject && selectedSubject._id === subject._id
                                  ? 'text-purple-100'
                                  : subject.type === 'main' ? 'text-blue-600' : 'text-green-600'
                              }`}>
                                {subject.type === 'main' ? '🎓 Core Subject' : '🔧 Optional Subject'}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Subject Details */}
                <div className="lg:col-span-2">
                  {selectedSubject ? (
                    <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                      <div className="flex items-center space-x-4 mb-6">
                        <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl flex items-center justify-center shadow-lg">
                          <span className="text-white text-2xl">📖</span>
                        </div>
                        <div>
                          <h3 className="text-3xl font-bold text-gray-800">{selectedSubject.name}</h3>
                          <p className="text-purple-600 font-medium text-lg">
                            {selectedSubject.type === 'main' ? 'Core Subject' : 'Optional Subject'}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                              <span className="text-white text-sm">🏫</span>
                            </div>
                            <h4 className="font-bold text-gray-800">Class Levels</h4>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {selectedSubject.applicableClassLevels.map(level => (
                              <span key={level} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                                {level}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                              <span className="text-white text-sm">📊</span>
                            </div>
                            <h4 className="font-bold text-gray-800">Subject Type</h4>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                              selectedSubject.type === 'main'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {selectedSubject.type === 'main' ? '🎓 Core' : '🔧 Optional'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Subject Actions */}
                      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 p-6 rounded-2xl border border-purple-100">
                        <h4 className="font-bold text-gray-800 mb-4 flex items-center">
                          <span className="text-xl mr-2">🎯</span>
                          Actions
                        </h4>
                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={() => setQuestionModal({ isOpen: true, subject: selectedSubject })}
                            className="bg-gradient-to-r from-purple-500 to-violet-500 text-white px-6 py-3 rounded-2xl hover:from-purple-600 hover:to-violet-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium flex items-center space-x-2"
                          >
                            <span>❓</span>
                            <span>Ask Question</span>
                          </button>
                          <button
                            onClick={() => setActiveSection('assignments')}
                            className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium flex items-center space-x-2"
                          >
                            <span>📝</span>
                            <span>View Assignments</span>
                          </button>
                          <button
                            onClick={() => setActiveSection('resources')}
                            className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-2xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium flex items-center space-x-2"
                          >
                            <span>📚</span>
                            <span>Study Resources</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white/90 backdrop-blur-xl p-12 rounded-3xl shadow-2xl border border-white/20 text-center">
                      <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-indigo-400 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                        <span className="text-3xl">👆</span>
                      </div>
                      <h3 className="text-2xl font-bold text-gray-600 mb-3">Select a Subject</h3>
                      <p className="text-gray-500 text-lg max-w-md mx-auto">
                        Choose a subject from the list on the left to view detailed information and available actions.
                      </p>
                      <div className="mt-6 text-4xl">📚</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      case 'library':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">📖</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">My Library</h2>
                    <p className="text-green-100 text-lg">Access books and track your borrowings</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "A room without books is like a body without a soul."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📚</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Borrowed</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">{borrowings.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📖</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Currently Reading</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {borrowings.filter(b => b.status === 'borrowed').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✅</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Returned</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">
                      {borrowings.filter(b => b.status === 'returned').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">⏰</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Overdue</h3>
                    <p className="text-3xl font-bold text-orange-500 mt-1">
                      {borrowings.filter(b => b.status === 'overdue').length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Borrowed Books */}
            <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-8">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📚</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">My Borrowed Books</h3>
              </div>

              {borrowings.length === 0 ? (
                <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                  <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                    <span className="text-4xl">📚</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-600 mb-3">No Books Borrowed Yet</h3>
                  <p className="text-gray-500 text-lg max-w-md mx-auto">
                    You haven't borrowed any books from the library yet. Visit your librarian to borrow books!
                  </p>
                  <div className="mt-6 text-6xl">📖</div>
                </div>
              ) : (
                <div className="space-y-6">
                  {borrowings.map(borrowing => (
                    <div key={borrowing._id} className="bg-gradient-to-r from-white to-gray-50/50 p-6 rounded-3xl border border-white/50 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg ${
                              borrowing.status === 'borrowed' ? 'bg-gradient-to-br from-blue-500 to-indigo-500' :
                              borrowing.status === 'returned' ? 'bg-gradient-to-br from-green-500 to-emerald-500' :
                              'bg-gradient-to-br from-red-500 to-pink-500'
                            }`}>
                              <span className="text-white text-lg">
                                {borrowing.status === 'returned' ? '✅' : borrowing.status === 'overdue' ? '⏰' : '📖'}
                              </span>
                            </div>
                            <div>
                              <h4 className="text-xl font-bold text-gray-800">{borrowing.book?.title}</h4>
                              <p className="text-gray-600 font-medium">by {borrowing.book?.author}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div className="flex items-center space-x-2">
                              <span className="text-blue-500">📅</span>
                              <span className="text-gray-700 font-medium">
                                Borrowed: {new Date(borrowing.borrowDate).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-green-500">📅</span>
                              <span className="text-gray-700 font-medium">
                                Due: {new Date(borrowing.dueDate).toLocaleDateString()}
                              </span>
                            </div>
                            {borrowing.returnDate && (
                              <div className="flex items-center space-x-2">
                                <span className="text-purple-500">📅</span>
                                <span className="text-gray-700 font-medium">
                                  Returned: {new Date(borrowing.returnDate).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center space-x-2">
                              <span className="text-orange-500">👨‍🏫</span>
                              <span className="text-gray-700 font-medium">
                                Issued by: {borrowing.issuedBy?.name}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end space-y-3">
                          <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold ${
                            borrowing.status === 'borrowed' ? 'bg-blue-100 text-blue-800' :
                            borrowing.status === 'returned' ? 'bg-green-100 text-green-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {borrowing.status === 'borrowed' ? '📖 Currently Reading' :
                             borrowing.status === 'returned' ? '✅ Returned' : '⏰ Overdue'}
                          </div>

                          {borrowing.status === 'borrowed' && (
                            <div className="text-right">
                              <div className="text-sm text-gray-500">
                                {(() => {
                                  const daysLeft = Math.ceil((new Date(borrowing.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
                                  return daysLeft > 0 ? `${daysLeft} days left` : 'Due today!';
                                })()}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      case 'routine':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">📅</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">Class Routine</h2>
                    <p className="text-indigo-100 text-lg">Stay organized with your weekly schedule</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "The key is not to prioritize what's on your schedule, but to schedule your priorities."
                  </p>
                </div>
              </div>
            </div>

            {/* Day Selector */}
            <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-2xl border border-white/20">
              <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
                <span className="text-2xl mr-3">📅</span>
                Select Day
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
                {[
                  { day: 'Monday', short: 'Mon', emoji: '🌅' },
                  { day: 'Tuesday', short: 'Tue', emoji: '🌞' },
                  { day: 'Wednesday', short: 'Wed', emoji: '☀️' },
                  { day: 'Thursday', short: 'Thu', emoji: '🌤️' },
                  { day: 'Friday', short: 'Fri', emoji: '🎉' },
                  { day: 'Saturday', short: 'Sat', emoji: '🏖️' },
                  { day: 'Sunday', short: 'Sun', emoji: '😴' }
                ].map(({ day, short, emoji }) => (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`p-4 rounded-2xl transition-all duration-300 transform hover:scale-105 ${
                      selectedDay === day
                        ? 'bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-xl shadow-blue-500/25'
                        : 'bg-gray-50 hover:bg-white hover:shadow-lg text-gray-700'
                    }`}
                  >
                    <div className="text-center">
                      <div className="text-2xl mb-2">{emoji}</div>
                      <div className={`font-bold text-sm ${selectedDay === day ? 'text-white' : 'text-gray-800'}`}>
                        {short}
                      </div>
                      <div className={`text-xs mt-1 ${selectedDay === day ? 'text-blue-100' : 'text-gray-500'}`}>
                        {day}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Schedule Display */}
            {routines.filter(r => r.dayOfWeek === selectedDay).length === 0 ? (
              <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <span className="text-4xl">📅</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Classes Today</h3>
                <p className="text-gray-500 text-lg max-w-md mx-auto">
                  Enjoy your {selectedDay.toLowerCase()}! No classes are scheduled for today.
                </p>
                <div className="mt-6 text-6xl">🎉</div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Day Summary */}
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-6 rounded-3xl shadow-2xl text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                        <span className="text-2xl">📚</span>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold">{selectedDay} Schedule</h3>
                        <p className="text-green-100">
                          {routines.filter(r => r.dayOfWeek === selectedDay).length} classes today
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold">
                        {(() => {
                          const dayRoutines = routines.filter(r => r.dayOfWeek === selectedDay);
                          const startTime = dayRoutines.sort((a, b) => a.startTime.localeCompare(b.startTime))[0]?.startTime;
                          const endTime = dayRoutines.sort((a, b) => b.endTime.localeCompare(a.endTime))[0]?.endTime;
                          return startTime && endTime ? `${startTime} - ${endTime}` : 'All day';
                        })()}
                      </div>
                      <div className="text-sm text-green-100">Schedule duration</div>
                    </div>
                  </div>
                </div>

                {/* Timeline View */}
                <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                  <h3 className="text-2xl font-bold text-gray-800 mb-8 flex items-center">
                    <span className="text-2xl mr-3">⏰</span>
                    Today's Timeline
                  </h3>

                  <div className="relative">
                    {/* Timeline line */}
                    <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-500 to-purple-500"></div>

                    <div className="space-y-6">
                      {routines
                        .filter(r => r.dayOfWeek === selectedDay)
                        .sort((a, b) => a.startTime.localeCompare(b.startTime))
                        .map((routine) => (
                          <div key={routine._id} className="relative flex items-start space-x-6">
                            {/* Time indicator */}
                            <div className="flex-shrink-0 w-16 text-right">
                              <div className="bg-gradient-to-br from-blue-500 to-purple-600 text-white px-3 py-2 rounded-xl text-sm font-bold shadow-lg">
                                {routine.startTime}
                              </div>
                            </div>

                            {/* Timeline dot */}
                            <div className="flex-shrink-0 w-4 h-4 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full border-4 border-white shadow-lg relative z-10"></div>

                            {/* Class card */}
                            <div className="flex-1 bg-gradient-to-r from-white to-gray-50/50 p-6 rounded-3xl border border-white/50 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center space-x-3 mb-3">
                                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
                                      <span className="text-white text-lg">📚</span>
                                    </div>
                                    <div>
                                      <h4 className="text-xl font-bold text-gray-800">
                                        {routine.subject?.name || 'Unknown Subject'}
                                      </h4>
                                      <p className="text-gray-600 font-medium">
                                        {routine.startTime} - {routine.endTime}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                    <div className="flex items-center space-x-2">
                                      <span className="text-blue-500">👨‍🏫</span>
                                      <span className="text-gray-700 font-medium">
                                        {routine.teacher?.name || 'Unknown Teacher'}
                                      </span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <span className="text-green-500">🏫</span>
                                      <span className="text-gray-700 font-medium">
                                        Room {routine.room}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Duration badge */}
                                <div className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-2xl text-sm font-bold shadow-lg">
                                  {(() => {
                                    const [startHour, startMin] = routine.startTime.split(':').map(Number);
                                    const [endHour, endMin] = routine.endTime.split(':').map(Number);
                                    const duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);
                                    const hours = Math.floor(duration / 60);
                                    const minutes = duration % 60;
                                    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
                                  })()}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg mx-auto mb-4">
                      <span className="text-white text-xl">📚</span>
                    </div>
                    <h4 className="font-bold text-gray-800 text-lg mb-2">Total Classes</h4>
                    <p className="text-3xl font-bold text-blue-500">
                      {routines.filter(r => r.dayOfWeek === selectedDay).length}
                    </p>
                  </div>

                  <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg mx-auto mb-4">
                      <span className="text-white text-xl">⏰</span>
                    </div>
                    <h4 className="font-bold text-gray-800 text-lg mb-2">Study Hours</h4>
                    <p className="text-3xl font-bold text-green-500">
                      {(() => {
                        const dayRoutines = routines.filter(r => r.dayOfWeek === selectedDay);
                        const totalMinutes = dayRoutines.reduce((total, routine) => {
                          const [startHour, startMin] = routine.startTime.split(':').map(Number);
                          const [endHour, endMin] = routine.endTime.split(':').map(Number);
                          const duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);
                          return total + duration;
                        }, 0);
                        const hours = Math.floor(totalMinutes / 60);
                        const minutes = totalMinutes % 60;
                        return hours > 0 ? `${hours}.${Math.round(minutes/6)}h` : `${minutes}m`;
                      })()}
                    </p>
                  </div>

                  <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg mx-auto mb-4">
                      <span className="text-white text-xl">🏫</span>
                    </div>
                    <h4 className="font-bold text-gray-800 text-lg mb-2">Unique Rooms</h4>
                    <p className="text-3xl font-bold text-purple-500">
                      {new Set(routines.filter(r => r.dayOfWeek === selectedDay).map(r => r.room)).size}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      case 'exams':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">📝</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">Exam Schedules</h2>
                    <p className="text-rose-100 text-lg">Stay prepared and track your upcoming examinations</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "The beautiful thing about learning is that no one can take it away from you."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📅</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Exams</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {(() => {
                        const studentClass = user?.class;
                        return examSchedules.filter(exam => exam.class?.level === studentClass || exam.class?.level === mapClassLevel(studentClass)).length;
                      })()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">⏰</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Upcoming</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">
                      {(() => {
                        const studentClass = user?.class;
                        return examSchedules.filter(exam =>
                          (exam.class?.level === studentClass || exam.class?.level === mapClassLevel(studentClass)) &&
                          new Date(exam.date) >= new Date()
                        ).length;
                      })()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🏃‍♂️</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">This Week</h3>
                    <p className="text-3xl font-bold text-orange-500 mt-1">
                      {(() => {
                        const studentClass = user?.class;
                        const weekFromNow = new Date();
                        weekFromNow.setDate(weekFromNow.getDate() + 7);
                        return examSchedules.filter(exam =>
                          (exam.class?.level === studentClass || exam.class?.level === mapClassLevel(studentClass)) &&
                          new Date(exam.date) >= new Date() &&
                          new Date(exam.date) <= weekFromNow
                        ).length;
                      })()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✅</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Completed</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">
                      {(() => {
                        const studentClass = user?.class;
                        return examSchedules.filter(exam =>
                          (exam.class?.level === studentClass || exam.class?.level === mapClassLevel(studentClass)) &&
                          exam.status === 'completed'
                        ).length;
                      })()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">🔍</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Filter Exams</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Subject Filter */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-100">
                  <label className="block text-sm font-bold text-blue-800 mb-3">📚 Subject</label>
                  <select
                    value={examSubjectFilter || ''}
                    onChange={(e) => setExamSubjectFilter(e.target.value || null)}
                    className="w-full px-4 py-3 bg-white/80 border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700 font-medium"
                  >
                    <option value="">All Subjects</option>
                    {subjects.map(subject => (
                      <option key={subject._id} value={subject._id}>{subject.name}</option>
                    ))}
                  </select>
                </div>

                {/* Type Filter */}
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-2xl border border-green-100">
                  <label className="block text-sm font-bold text-green-800 mb-3">🏷️ Exam Type</label>
                  <select
                    value={examTypeFilter || ''}
                    onChange={(e) => setExamTypeFilter(e.target.value || null)}
                    className="w-full px-4 py-3 bg-white/80 border border-green-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-700 font-medium"
                  >
                    <option value="">All Types</option>
                    <option value="quiz">📝 Quiz</option>
                    <option value="midterm">📊 Midterm</option>
                    <option value="final">🎯 Final</option>
                    <option value="assignment">📋 Assignment</option>
                  </select>
                </div>

                {/* Status Filter */}
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-2xl border border-purple-100">
                  <label className="block text-sm font-bold text-purple-800 mb-3">📊 Status</label>
                  <select
                    value={examStatusFilter || ''}
                    onChange={(e) => setExamStatusFilter(e.target.value || null)}
                    className="w-full px-4 py-3 bg-white/80 border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-700 font-medium"
                  >
                    <option value="">All Statuses</option>
                    <option value="scheduled">📅 Scheduled</option>
                    <option value="ongoing">🏃‍♂️ Ongoing</option>
                    <option value="completed">✅ Completed</option>
                    <option value="cancelled">❌ Cancelled</option>
                  </select>
                </div>
              </div>
            </div>

            {(() => {
              const studentClass = user?.class;
              let studentExams = examSchedules.filter(exam => exam.class?.level === studentClass || exam.class?.level === mapClassLevel(studentClass));

              // Apply filters
              if (examSubjectFilter) {
                studentExams = studentExams.filter(exam => exam.subject?._id === examSubjectFilter);
              }
              if (examTypeFilter) {
                studentExams = studentExams.filter(exam => exam.examType === examTypeFilter);
              }
              if (examStatusFilter) {
                studentExams = studentExams.filter(exam => exam.status === examStatusFilter);
              }

              if (studentExams.length === 0) {
                return (
                  <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                    <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                      <span className="text-4xl">📝</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-600 mb-3">
                      {examSubjectFilter || examTypeFilter || examStatusFilter
                        ? 'No Exams Match Your Filters'
                        : 'No Exams Scheduled Yet'
                      }
                    </h3>
                    <p className="text-gray-500 text-lg max-w-md mx-auto">
                      {examSubjectFilter || examTypeFilter || examStatusFilter
                        ? 'Try adjusting your filters to see more exams'
                        : 'Your teachers haven\'t scheduled any exams for your class yet'
                      }
                    </p>
                    <div className="mt-6 text-6xl">🎓</div>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {studentExams.map(exam => (
                    <div key={exam._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                      <div className="text-center mb-4">
                        <div className="w-16 h-16 bg-gradient-to-br from-rose-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                          <span className="text-white text-2xl">
                            {exam.examType === 'final' ? '🎯' :
                             exam.examType === 'midterm' ? '📊' :
                             exam.examType === 'quiz' ? '📝' : '📋'}
                          </span>
                        </div>
                        <h3 className="font-bold text-xl text-gray-800 mb-2">{exam.subject?.name || 'Unknown Subject'}</h3>
                        <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold ${
                          exam.examType === 'final' ? 'bg-red-100 text-red-800' :
                          exam.examType === 'midterm' ? 'bg-blue-100 text-blue-800' :
                          exam.examType === 'quiz' ? 'bg-green-100 text-green-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {exam.examType === 'final' ? '🏆 Final Exam' :
                           exam.examType === 'midterm' ? '📈 Midterm' :
                           exam.examType === 'quiz' ? '📝 Quiz' : '📋 Assignment'}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl">
                          <div className="flex items-center space-x-2">
                            <span className="text-blue-500">📅</span>
                            <span className="text-sm font-medium text-blue-800">Date</span>
                          </div>
                          <span className="font-bold text-blue-600">
                            {new Date(exam.date).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl">
                          <div className="flex items-center space-x-2">
                            <span className="text-green-500">⏰</span>
                            <span className="text-sm font-medium text-green-800">Time</span>
                          </div>
                          <span className="font-bold text-green-600">
                            {exam.startTime} - {exam.endTime}
                          </span>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl">
                          <div className="flex items-center space-x-2">
                            <span className="text-purple-500">🏫</span>
                            <span className="text-sm font-medium text-purple-800">Room</span>
                          </div>
                          <span className="font-bold text-purple-600">{exam.room}</span>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-gradient-to-r from-orange-50 to-yellow-50 rounded-2xl">
                          <div className="flex items-center space-x-2">
                            <span className="text-orange-500">👨‍🏫</span>
                            <span className="text-sm font-medium text-orange-800">Proctor</span>
                          </div>
                          <span className="font-bold text-orange-600">{exam.proctor?.name || 'TBA'}</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold w-full justify-center ${
                          exam.status === 'scheduled' ? 'bg-gray-100 text-gray-800' :
                          exam.status === 'ongoing' ? 'bg-blue-100 text-blue-800' :
                          exam.status === 'completed' ? 'bg-green-100 text-green-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {exam.status === 'scheduled' ? '📅 Scheduled' :
                           exam.status === 'ongoing' ? '🏃‍♂️ Ongoing' :
                           exam.status === 'completed' ? '✅ Completed' : '❌ Cancelled'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        );
      case 'messages':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">💬</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">Messages & Notices</h2>
                    <p className="text-violet-100 text-lg">Stay updated with important announcements and communications</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "Communication is the solvent of all problems and is the foundation for personal development."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📢</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Notices</h3>
                    <p className="text-3xl font-bold text-violet-500 mt-1">{notices.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🎓</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Academic</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {notices.filter(n => n.type === 'academic').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">👨‍🎓</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Student</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">
                      {notices.filter(n => n.type === 'student').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📌</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Pinned</h3>
                    <p className="text-3xl font-bold text-red-500 mt-1">
                      {notices.filter(n => n.pinned).length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {notices.length === 0 ? (
              <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                <div className="w-24 h-24 bg-gradient-to-br from-violet-400 to-purple-400 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <span className="text-4xl">💬</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Messages Yet</h3>
                <p className="text-gray-500 text-lg max-w-md mx-auto">
                  Important announcements and notices from your teachers and administrators will appear here.
                </p>
                <div className="mt-6 text-6xl">📢</div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Pinned Notices */}
                {notices.filter(notice => notice.pinned).length > 0 && (
                  <div className="bg-gradient-to-r from-red-500 to-pink-600 p-6 rounded-3xl shadow-2xl text-white">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                        <span className="text-xl">📌</span>
                      </div>
                      <h3 className="text-xl font-bold">Pinned Important Notices</h3>
                    </div>
                    <div className="space-y-3">
                      {notices.filter(notice => notice.pinned).map(notice => (
                        <div key={notice._id} className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/20">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h4 className="font-bold text-white text-lg mb-2">{notice.title}</h4>
                              <p className="text-red-100 text-sm leading-relaxed">{notice.content}</p>
                            </div>
                            <span className="text-xs text-red-200 font-medium ml-4">
                              {new Date(notice.createdAt || Date.now()).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* All Notices */}
                <div className="space-y-4">
                  {notices.map((notice, index) => (
                    <div key={notice._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1" style={{ animationDelay: `${index * 100}ms` }}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${
                              notice.type === 'academic' ? 'bg-gradient-to-br from-blue-500 to-indigo-500' : 'bg-gradient-to-br from-green-500 to-emerald-500'
                            }`}>
                              <span className="text-white text-xl">
                                {notice.type === 'academic' ? '🎓' : '👨‍🎓'}
                              </span>
                            </div>
                            <div>
                              <h4 className="font-bold text-xl text-gray-800 mb-1">{notice.title}</h4>
                              <div className="flex items-center space-x-2">
                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                  notice.type === 'academic' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                                }`}>
                                  {notice.type === 'academic' ? '🎓 Academic' : '👨‍🎓 Student'}
                                </span>
                                {notice.pinned && (
                                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800">
                                    📌 Pinned
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <p className="text-gray-700 text-sm leading-relaxed mb-4">{notice.content}</p>
                          <div className="flex items-center space-x-2 text-sm text-gray-500">
                            <span className="text-purple-500">📅</span>
                            <span className="font-medium">
                              {new Date(notice.createdAt || Date.now()).toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      case 'resources':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-cyan-600 via-teal-600 to-green-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">📚</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">Study Resources</h2>
                    <p className="text-cyan-100 text-lg">Access learning materials and study aids from your teachers</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "The more that you read, the more things you will know."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📚</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Resources</h3>
                    <p className="text-3xl font-bold text-cyan-500 mt-1">{resources.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🔗</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Links & Videos</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {resources.filter(r => r.type === 'link' || r.type === 'video').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📄</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Documents</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">
                      {resources.filter(r => r.type === 'document' || r.type === 'file').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">👨‍🏫</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Teachers</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">
                      {new Set(resources.map(r => r.teacher?._id)).size}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Subject Selection */}
            <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-teal-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📖</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Choose a Subject</h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {subjects.map(subject => (
                  <button
                    key={subject._id}
                    onClick={() => setSelectedSubject(subject)}
                    className={`p-4 rounded-2xl transition-all duration-300 transform hover:scale-105 ${
                      selectedSubject && selectedSubject._id === subject._id
                        ? 'bg-gradient-to-br from-cyan-500 to-teal-600 text-white shadow-xl shadow-cyan-500/25'
                        : 'bg-gray-50 hover:bg-white hover:shadow-lg text-gray-700 border border-gray-200'
                    }`}
                  >
                    <div className="text-center">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg mx-auto mb-3 ${
                        selectedSubject && selectedSubject._id === subject._id
                          ? 'bg-white/20'
                          : subject.type === 'main' ? 'bg-blue-100' : 'bg-green-100'
                      }`}>
                        <span className={`text-lg ${
                          selectedSubject && selectedSubject._id === subject._id
                            ? 'text-white'
                            : subject.type === 'main' ? 'text-blue-600' : 'text-green-600'
                        }`}>
                          {subject.type === 'main' ? '🎓' : '🔧'}
                        </span>
                      </div>
                      <div className={`font-bold text-sm mb-1 ${
                        selectedSubject && selectedSubject._id === subject._id ? 'text-white' : 'text-gray-800'
                      }`}>
                        {subject.name}
                      </div>
                      <div className={`text-xs ${
                        selectedSubject && selectedSubject._id === subject._id
                          ? 'text-cyan-100'
                          : subject.type === 'main' ? 'text-blue-600' : 'text-green-600'
                      }`}>
                        {subject.type === 'main' ? '🎓 Core Subject' : '🔧 Optional Subject'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {selectedSubject ? (
              <div>
                {/* Subject Header */}
                <div className="bg-gradient-to-r from-cyan-50 to-teal-50 p-6 rounded-3xl border border-cyan-100 mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-teal-500 rounded-3xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-2xl">📚</span>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-gray-800">{selectedSubject.name} Resources</h3>
                      <p className="text-cyan-600 font-medium">
                        Study materials and learning resources from your teachers
                      </p>
                    </div>
                  </div>
                </div>

                {resources.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {resources.map(resource => (
                      <div key={resource._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                        <div className="flex items-start space-x-4 mb-4">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${
                            resource.type === 'link' || resource.type === 'video'
                              ? 'bg-gradient-to-br from-blue-500 to-indigo-500'
                              : 'bg-gradient-to-br from-green-500 to-emerald-500'
                          }`}>
                            <span className="text-white text-xl">
                              {resource.type === 'link' ? '🔗' :
                               resource.type === 'video' ? '🎥' :
                               resource.type === 'document' ? '📄' : '📁'}
                            </span>
                          </div>
                          <div className="flex-1">
                            <h4 className="text-xl font-bold text-gray-800 mb-2">{resource.title}</h4>
                            {resource.description && (
                              <p className="text-gray-600 text-sm leading-relaxed mb-3">{resource.description}</p>
                            )}
                            <div className="space-y-2 text-sm">
                              <div className="flex items-center space-x-2">
                                <span className="text-blue-500">👨‍🏫</span>
                                <span className="text-gray-700 font-medium">{resource.teacher?.name || 'Unknown Teacher'}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <span className="text-green-500">📅</span>
                                <span className="text-gray-700 font-medium">
                                  {new Date(resource.createdAt).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric'
                                  })}
                                </span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <span className="text-purple-500">🏷️</span>
                                <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                  resource.type === 'link' ? 'bg-blue-100 text-blue-800' :
                                  resource.type === 'video' ? 'bg-red-100 text-red-800' :
                                  resource.type === 'document' ? 'bg-green-100 text-green-800' :
                                  'bg-gray-100 text-gray-800'
                                }`}>
                                  {resource.type === 'link' ? '🔗 Link' :
                                   resource.type === 'video' ? '🎥 Video' :
                                   resource.type === 'document' ? '📄 Document' : '📁 File'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-gray-100">
                          {resource.type === 'link' || resource.type === 'video' ? (
                            <a
                              href={resource.linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium flex items-center justify-center space-x-2"
                            >
                              <span>🔗</span>
                              <span>Open {resource.type === 'video' ? 'Video' : 'Link'}</span>
                            </a>
                          ) : (
                            <a
                              href={`http://localhost:5000${resource.fileUrl}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-2xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium flex items-center justify-center space-x-2"
                            >
                              <span>📁</span>
                              <span>View Document</span>
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                    <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                      <span className="text-4xl">📚</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-600 mb-3">No Resources Available</h3>
                    <p className="text-gray-500 text-lg max-w-md mx-auto">
                      Your teacher hasn't uploaded any resources for {selectedSubject.name} yet.
                    </p>
                    <div className="mt-6 text-6xl">🎓</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                <div className="w-24 h-24 bg-gradient-to-br from-cyan-400 to-teal-400 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <span className="text-4xl">👆</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">Select a Subject</h3>
                <p className="text-gray-500 text-lg max-w-md mx-auto">
                  Choose a subject from the selection above to view available learning resources and study materials.
                </p>
                <div className="mt-6 text-6xl">📖</div>
              </div>
            )}
          </div>
        );
      case 'questions':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">❓</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">My Questions & Answers</h2>
                    <p className="text-amber-100 text-lg">Connect with your teachers and get help with your studies</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "The important thing is not to stop questioning. Curiosity has its own reason for existing."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">❓</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Questions</h3>
                    <p className="text-3xl font-bold text-amber-500 mt-1">{questions.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">⏳</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Pending Answers</h3>
                    <p className="text-3xl font-bold text-yellow-500 mt-1">
                      {questions.filter(q => q.status === 'pending').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✅</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Answered</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">
                      {questions.filter(q => q.status === 'answered').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🔔</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">New Answers</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {questions.filter(q => !q.isReadByStudent && q.status === 'answered').length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {questions.length === 0 ? (
              <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                <div className="w-24 h-24 bg-gradient-to-br from-amber-400 to-orange-400 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <span className="text-4xl">❓</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Questions Yet</h3>
                <p className="text-gray-500 text-lg max-w-md mx-auto">
                  Start asking questions to your teachers from the Subjects section to get help with your studies.
                </p>
                <div className="mt-6 text-6xl">🎓</div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* New Answers Alert */}
                {questions.filter(q => !q.isReadByStudent && q.status === 'answered').length > 0 && (
                  <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-6 rounded-3xl shadow-2xl text-white">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                        <span className="text-2xl">🔔</span>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold">New Answers Available!</h3>
                        <p className="text-blue-100">
                          {questions.filter(q => !q.isReadByStudent && q.status === 'answered').length} of your questions have been answered by teachers.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Questions List */}
                <div className="space-y-4">
                  {questions.map(question => (
                    <div key={question._id} className={`bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 ${
                      !question.isReadByStudent && question.status === 'answered' ? 'ring-2 ring-blue-400 ring-opacity-50' : ''
                    }`}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg ${
                              question.status === 'pending'
                                ? 'bg-gradient-to-br from-yellow-500 to-orange-500'
                                : 'bg-gradient-to-br from-green-500 to-emerald-500'
                            }`}>
                              <span className="text-white text-lg">
                                {question.status === 'pending' ? '⏳' : '✅'}
                              </span>
                            </div>
                            <div>
                              <h3 className="text-xl font-bold text-gray-800">{question.subject?.name}</h3>
                              <div className="flex items-center space-x-2 mt-1">
                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                  question.status === 'pending'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-green-100 text-green-800'
                                }`}>
                                  {question.status === 'pending' ? '⏳ Pending Answer' : '✅ Answered'}
                                </span>
                                {!question.isReadByStudent && question.status === 'answered' && (
                                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                                    🔔 New Answer
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-2xl mb-4">
                            <h4 className="font-semibold text-gray-800 mb-2">Your Question:</h4>
                            <p className="text-gray-700 leading-relaxed">{question.question}</p>
                          </div>

                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <div className="flex items-center space-x-2">
                              <span className="text-blue-500">👨‍🏫</span>
                              <span className="font-medium">Asked to {question.teacher?.name}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-green-500">📅</span>
                              <span className="font-medium">
                                {new Date(question.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            </div>
                          </div>
                        </div>

                        {!question.isReadByStudent && question.status === 'answered' && (
                          <button
                            onClick={() => markQuestionAsRead(question._id)}
                            className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                          >
                            Mark as Read
                          </button>
                        )}
                      </div>

                      {question.status === 'answered' && (
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-3xl border border-green-100">
                          <div className="flex items-center space-x-3 mb-4">
                            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                              <span className="text-white text-lg">💬</span>
                            </div>
                            <div>
                              <h4 className="text-lg font-bold text-green-800">Teacher's Answer</h4>
                              <p className="text-green-600 text-sm font-medium">
                                Answered on {new Date(question.answeredAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="bg-white/80 p-4 rounded-2xl border border-green-200">
                            <p className="text-green-800 leading-relaxed">{question.answer}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      case 'grades':
        return (
          <div className="space-y-8 relative">
            {/* Floating Background Elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="floating-bg-1 absolute -top-20 -right-20 w-64 h-64 bg-gradient-to-br from-emerald-400/20 to-teal-400/20 rounded-full blur-3xl"></div>
              <div className="floating-bg-2 absolute -bottom-20 -left-20 w-64 h-64 bg-gradient-to-br from-green-400/20 to-cyan-400/20 rounded-full blur-3xl"></div>
              <div className="floating-bg-3 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-gradient-to-br from-blue-400/10 to-emerald-400/10 rounded-full blur-3xl"></div>
              <div className="floating-bg-4 absolute top-1/4 right-1/4 w-48 h-48 bg-gradient-to-br from-purple-400/15 to-pink-400/15 rounded-full blur-2xl"></div>
              <div className="floating-bg-5 absolute bottom-1/4 left-1/4 w-56 h-56 bg-gradient-to-br from-indigo-400/10 to-blue-400/10 rounded-full blur-3xl"></div>
            </div>

            {/* Header Section */}
            <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                      <span className="text-3xl">📈</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">My Grades</h2>
                      <p className="text-emerald-100 text-lg">Track your academic performance and achievements</p>
                    </div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
                    <label className="block text-sm font-medium text-white/90 mb-2">Filter by Subject</label>
                    <select
                      value={selectedSubjectFilter?._id || ''}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        setSelectedSubjectFilter(selectedId ? subjects.find(s => s._id === selectedId) : null);
                      }}
                      className="px-4 py-2 bg-white/20 border border-white/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-white/50 text-white placeholder-white/70 backdrop-blur-sm"
                    >
                      <option value="" className="text-gray-800">All Subjects</option>
                      {subjects.map(subject => (
                        <option key={subject._id} value={subject._id} className="text-gray-800">
                          {subject.name} ({subject.type === 'main' ? 'Core' : 'Optional'})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "Success is not final, failure is not fatal: It is the courage to continue that counts."
                  </p>
                </div>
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
                        {(selectedSubjectFilter ? myAssignments.filter(a => a.subject._id === selectedSubjectFilter._id) : myAssignments).filter(a => {
                          const submission = getSubmissionStatus(a);
                          return submission && submission.status === 'graded';
                        }).length}
                      </div>
                      <div className="text-sm text-gray-600">Assignments Graded</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {(() => {
                          const filteredAssignments = selectedSubjectFilter ? myAssignments.filter(a => a.subject._id === selectedSubjectFilter._id) : myAssignments;
                          const gradedAssignments = filteredAssignments.filter(a => {
                            const submission = getSubmissionStatus(a);
                            return submission && submission.status === 'graded';
                          });
                          if (gradedAssignments.length === 0) return '0.0';
                          const average = gradedAssignments.reduce((sum, assignment) => {
                            const submission = getSubmissionStatus(assignment);
                            return sum + parseInt(submission.grade || 0);
                          }, 0) / gradedAssignments.length;
                          return average.toFixed(1);
                        })()}/100
                      </div>
                      <div className="text-sm text-gray-600">Overall Average</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {(selectedSubjectFilter ? myAssignments.filter(a => a.subject._id === selectedSubjectFilter._id) : myAssignments).filter(a => {
                          const submission = getSubmissionStatus(a);
                          return submission && submission.status === 'graded' && parseInt(submission.grade) >= 90;
                        }).length}
                      </div>
                      <div className="text-sm text-gray-600">A Grades (90+)</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-600">
                        {(selectedSubjectFilter ? myAssignments.filter(a => a.subject._id === selectedSubjectFilter._id) : myAssignments).filter(a => {
                          const submission = getSubmissionStatus(a);
                          return submission && submission.status === 'graded' && parseInt(submission.grade) < 60;
                        }).length}
                      </div>
                      <div className="text-sm text-gray-600">Needs Improvement (&lt;60)</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-600">
                        {(selectedSubjectFilter ? myAssignments.filter(a => a.subject._id === selectedSubjectFilter._id) : myAssignments).filter(a => {
                          const submission = getSubmissionStatus(a);
                          return submission && submission.status === 'graded' && parseInt(submission.grade) < 40;
                        }).length}
                      </div>
                      <div className="text-sm text-gray-600">Failed (&lt;40)</div>
                    </div>
                  </div>
                </div>

            {(() => {
              const filteredAssignments = selectedSubjectFilter ? myAssignments.filter(a => a.subject._id === selectedSubjectFilter._id) : myAssignments;
              const gradedAssignments = filteredAssignments.filter(a => {
                const submission = getSubmissionStatus(a);
                return submission && submission.status === 'graded';
              });

              if (gradedAssignments.length === 0) {
                return (
                  <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                    <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                      <span className="text-4xl">📊</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-600 mb-3">
                      {selectedSubjectFilter ? `No Grades for ${selectedSubjectFilter.name}` : 'No Grades Yet'}
                    </h3>
                    <p className="text-gray-500 text-lg max-w-md mx-auto">
                      {selectedSubjectFilter
                        ? `Your teachers haven't graded any assignments for ${selectedSubjectFilter.name} yet.`
                        : 'Your teachers haven\'t graded any of your assignments yet.'
                      }
                    </p>
                    <div className="mt-6 text-6xl">🎓</div>
                  </div>
                );
              }

              if (selectedSubjectFilter) {
                // Show grades for selected subject without grouping
                return (
                  <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                    <div className="flex items-center space-x-3 mb-8">
                      <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center">
                        <span className="text-white text-lg">📚</span>
                      </div>
                      <h3 className="text-2xl font-bold text-gray-800">{selectedSubjectFilter.name}</h3>
                    </div>
                    <div className="space-y-6">
                      {gradedAssignments.map(assignment => {
                        const submission = getSubmissionStatus(assignment);
                        return (
                          <div key={assignment._id} className="bg-gradient-to-r from-white to-gray-50/50 p-6 rounded-3xl border border-white/50 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                            <div className="flex justify-between items-start mb-4">
                              <div className="flex-1">
                                <div className="flex items-center space-x-3 mb-3">
                                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                                    <span className="text-white text-lg">📝</span>
                                  </div>
                                  <div>
                                    <h4 className="text-xl font-bold text-gray-800">{assignment.title}</h4>
                                    <p className="text-gray-600 font-medium">{assignment.description}</p>
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-blue-500">👨‍🏫</span>
                                    <span className="text-gray-700 font-medium">{assignment.teacher?.name || 'N/A'}</span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-green-500">📅</span>
                                    <span className="text-gray-700 font-medium">
                                      Submitted: {new Date(submission.submittedAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-purple-500">✅</span>
                                    <span className="text-gray-700 font-medium">
                                      Graded: {new Date(submission.gradedAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-2xl font-bold text-2xl shadow-lg">
                                  {submission.grade}/100
                                </div>
                                <div className="text-sm text-gray-500 mt-2 font-medium">Grade</div>
                              </div>
                            </div>

                            {submission.feedback && (
                              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-100">
                                <div className="flex items-center space-x-3 mb-2">
                                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                                    <span className="text-white text-sm">💬</span>
                                  </div>
                                  <h5 className="font-bold text-blue-800">Teacher's Feedback</h5>
                                </div>
                                <p className="text-blue-700 leading-relaxed">{submission.feedback}</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Subject Average */}
                    <div className="mt-8 pt-6 border-t border-gray-200">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-3xl border border-blue-100">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                              <span className="text-white text-lg">📊</span>
                            </div>
                            <span className="text-xl font-bold text-blue-800">Subject Average</span>
                          </div>
                          <span className="text-3xl font-bold text-blue-600">
                            {(gradedAssignments.reduce((sum, assignment) => {
                              const submission = getSubmissionStatus(assignment);
                              return sum + parseInt(submission.grade || 0);
                            }, 0) / gradedAssignments.length).toFixed(1)}/100
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              } else {
                // Group grades by subject when no filter
                return (
                  <div className="space-y-8">
                    {Object.entries(
                      gradedAssignments.reduce((acc, assignment) => {
                        const subjectName = assignment.subject?.name || 'Unknown Subject';
                        if (!acc[subjectName]) {
                          acc[subjectName] = [];
                        }
                        acc[subjectName].push(assignment);
                        return acc;
                      }, {})
                    ).map(([subjectName, subjectAssignments]) => (
                      <div key={subjectName} className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                        <div className="flex items-center space-x-3 mb-8">
                          <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center">
                            <span className="text-white text-lg">📚</span>
                          </div>
                          <h3 className="text-2xl font-bold text-gray-800">{subjectName}</h3>
                        </div>
                        <div className="space-y-6">
                          {subjectAssignments.map(assignment => {
                            const submission = getSubmissionStatus(assignment);
                            return (
                              <div key={assignment._id} className="bg-gradient-to-r from-white to-gray-50/50 p-6 rounded-3xl border border-white/50 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                                <div className="flex justify-between items-start mb-4">
                                  <div className="flex-1">
                                    <div className="flex items-center space-x-3 mb-3">
                                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                                        <span className="text-white text-lg">📝</span>
                                      </div>
                                      <div>
                                        <h4 className="text-xl font-bold text-gray-800">{assignment.title}</h4>
                                        <p className="text-gray-600 font-medium">{assignment.description}</p>
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                      <div className="flex items-center space-x-2">
                                        <span className="text-blue-500">👨‍🏫</span>
                                        <span className="text-gray-700 font-medium">{assignment.teacher?.name || 'N/A'}</span>
                                      </div>
                                      <div className="flex items-center space-x-2">
                                        <span className="text-green-500">📅</span>
                                        <span className="text-gray-700 font-medium">
                                          Submitted: {new Date(submission.submittedAt).toLocaleDateString()}
                                        </span>
                                      </div>
                                      <div className="flex items-center space-x-2">
                                        <span className="text-purple-500">✅</span>
                                        <span className="text-gray-700 font-medium">
                                          Graded: {new Date(submission.gradedAt).toLocaleDateString()}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-2xl font-bold text-2xl shadow-lg">
                                      {submission.grade}/100
                                    </div>
                                    <div className="text-sm text-gray-500 mt-2 font-medium">Grade</div>
                                  </div>
                                </div>

                                {submission.feedback && (
                                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-100">
                                    <div className="flex items-center space-x-3 mb-2">
                                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                                        <span className="text-white text-sm">💬</span>
                                      </div>
                                      <h5 className="font-bold text-blue-800">Teacher's Feedback</h5>
                                    </div>
                                    <p className="text-blue-700 leading-relaxed">{submission.feedback}</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Subject Average */}
                        <div className="mt-8 pt-6 border-t border-gray-200">
                          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-3xl border border-blue-100">
                            <div className="flex justify-between items-center">
                              <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                                  <span className="text-white text-lg">📊</span>
                                </div>
                                <span className="text-xl font-bold text-blue-800">Subject Average</span>
                              </div>
                              <span className="text-3xl font-bold text-blue-600">
                                {(subjectAssignments.reduce((sum, assignment) => {
                                  const submission = getSubmissionStatus(assignment);
                                  return sum + parseInt(submission.grade || 0);
                                }, 0) / subjectAssignments.length).toFixed(1)}/100
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              }
            })()}
          </div>
        );
      case 'attendance':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">📊</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">My Attendance</h2>
                    <p className="text-teal-100 text-lg">Track your attendance record and stay on top of your classes</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "Success is the sum of small efforts, repeated day in and day out."
                  </p>
                </div>
              </div>
            </div>

            {/* Attendance Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📈</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Overall %</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">95%</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📅</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">This Month</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">92%</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">⚠️</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Absent Days</h3>
                    <p className="text-3xl font-bold text-orange-500 mt-1">3</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🎯</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Streak</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">12</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Attendance View */}
            <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📊</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Detailed Attendance Record</h3>
              </div>
              <StudentAttendanceView />
            </div>
          </div>
        );
      case 'courses':
        return (
          <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">🎓</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">My Courses</h2>
                    <p className="text-emerald-100 text-lg">Explore and enroll in available courses</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "The beautiful thing about learning is that no one can take it away from you."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📚</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Available Courses</h3>
                    <p className="text-3xl font-bold text-emerald-500 mt-1">{courses.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✅</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Enrolled</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">{enrolledCourses.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🎯</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Completed</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">
                      {enrolledCourses.filter(course => course.status === 'completed').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🏆</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Certificates</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">
                      {enrolledCourses.filter(course => course.certificateEarned).length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Available Courses */}
            <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-8">
                <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📚</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Available Courses</h3>
              </div>

              {courses.length === 0 ? (
                <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                  <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                    <span className="text-4xl">📚</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-600 mb-3">No Courses Available</h3>
                  <p className="text-gray-500 text-lg max-w-md mx-auto">
                    There are no courses available at the moment. Check back later!
                  </p>
                  <div className="mt-6 text-6xl">🎓</div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {courses.map(course => {
                    const isEnrolled = enrolledCourses.some(ec => ec.course._id === course._id);
                    const enrollment = enrolledCourses.find(ec => ec.course._id === course._id);

                    return (
                      <div key={course._id} className="bg-gradient-to-br from-white to-gray-50/50 p-6 rounded-3xl border border-white/50 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                        <div className="text-center mb-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                            <span className="text-white text-2xl">🎓</span>
                          </div>
                          <h3 className="text-xl font-bold text-gray-800 mb-2">{course.title}</h3>
                          <p className="text-gray-600 text-sm mb-4">{course.description.length > 30 ? course.description.substring(0, 30) + '...' : course.description}</p>

                          <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-2xl">
                              <div className="text-blue-600 font-medium">Subject</div>
                              <div className="text-blue-800">{course.subject?.name || 'N/A'}</div>
                            </div>
                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-2xl">
                              <div className="text-green-600 font-medium">Teacher</div>
                              <div className="text-green-800">{course.teacher?.name || 'N/A'}</div>
                            </div>
                            <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-3 rounded-2xl">
                              <div className="text-purple-600 font-medium">Duration</div>
                              <div className="text-purple-800">{course.estimatedDuration || 'N/A'}</div>
                            </div>
                            <div className="bg-gradient-to-r from-orange-50 to-red-50 p-3 rounded-2xl">
                              <div className="text-orange-600 font-medium">Price</div>
                              <div className="text-orange-800">${course.price || 0}</div>
                            </div>
                          </div>

                          {isEnrolled ? (
                            <div className="space-y-3">
                              <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold w-full justify-center ${
                                enrollment?.status === 'completed'
                                  ? 'bg-green-100 text-green-800'
                                  : enrollment?.status === 'in_progress'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}>
                                {enrollment?.status === 'completed' ? '✅ Completed' :
                                 enrollment?.status === 'in_progress' ? '📖 In Progress' : '⏳ Enrolled'}
                              </div>

                              {enrollment?.status === 'completed' && enrollment?.certificateEarned && (
                                <button className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-2xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium">
                                  📜 View Certificate
                                </button>
                              )}

                              {enrollment?.status !== 'completed' && (
                                <button className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium">
                                  📖 Continue Learning
                                </button>
                              )}
                            </div>
                          ) : (
                            <button className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-3 rounded-2xl hover:from-emerald-600 hover:to-teal-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium">
                              🎓 Enroll Now - ${course.price || 0}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* My Enrolled Courses */}
            {enrolledCourses.length > 0 && (
              <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-8">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">✅</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">My Enrolled Courses</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {enrolledCourses.map(enrollment => (
                    <div key={enrollment._id} className="bg-gradient-to-br from-white to-blue-50/30 p-6 rounded-3xl border border-blue-100/50 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                      <div className="text-center mb-4">
                        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                          <span className="text-white text-2xl">
                            {enrollment.status === 'completed' ? '🏆' : '📖'}
                          </span>
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">{enrollment.course.title}</h3>
                        <p className="text-gray-600 text-sm mb-4">{enrollment.course.description}</p>

                        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-2xl">
                            <div className="text-blue-600 font-medium">Progress</div>
                            <div className="text-blue-800">{enrollment.progress || 0}%</div>
                          </div>
                          <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-2xl">
                            <div className="text-green-600 font-medium">Status</div>
                            <div className="text-green-800 capitalize">{enrollment.status}</div>
                          </div>
                        </div>

                        <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold w-full justify-center mb-3 ${
                          enrollment.status === 'completed'
                            ? 'bg-green-100 text-green-800'
                            : enrollment.status === 'in_progress'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {enrollment.status === 'completed' ? '✅ Completed' :
                           enrollment.status === 'in_progress' ? '📖 In Progress' : '⏳ Enrolled'}
                        </div>

                        {enrollment.status === 'completed' && enrollment.certificateEarned ? (
                          <button className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-2xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium">
                            📜 View Certificate
                          </button>
                        ) : (
                          <button className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium">
                            📖 Continue Learning
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      case 'settings':
        return <Settings />;
      default:
        return <div>Section not found</div>;
    }
  };

  return (
    <motion.div
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="floating-bg-1 absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl"></div>
        <div className="floating-bg-2 absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-pink-400/20 rounded-full blur-3xl"></div>
        <div className="floating-bg-3 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-blue-400/10 rounded-full blur-3xl"></div>
        <div className="floating-bg-4 absolute top-1/4 right-1/4 w-48 h-48 bg-gradient-to-br from-purple-400/15 to-pink-400/15 rounded-full blur-2xl"></div>
        <div className="floating-bg-5 absolute bottom-1/4 left-1/4 w-56 h-56 bg-gradient-to-br from-indigo-400/10 to-blue-400/10 rounded-full blur-3xl"></div>
      </div>

      {/* Sidebar */}
      <div className="w-80 bg-white/95 backdrop-blur-xl shadow-2xl min-h-screen border-r border-white/20 relative z-10 lg:block hidden">
        {/* Profile Section */}
        <div className="p-8 border-b border-gray-100/50">
          <div className="text-center">
            <div className="relative inline-block mb-6">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-xl overflow-hidden ring-4 ring-white/50">
                {profileImage ? (
                  <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl text-white">👨‍🎓</span>
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-lg"></div>
            </div>
            <h3 className="font-bold text-xl text-gray-800 mb-1">{user.name}</h3>
            <p className="text-blue-600 font-medium mb-2">Student</p>
            <div className="bg-gray-50/80 rounded-xl p-3">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-800">Class:</span> {user.class || 'Not assigned'}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-800">Roll:</span> {user.rollNumber || 'Not assigned'}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-6">
          <nav className="space-y-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: '📊' },
              { id: 'assignments', label: 'Assignments', icon: '📝' },
              { id: 'courses', label: 'Courses', icon: '🎓' },
              { id: 'subjects', label: 'Subjects', icon: '📚' },
              { id: 'library', label: 'Library', icon: '📖' },
              { id: 'routine', label: 'Routine', icon: '📅' },
              { id: 'attendance', label: 'Attendance', icon: '📊' },
              { id: 'grades', label: 'Grades', icon: '📈' },
              { id: 'exams', label: 'Exams', icon: '📝' },
              { id: 'resources', label: 'Resources', icon: '📚' },
              { id: 'questions', label: 'Questions', icon: '❓' },
              { id: 'messages', label: 'Messages', icon: '💬' },
              { id: 'settings', label: 'Settings', icon: '⚙️' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`menu-item w-full text-left px-5 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] group ${
                  activeSection === item.id
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-xl shadow-blue-500/25'
                    : 'hover:bg-white/80 hover:shadow-lg text-gray-700'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <span className={`text-lg transition-transform duration-300 ${
                    activeSection === item.id ? 'scale-110' : 'group-hover:scale-110'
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
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <img
                  src="/src/assets/school-logo.png"
                  alt="School Logo"
                  className="w-6 h-6 object-contain"
                />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-800">Student Portal</h1>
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
            {renderContent()}
          </div>
        </main>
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

      {/* Assignment Submission Modal */}
      {submissionModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">
                  Submit Assignment: {submissionModal.assignment?.title}
                </h3>
                <button
                  onClick={() => setSubmissionModal({ isOpen: false, assignment: null })}
                  className="text-gray-500 hover:text-gray-700 text-xl"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmitAssignment} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Additional Comments (Optional)
                  </label>
                  <textarea
                    value={submissionForm.content}
                    onChange={(e) => setSubmissionForm({...submissionForm, content: e.target.value})}
                    placeholder="Add any comments or notes for your teacher..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload File (Optional)
                  </label>
                  <div
                    className={`w-full h-48 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors ${
                      isDragOver
                        ? 'border-blue-500 bg-blue-50'
                        : submissionForm.file
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('assignment-file-input').click()}
                  >
                    <div className="text-center">
                      <div className="text-4xl mb-2">
                        {submissionForm.file ? '📎' : '📎'}
                      </div>
                      <p className="text-gray-600 mb-1">
                        {submissionForm.file
                          ? `Selected: ${submissionForm.file.name}`
                          : 'Click to select or drag and drop file here'
                        }
                      </p>
                      <p className="text-sm text-gray-500">
                        PDF, JPG, PNG, DOC, DOCX files only (Max 10MB)
                      </p>
                    </div>
                  </div>
                  <input
                    id="assignment-file-input"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  {submissionForm.file && (
                    <button
                      type="button"
                      onClick={() => setSubmissionForm({...submissionForm, file: null})}
                      className="mt-2 text-red-600 hover:text-red-800 text-sm"
                    >
                      Remove file
                    </button>
                  )}
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-800 mb-2">Assignment Details</h4>
                  <div className="text-sm text-blue-700 space-y-1">
                    <p><strong>Title:</strong> {submissionModal.assignment?.title}</p>
                    <p><strong>Subject:</strong> {submissionModal.assignment?.subject?.name}</p>
                    <p><strong>Due Date:</strong> {new Date(submissionModal.assignment?.dueDate).toLocaleDateString()}</p>
                    <p><strong>Teacher:</strong> {submissionModal.assignment?.teacher?.name}</p>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setSubmissionModal({ isOpen: false, assignment: null })}
                    className="px-6 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Submit Assignment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Question Modal */}
      {questionModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">
                  Ask Question about {questionModal.subject?.name}
                </h3>
                <button
                  onClick={() => setQuestionModal({ isOpen: false, subject: null })}
                  className="text-gray-500 hover:text-gray-700 text-xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Question
                  </label>
                  <textarea
                    value={questionForm}
                    onChange={(e) => setQuestionForm(e.target.value)}
                    placeholder="Type your question here..."
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setQuestionModal({ isOpen: false, subject: null })}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => askQuestion(questionModal.subject)}
                    disabled={!questionForm.trim()}
                    className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Ask Question
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default StudentPortal;