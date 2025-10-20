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
      const response = await axios.get(`http://localhost:5000/api/resources/student/${classLevel}/${subjectId}`, {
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
        const [classesRes, assignmentsRes, noticesRes, questionsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/classes', { headers }),
          axios.get('http://localhost:5000/api/assignments', { headers }),
          axios.get('http://localhost:5000/api/notices', { headers }),
          axios.get('http://localhost:5000/api/questions', { headers })
        ]);
        const classesData = classesRes.data;
        setClasses(classesData);
        setAssignments(assignmentsRes.data);
        setNotices(noticesRes.data);
        setQuestions(questionsRes.data);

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
  }, [user, fetchRoutines, getStudentData, fetchSubjects, mapClassLevel, logout, authChecked]);

  // GSAP animations - only run when user is authenticated and content is loaded
  useEffect(() => {
    if (user && !loading && !error) {
      // Ensure menu items are visible before animation
      gsap.set('.menu-item', { opacity: 1, x: 0 });

      gsap.from('.card', {
        opacity: 0,
        y: 50,
        duration: 0.8,
        stagger: 0.2,
        ease: 'power2.out'
      });

      gsap.from('.menu-item', {
        opacity: 0,
        x: -30,
        duration: 0.6,
        stagger: 0.1,
        delay: 0.3,
        ease: 'power2.out',
        onComplete: () => {
          // Ensure final state is set
          gsap.set('.menu-item', { opacity: 1, x: 0 });
        }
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
            <div className="bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-8 rounded-3xl shadow-2xl border border-white/20 backdrop-blur-sm">
              <h2 className="text-3xl font-heading font-bold text-gray-800 mb-3">Hello, {user.name}! 👋</h2>
              <p className="text-gray-600 font-sans italic text-lg">"{randomQuote}"</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-xl border border-white/30 text-center card">
                <h3 className="font-heading font-semibold text-gray-800 mb-2">Assignments Due</h3>
                <p className="text-3xl font-heading font-bold text-green-600">
                  {myAssignments.filter(a => new Date(a.dueDate) > new Date() && !getSubmissionStatus(a)).length}
                </p>
              </div>
              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-xl border border-white/30 text-center card">
                <h3 className="font-heading font-semibold text-gray-800 mb-2">Average Grade</h3>
                <p className="text-3xl font-heading font-bold text-blue-600">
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
              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-xl border border-white/30 text-center card">
                <h3 className="font-heading font-semibold text-gray-800 mb-2">Attendance %</h3>
                <p className="text-3xl font-heading font-bold text-purple-600">95%</p>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Grade Distribution Chart */}
              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/20 card">
                <h3 className="text-xl font-heading font-bold text-gray-800 mb-4">Grade Distribution</h3>
                <div className="h-64">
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
                    margin={{ top: 20, right: 20, bottom: 50, left: 60 }}
                    padding={0.3}
                    colors={['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6']}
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
                          },
                        },
                      },
                    }}
                  />
                </div>
              </div>

              {/* Upcoming Exams Chart */}
              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/20 card">
                <h3 className="text-xl font-heading font-bold text-gray-800 mb-4">Upcoming Exams</h3>
                <div className="h-64">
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
                    innerRadius={0.5}
                    padAngle={0.7}
                    cornerRadius={3}
                    activeOuterRadiusOffset={8}
                    colors={{ datum: 'data.color' }}
                    borderWidth={1}
                    borderColor={{ from: 'color', modifiers: [['darker', 0.2]] }}
                    enableArcLinkLabels={false}
                    arcLinkLabelsSkipAngle={10}
                    arcLinkLabelsTextColor="#333333"
                    arcLinkLabelsThickness={2}
                    arcLinkLabelsColor={{ from: 'color' }}
                    arcLabelsSkipAngle={10}
                    arcLabelsTextColor={{ from: 'color', modifiers: [['darker', 2]] }}
                    theme={{
                      labels: {
                        text: {
                          fontSize: 12,
                          fill: '#374151',
                        },
                      },
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Performance Trend Chart */}
            <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/20 card">
              <h3 className="text-xl font-heading font-bold text-gray-800 mb-6">Performance Trend</h3>
              <div className="h-80">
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
                          }
                        }
                      }
                    }
                  }}
                />
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/20 card">
              <h2 className="text-2xl font-heading font-bold text-gray-800 mb-6">Recent Notices</h2>
              <div className="space-y-4">
                {notices
                  .filter(notice => notice.type === 'academic' || notice.type === 'student')
                  .slice(0, 3)
                  .map(notice => (
                    <div key={notice._id} className="bg-white/80 p-4 rounded-2xl border-b border-gray-200 backdrop-blur-sm">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-heading font-semibold text-gray-800 mb-1">{notice.title}</h4>
                          <p className="text-gray-600 font-sans text-sm">{notice.content}</p>
                          <div className="flex gap-2 mt-3">
                            <span className={`inline-block px-3 py-1 text-xs rounded-full font-sans ${
                              notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                              'bg-green-100 text-green-800'
                            }`}>
                              {notice.type}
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
            </div>

          </div>
        );
      case 'assignments':
        return (
          <div className="space-y-8">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-heading font-bold text-gray-800">My Assignments</h2>
              <button
                onClick={fetchAssignments}
                className="bg-gray-600 text-white px-6 py-3 rounded-2xl hover:bg-gray-700 transition-colors font-sans"
              >
                🔄 Refresh
              </button>
            </div>

            {myAssignments.length === 0 ? (
              <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-3xl border border-white/20 shadow-2xl">
                <div className="text-5xl mb-4">📝</div>
                <h3 className="text-xl font-heading font-bold text-gray-600 mb-2">No Assignments Yet</h3>
                <p className="text-gray-500 font-sans text-sm max-w-xs mx-auto">
                  Your teachers haven't assigned any assignments yet.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Due Soon */}
                <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/20">
                  <h3 className="text-xl font-heading font-bold text-red-600 mb-6">📅 Due Soon</h3>
                  {myAssignments.filter(a => {
                    const submission = getSubmissionStatus(a);
                    return new Date(a.dueDate) > new Date() && !submission;
                  }).length === 0 ? (
                    <p className="text-gray-500 font-sans">No assignments due soon</p>
                  ) : (
                    <div className="space-y-4">
                      {myAssignments.filter(a => {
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
                            <button
                              onClick={() => {
                                setSubmissionModal({ isOpen: true, assignment });
                                setSubmissionForm({ content: '', file: null });
                              }}
                              className="bg-red-500 text-white px-6 py-2 rounded-xl hover:bg-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                            >
                              Submit Assignment
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Submitted */}
                <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/20">
                  <h3 className="text-xl font-heading font-bold text-yellow-600 mb-6">📤 Submitted</h3>
                  {myAssignments.filter(a => {
                    const submission = getSubmissionStatus(a);
                    return submission && submission.status === 'submitted';
                  }).length === 0 ? (
                    <p className="text-gray-500 font-sans">No submitted assignments</p>
                  ) : (
                    <div className="space-y-4">
                      {myAssignments.filter(a => {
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
                      <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-3xl border border-white/20 shadow-2xl">
                        <div className="text-5xl mb-4">📊</div>
                        <h3 className="text-xl font-heading font-bold text-gray-600 mb-2">No Graded Assignments</h3>
                        <p className="text-gray-500 font-sans text-sm max-w-xs mx-auto">
                          Your teachers haven't graded any assignments yet.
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
                        <span className="font-semibold">Applicable Classes:</span>{' '}
                        {selectedSubject.applicableClassLevels.join(', ')}
                      </div>
                      <div className="mt-6">
                        <div className="flex space-x-3">
                          <button
                            onClick={() => setQuestionModal({ isOpen: true, subject: selectedSubject })}
                            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition duration-200"
                          >
                            ❓ Ask Question
                          </button>
                        </div>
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
        );
      case 'exams':
        return (
          <div className="space-y-8">
            <h2 className="text-3xl font-heading font-bold text-gray-800">📝 Exam Schedules</h2>

            {/* Filters */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/20">
              <h3 className="text-xl font-heading font-bold text-gray-800 mb-4">Filters</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Subject Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Subject</label>
                  <select
                    value={examSubjectFilter || ''}
                    onChange={(e) => setExamSubjectFilter(e.target.value || null)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Subjects</option>
                    {subjects.map(subject => (
                      <option key={subject._id} value={subject._id}>{subject.name}</option>
                    ))}
                  </select>
                </div>

                {/* Type Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Type</label>
                  <select
                    value={examTypeFilter || ''}
                    onChange={(e) => setExamTypeFilter(e.target.value || null)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Types</option>
                    <option value="quiz">Quiz</option>
                    <option value="midterm">Midterm</option>
                    <option value="final">Final</option>
                    <option value="assignment">Assignment</option>
                  </select>
                </div>

                {/* Status Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
                  <select
                    value={examStatusFilter || ''}
                    onChange={(e) => setExamStatusFilter(e.target.value || null)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Statuses</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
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
                  <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-3xl border border-white/20 shadow-2xl">
                    <div className="text-4xl mb-4">📝</div>
                    <p className="text-gray-500 font-sans text-lg">
                      {examSubjectFilter || examTypeFilter || examStatusFilter
                        ? 'No exams match your filters'
                        : 'No exams scheduled for your class'
                      }
                    </p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {studentExams.map(exam => (
                    <div key={exam._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-xl border border-white/30 card">
                      <div className="text-center">
                        <h3 className="font-heading font-bold text-lg text-gray-800 mb-3">{exam.subject?.name || 'Unknown Subject'}</h3>
                        <p className="text-gray-600 font-sans mb-2">Type: <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          exam.examType === 'final' ? 'bg-red-100 text-red-800' :
                          exam.examType === 'midterm' ? 'bg-blue-100 text-blue-800' :
                          exam.examType === 'quiz' ? 'bg-green-100 text-green-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>{exam.examType}</span></p>
                        <p className="text-gray-600 font-sans mb-2">Date: {new Date(exam.date).toLocaleDateString()}</p>
                        <p className="text-gray-600 font-sans mb-2">Time: {exam.startTime} - {exam.endTime}</p>
                        <p className="text-gray-600 font-sans mb-2">Room: {exam.room}</p>
                        <p className="text-gray-600 font-sans mb-4">Proctor: {exam.proctor?.name || 'Unknown'}</p>
                        <div className={`px-3 py-2 rounded-xl text-sm font-semibold ${
                          exam.status === 'scheduled' ? 'bg-gray-100 text-gray-800' :
                          exam.status === 'ongoing' ? 'bg-blue-100 text-blue-800' :
                          exam.status === 'completed' ? 'bg-green-100 text-green-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {exam.status}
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
      case 'resources':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6">📚 Study Resources</h2>

            {/* Subject Selection */}
            <div className="bg-white p-4 rounded-lg shadow mb-6">
              <h3 className="text-lg font-semibold mb-4">Select a Subject</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {subjects.map(subject => (
                  <button
                    key={subject._id}
                    onClick={() => setSelectedSubject(subject)}
                    className={`p-3 rounded-lg border-2 transition duration-200 ${
                      selectedSubject && selectedSubject._id === subject._id
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    <div className="font-medium text-sm">{subject.name}</div>
                    <div className="text-xs text-gray-500 mt-1">{subject.type}</div>
                  </button>
                ))}
              </div>
            </div>

            {selectedSubject ? (
              <div>
                <div className="bg-blue-50 p-4 rounded-lg mb-6">
                  <h3 className="text-lg font-semibold text-blue-800">
                    Resources for {selectedSubject.name}
                  </h3>
                  <p className="text-blue-600">
                    Study materials uploaded by your teacher
                  </p>
                </div>

                {resources.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {resources.map(resource => (
                      <div key={resource._id} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition duration-200">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex-1">
                            <h4 className="text-lg font-bold text-gray-800 mb-2">{resource.title}</h4>
                            {resource.description && (
                              <p className="text-gray-600 text-sm mb-2">{resource.description}</p>
                            )}
                            <div className="text-sm text-gray-500 space-y-1">
                              <p><strong>Type:</strong> {resource.type}</p>
                              <p><strong>Teacher:</strong> {resource.teacher.name}</p>
                              <p><strong>Uploaded:</strong> {new Date(resource.createdAt).toLocaleDateString()}</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-center">
                          {resource.type === 'link' || resource.type === 'video' ? (
                            <a
                              href={resource.linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200"
                            >
                              🔗 Open Link
                            </a>
                          ) : (
                            <a
                              href={`http://localhost:5000${resource.fileUrl}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200"
                            >
                              📁 View File
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                    <div className="text-5xl mb-4">📚</div>
                    <h3 className="text-xl font-bold text-gray-600 mb-2">No Resources Yet</h3>
                    <p className="text-gray-500 text-sm max-w-xs mx-auto">
                      Your teacher hasn't uploaded any resources for this subject yet.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <div className="text-5xl mb-4">📖</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">Select a Subject Above</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                  Choose a subject from the selection above to view available resources.
                </p>
              </div>
            )}
          </div>
        );
      case 'questions':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6">My Questions & Answers</h2>

            {questions.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <div className="text-5xl mb-4">❓</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Questions Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                  Ask questions to your teachers from the Subjects section.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {questions.map(question => (
                  <div key={question._id} className={`bg-white p-6 rounded-lg shadow ${!question.isReadByStudent && question.status === 'answered' ? 'border-l-4 border-green-500' : ''}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className="text-lg font-semibold">{question.subject?.name}</h3>
                          <span className={`px-2 py-1 text-xs rounded ${
                            question.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                          }`}>
                            {question.status === 'pending' ? 'Pending Answer' : 'Answered'}
                          </span>
                          {!question.isReadByStudent && question.status === 'answered' && (
                            <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-800">
                              New Answer
                            </span>
                          )}
                        </div>
                        <p className="text-gray-700 mb-3">{question.question}</p>
                        <p className="text-sm text-gray-500">
                          Asked to {question.teacher?.name} • {new Date(question.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {!question.isReadByStudent && question.status === 'answered' && (
                        <button
                          onClick={() => markQuestionAsRead(question._id)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          Mark as Read
                        </button>
                      )}
                    </div>

                    {question.status === 'answered' && (
                      <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-400">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="font-semibold text-green-800">Teacher's Answer:</span>
                          <span className="text-sm text-green-600">
                            {new Date(question.answeredAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-green-700">{question.answer}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      case 'grades':
        return (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-3xl font-heading font-bold text-gray-800">My Grades</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Subject</label>
                <select
                  value={selectedSubjectFilter?._id || ''}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    setSelectedSubjectFilter(selectedId ? subjects.find(s => s._id === selectedId) : null);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {subjects.map(subject => (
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
                  <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                    <div className="text-5xl mb-4">📊</div>
                    <h3 className="text-xl font-bold text-gray-600 mb-2">
                      {selectedSubjectFilter ? `No Grades for ${selectedSubjectFilter.name}` : 'No Grades Yet'}
                    </h3>
                    <p className="text-gray-500 text-sm max-w-xs mx-auto">
                      {selectedSubjectFilter
                        ? `Your teachers haven't graded any assignments for ${selectedSubjectFilter.name} yet.`
                        : 'Your teachers haven\'t graded any of your assignments yet.'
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
                      {gradedAssignments.map(assignment => {
                        const submission = getSubmissionStatus(assignment);
                        return (
                          <div key={assignment._id} className="border rounded-lg p-4 bg-gray-50">
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex-1">
                                <h4 className="font-semibold text-lg">{assignment.title}</h4>
                                <p className="text-gray-600 text-sm mb-2">{assignment.description}</p>
                                <div className="text-sm text-gray-500 space-y-1">
                                  <p><strong>Teacher:</strong> {assignment.teacher?.name || 'N/A'}</p>
                                  <p><strong>Submitted:</strong> {new Date(submission.submittedAt).toLocaleDateString()}</p>
                                  <p><strong>Graded:</strong> {new Date(submission.gradedAt).toLocaleDateString()}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-3xl font-bold text-green-600">{submission.grade}/100</div>
                                <div className="text-sm text-gray-500">Grade</div>
                              </div>
                            </div>

                            {submission.feedback && (
                              <div className="bg-blue-50 p-3 rounded-lg border-l-4 border-blue-400">
                                <h5 className="font-semibold text-blue-800 mb-1">Teacher's Feedback:</h5>
                                <p className="text-blue-700">{submission.feedback}</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Subject Average */}
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-gray-700">Subject Average:</span>
                        <span className="text-xl font-bold text-blue-600">
                          {(gradedAssignments.reduce((sum, assignment) => {
                            const submission = getSubmissionStatus(assignment);
                            return sum + parseInt(submission.grade || 0);
                          }, 0) / gradedAssignments.length).toFixed(1)}/100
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
                      gradedAssignments.reduce((acc, assignment) => {
                        const subjectName = assignment.subject?.name || 'Unknown Subject';
                        if (!acc[subjectName]) {
                          acc[subjectName] = [];
                        }
                        acc[subjectName].push(assignment);
                        return acc;
                      }, {})
                    ).map(([subjectName, subjectAssignments]) => (
                      <div key={subjectName} className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-xl font-bold text-gray-800 mb-4">{subjectName}</h3>
                        <div className="space-y-3">
                          {subjectAssignments.map(assignment => {
                            const submission = getSubmissionStatus(assignment);
                            return (
                              <div key={assignment._id} className="border rounded-lg p-4 bg-gray-50">
                                <div className="flex justify-between items-start mb-3">
                                  <div className="flex-1">
                                    <h4 className="font-semibold text-lg">{assignment.title}</h4>
                                    <p className="text-gray-600 text-sm mb-2">{assignment.description}</p>
                                    <div className="text-sm text-gray-500 space-y-1">
                                      <p><strong>Teacher:</strong> {assignment.teacher?.name || 'N/A'}</p>
                                      <p><strong>Submitted:</strong> {new Date(submission.submittedAt).toLocaleDateString()}</p>
                                      <p><strong>Graded:</strong> {new Date(submission.gradedAt).toLocaleDateString()}</p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-3xl font-bold text-green-600">{submission.grade}/100</div>
                                    <div className="text-sm text-gray-500">Grade</div>
                                  </div>
                                </div>

                                {submission.feedback && (
                                  <div className="bg-blue-50 p-3 rounded-lg border-l-4 border-blue-400">
                                    <h5 className="font-semibold text-blue-800 mb-1">Teacher's Feedback:</h5>
                                    <p className="text-blue-700">{submission.feedback}</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Subject Average */}
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="flex justify-between items-center">
                            <span className="font-semibold text-gray-700">Subject Average:</span>
                            <span className="text-xl font-bold text-blue-600">
                              {(subjectAssignments.reduce((sum, assignment) => {
                                const submission = getSubmissionStatus(assignment);
                                return sum + parseInt(submission.grade || 0);
                              }, 0) / subjectAssignments.length).toFixed(1)}/100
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
        );
      case 'attendance':
        return (
          <div className="space-y-8">
            <h2 className="text-3xl font-heading font-bold text-gray-800">My Attendance</h2>
            <StudentAttendanceView />
          </div>
        );
      case 'settings':
        return <Settings />;
      default:
        return <div>Section not found</div>;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 flex" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23e0f2fe" fill-opacity="0.1"%3E%3Ccircle cx="30" cy="30" r="4"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }}>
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
            <p className="text-sm text-gray-500">Class: {user.class || 'Not assigned'} | Roll: {user.rollNumber || 'Not assigned'}</p>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-4">
          <nav className="space-y-3">
            <button
              onClick={() => setActiveSection('dashboard')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'dashboard' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📊 Dashboard
            </button>
            <button
              onClick={() => setActiveSection('assignments')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'assignments' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📝 Assignments
            </button>
            <button
              onClick={() => setActiveSection('subjects')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'subjects' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📚 Subjects
            </button>
            <button
              onClick={() => setActiveSection('routine')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'routine' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📅 Routine
            </button>
            <button
              onClick={() => setActiveSection('messages')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'messages' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              💬 Messages
            </button>
            <button
              onClick={() => setActiveSection('resources')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'resources' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📚 Resources
            </button>
            <button
              onClick={() => setActiveSection('attendance')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'attendance'
                  ? 'bg-green-100 text-green-700 shadow-lg'
                  : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📊 Attendance
            </button>
            <button
              onClick={() => setActiveSection('questions')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'questions' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              ❓ My Questions
            </button>
            <button
              onClick={() => setActiveSection('grades')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'grades' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📊 My Grades
            </button>
            <button
              onClick={() => setActiveSection('exams')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'exams' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📝 Exam Schedules
            </button>
            <button
              onClick={() => setActiveSection('settings')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'settings' ? 'bg-green-100 text-green-700 shadow-lg' : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              ⚙️ Settings
            </button>
            <button
              onClick={handleLogout}
              className="menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 hover:bg-red-100 text-red-600 hover:shadow-md"
            >
              🚪 Logout
            </button>
          </nav>
        </div>
      </div>

      {/* Right Column - 75% */}
      <div className="w-3/4">
        {/* Top Section */}
        <div className="p-6 flex justify-between items-center">
          <div className="flex items-center">
            <img
              src="/src/assets/school-logo.png"
              alt="School Logo"
              className="max-h-16 mr-4"
            />
          </div>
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
    </div>
  );
};

export default StudentPortal;