import { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import Settings from './Settings';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Bar, Line, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { ResponsiveBar } from '@nivo/bar';
import { ResponsiveLine } from '@nivo/line';
import { ResponsivePie } from '@nivo/pie';
import Slider from 'react-slick';
import { motion } from 'framer-motion';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';

gsap.registerPlugin(ScrollTrigger);

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

import AttendanceManagement from './AttendanceManagement';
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
  const [selectedDayDate, setSelectedDayDate] = useState(new Date());
  const [scheduleDate, setScheduleDate] = useState(new Date());
  const [scheduleRoutines, setScheduleRoutines] = useState([]);
  const [upcomingRoutines, setUpcomingRoutines] = useState([]);
  const [resources, setResources] = useState([]);
  const [showResourceModal, setShowResourceModal] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answerModal, setAnswerModal] = useState({ isOpen: false, question: null });
  const [answerForm, setAnswerForm] = useState('');
  const [totalStudents, setTotalStudents] = useState(0);

  // Question filters
  const [selectedClassFilter, setSelectedClassFilter] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('');
  const [resourceForm, setResourceForm] = useState({
    title: '',
    description: '',
    type: 'pdf',
    subject: '',
    classLevel: '',
    linkUrl: '',
    file: null
  });
  const [isDragOver, setIsDragOver] = useState(false);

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
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [showSubmissionsModal, setShowSubmissionsModal] = useState(false);

  // Chart data states
  const [assignmentChartData, setAssignmentChartData] = useState(null);
  const [attendanceChartData, setAttendanceChartData] = useState(null);
  const [studentPerformanceData, setStudentPerformanceData] = useState(null);

  const fetchAssignments = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/assignments', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setAssignments(response.data);
    } catch (error) {
      console.error('Error fetching assignments:', error);
    }
  };

  useEffect(() => {
    if (!user || (!user._id && !user.id)) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Check cache first (only for less critical data)
        const cacheKey = `teacher_dashboard_${user._id || user.id}`;
        const cached = localStorage.getItem(cacheKey);
        const cacheTime = localStorage.getItem(`${cacheKey}_time`);
        const now = Date.now();
        const cacheExpiry = 30 * 1000; // 30 seconds for frequently changing data

        let useCache = false;
        if (cached && cacheTime && (now - parseInt(cacheTime)) < cacheExpiry) {
          useCache = true;
        }

        if (useCache) {
          const cachedData = JSON.parse(cached);
          // Only use cache for notices and holidays, not for dynamic data
          setNotices(cachedData.notices || []);
          setHolidays(cachedData.holidays || []);
        }

        const today = new Date();
        const dayOfWeek = today.getDay();
        let schedDate = new Date(today);
        if (dayOfWeek === 5 || dayOfWeek === 6) { // Friday or Saturday
          schedDate.setDate(today.getDate() + 1);
        }
        setScheduleDate(schedDate);
        setSelectedDate(schedDate); // Auto-select today's date for attendance
        setSelectedDayDate(today); // Auto-select today's date for calendar

        // Auto-fetch today's routines for immediate display
        const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
        try {
          const response = await axios.get(
            `http://localhost:5000/api/routines/by-teacher/${user._id || user.id}/date/${todayStr}`,
            {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
              }
            }
          );
          setSelectedDayRoutines(response.data);
        } catch (error) {
          console.error('Error fetching today\'s routines:', error);
          setSelectedDayRoutines([]);
        }
        const scheduleDateStr = schedDate.getFullYear() + '-' + String(schedDate.getMonth() + 1).padStart(2, '0') + '-' + String(schedDate.getDate()).padStart(2, '0');

        // Get tomorrow's date for upcoming routines
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.getFullYear() + '-' + String(tomorrow.getMonth() + 1).padStart(2, '0') + '-' + String(tomorrow.getDate()).padStart(2, '0');

        const [classesRes, assignmentsRes, noticesRes, holidaysRes, scheduleRoutinesRes, upcomingRoutinesRes] = await Promise.all([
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
          axios.get(`http://localhost:5000/api/routines/by-teacher/${user._id || user.id}/date/${tomorrowStr}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }).catch(() => ({ data: [] })) // Handle case where no routines for tomorrow
        ]);

        // Get unique class levels from teacher's assignments
        const teacherClassLevels = [...new Set(classesRes.data.flatMap(cls =>
          cls.teacherAssignments?.filter(ta => String(ta.teacher._id) === String(user._id || user.id))
            .map(() => cls.level) || []
        ))];

        // Filter classes based on teacher's assigned class levels
        const filteredClasses = classesRes.data.filter(cls => teacherClassLevels.includes(cls.level));

        // Calculate total students for teacher (from Student model, not class.students)
        const totalStudents = await classes.reduce(async (sumPromise, cls) => {
          const sum = await sumPromise;
          const hasTeacherAssignment = cls.teacherAssignments?.some(ta =>
            String(ta.teacher._id) === String(user._id || user.id)
          );
          if (hasTeacherAssignment) {
            // Count actual students from Student model for this class
            try {
              const response = await axios.get(`http://localhost:5000/api/students?class=${cls.level}&section=${cls.section}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
              });
              return sum + response.data.length;
            } catch (error) {
              console.error('Error fetching students for class:', cls.level, error);
              return sum;
            }
          }
          return sum;
        }, Promise.resolve(0));

        setClasses(filteredClasses);
        setAssignments(assignmentsRes.data);
        setNotices(noticesRes.data);
        setHolidays(holidaysRes.data);
        setScheduleRoutines(scheduleRoutinesRes.data || []);
        setUpcomingRoutines(upcomingRoutinesRes.data || []);

        // Store total students count for dashboard
        setTotalStudents(totalStudents);

        // Cache only less critical data
        const dataToCache = {
          notices: noticesRes.data,
          holidays: holidaysRes.data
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

  // GSAP animations
  useEffect(() => {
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
      ease: 'power2.out'
    });
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Resource management functions
  const fetchResources = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/resources/teacher', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setResources(response.data);
    } catch (error) {
      console.error('Error fetching resources:', error);
    }
  };

  const handleCreateResource = () => {
    // Get assigned subjects for this teacher
    const assignedSubjects = [];
    classes.forEach(cls => {
      cls.teacherAssignments?.forEach(ta => {
        if (String(ta.teacher._id) === String(user._id || user.id)) {
          assignedSubjects.push({
            subject: ta.subject,
            class: cls
          });
        }
      });
    });

    setResourceForm({
      title: '',
      description: '',
      type: 'pdf',
      subject: '',
      classLevel: '',
      linkUrl: '',
      file: null,
      assignedSubjects
    });
    setEditingResource(null);
    setShowResourceModal(true);
  };

  const handleEditResource = (resource) => {
    // Get assigned subjects for this teacher
    const assignedSubjects = [];
    classes.forEach(cls => {
      cls.teacherAssignments?.forEach(ta => {
        if (String(ta.teacher._id) === String(user._id || user.id)) {
          assignedSubjects.push({
            subject: ta.subject,
            class: cls
          });
        }
      });
    });

    setResourceForm({
      title: resource.title,
      description: resource.description || '',
      type: resource.type,
      subject: resource.subject._id,
      classLevel: resource.classLevel,
      linkUrl: resource.linkUrl || '',
      file: null,
      assignedSubjects
    });
    setEditingResource(resource);
    setShowResourceModal(true);
  };

  const handleDeleteResource = async (resourceId) => {
    if (!window.confirm('Are you sure you want to delete this resource?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/resources/${resourceId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      setResources(resources.filter(resource => resource._id !== resourceId));
      alert('Resource deleted successfully!');
    } catch (error) {
      console.error('Error deleting resource:', error);
      alert('Failed to delete resource');
    }
  };

  const handleSubmitResource = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();
      formData.append('title', resourceForm.title);
      formData.append('description', resourceForm.description);
      formData.append('type', resourceForm.type);
      formData.append('subject', resourceForm.subject);
      formData.append('classLevel', resourceForm.classLevel);

      if (resourceForm.type === 'link') {
        formData.append('linkUrl', resourceForm.linkUrl);
      } else if (resourceForm.file) {
        formData.append('file', resourceForm.file);
      }

      let response;
      if (editingResource) {
        response = await axios.put(
          `http://localhost:5000/api/resources/${editingResource._id}`,
          formData,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );
      } else {
        response = await axios.post(
          'http://localhost:5000/api/resources',
          formData,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );
      }

      if (editingResource) {
        setResources(resources.map(resource =>
          resource._id === editingResource._id ? response.data : resource
        ));
      } else {
        setResources([...resources, response.data]);
      }

      setShowResourceModal(false);
      alert(editingResource ? 'Resource updated successfully!' : 'Resource created successfully!');
    } catch (error) {
      console.error('Error saving resource:', error);
      alert('Failed to save resource: ' + (error.response?.data?.error || error.message));
    }
  };

  // Load resources and questions when component mounts
  useEffect(() => {
    if (user && classes.length > 0) {
      fetchResources();
      fetchQuestions();
      calculateChartData();
    }
  }, [user, classes, assignments]);

  // Calculate chart data
  const calculateChartData = () => {
    // Assignment status chart data
    const assignmentStatusCounts = assignments.reduce((acc, assignment) => {
      acc[assignment.status] = (acc[assignment.status] || 0) + 1;
      return acc;
    }, {});

    setAssignmentChartData({
      labels: Object.keys(assignmentStatusCounts),
      datasets: [{
        label: 'Assignments',
        data: Object.values(assignmentStatusCounts),
        backgroundColor: ['#3B82F6', '#10B981', '#F59E0B'],
        borderColor: ['#2563EB', '#059669', '#D97706'],
        borderWidth: 1,
      }],
    });

    // Student performance data (mock data for now - would need actual grades)
    const performanceData = [
      { subject: 'Math', average: 85 },
      { subject: 'English', average: 78 },
      { subject: 'Science', average: 92 },
      { subject: 'History', average: 88 },
    ];

    setStudentPerformanceData(performanceData);

    // Attendance data (mock data - would need actual attendance records)
    const attendanceData = [
      { month: 'Jan', present: 95, absent: 5 },
      { month: 'Feb', present: 92, absent: 8 },
      { month: 'Mar', present: 98, absent: 2 },
      { month: 'Apr', present: 96, absent: 4 },
      { month: 'May', present: 94, absent: 6 },
    ];

    setAttendanceChartData(attendanceData);
  };

  // Fetch questions for this teacher
  const fetchQuestions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/questions', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setQuestions(response.data);
    } catch (error) {
      console.error('Error fetching questions:', error);
    }
  };

  // Answer a question
  const answerQuestion = async (question) => {
    try {
      await axios.put(`http://localhost:5000/api/questions/${question._id}/answer`, {
        answer: answerForm
      }, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      alert('Answer sent successfully!');
      setAnswerModal({ isOpen: false, question: null });
      setAnswerForm('');

      // Refresh questions
      fetchQuestions();
    } catch (error) {
      console.error('Error answering question:', error);
      alert('Failed to send answer. Please try again.');
    }
  };

  // Drag and drop handlers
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
      const file = files[0];
      // Check file type
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (allowedTypes.includes(file.type)) {
        setResourceForm({...resourceForm, file: file});
      } else {
        alert('Invalid file type. Only PDF, JPG, PNG, DOC, and DOCX files are allowed.');
      }
    }
  };

  // Assignment management functions
  const handleCreateAssignment = () => {
    // Get assigned subjects for this teacher
    const assignedSubjects = [];
    classes.forEach(cls => {
      cls.teacherAssignments?.forEach(ta => {
        if (String(ta.teacher._id) === String(user._id || user.id)) {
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
        if (String(ta.teacher._id) === String(user._id || user.id)) {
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
        teacher: user._id || user.id,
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

  const handleViewSubmissions = (assignment) => {
    setSelectedAssignment(assignment);
    setShowSubmissionsModal(true);
  };

  const handleGradeSubmission = async (assignmentId, submissionId, grade, feedback) => {
    try {
      await axios.put(
        `http://localhost:5000/api/assignments/${assignmentId}/submissions/${submissionId}/grade`,
        { grade, feedback },
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      // Update the selectedAssignment locally for immediate UI update
      setSelectedAssignment(prev => {
        if (!prev) return prev;
        const updated = { ...prev };
        const submission = updated.submissions?.find(s => s._id === submissionId);
        if (submission) {
          submission.grade = grade;
          submission.feedback = feedback;
          submission.status = 'graded';
          submission.gradedAt = new Date();
        }
        return updated;
      });

      // Refresh assignments to get updated submission data
      const response = await axios.get('http://localhost:5000/api/assignments', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setAssignments(response.data);

      alert('Submission graded successfully!');
    } catch (error) {
      console.error('Error grading submission:', error);
      alert('Failed to grade submission');
    }
  };

  // Access control
  if (!user || user.role !== 'Teacher') {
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
   <div className="space-y-8">
     {/* Welcome Section */}
     <div className="bg-gradient-to-r from-blue-100 to-purple-100 p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
       <h2 className="text-3xl font-heading font-bold text-gray-800 mb-4">
         Welcome back, {user.name}!
       </h2>
       <p className="text-gray-600 font-sans text-lg">
         You have {classes.length} classes and {assignments.length} assignments
       </p>
     </div>

     {/* Stats Cards */}
     <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
       <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center teacher-card">
         <h3 className="text-xl font-heading font-semibold text-gray-800 mb-4">Total Classes</h3>
         <p className="text-4xl font-heading font-bold text-blue-600">{classes.length}</p>
       </div>
       <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center teacher-card">
         <h3 className="text-xl font-heading font-semibold text-gray-800 mb-4">Total Assignments</h3>
         <p className="text-4xl font-heading font-bold text-green-600">{assignments.length}</p>
       </div>
       <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center teacher-card">
         <h3 className="text-xl font-heading font-semibold text-gray-800 mb-4">Total Students</h3>
         <p className="text-4xl font-heading font-bold text-purple-600">
           {totalStudents}
         </p>
       </div>
     </div>

     {/* Interactive Charts */}
     <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
       {/* Assignment Status Chart */}
       <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
         <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">Assignment Status Overview</h3>
         {assignmentChartData ? (
           <div className="h-96 w-full">
             <Pie
               data={assignmentChartData}
               options={{
                 responsive: true,
                 maintainAspectRatio: false,
                 plugins: {
                   legend: {
                     position: 'bottom',
                   },
                   tooltip: {
                     callbacks: {
                       label: function(context) {
                         return `${context.label}: ${context.parsed} assignments`;
                       }
                     }
                   }
                 }
               }}
             />
           </div>
         ) : (
           <div className="h-96 flex items-center justify-center">
             <p className="text-gray-500">Loading chart data...</p>
           </div>
         )}
       </div>

       {/* Student Performance Chart */}
       <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
         <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">Average Performance by Subject</h3>
         {studentPerformanceData ? (
           <div className="h-96 w-full">
             <ResponsiveBar
               data={studentPerformanceData.map(item => ({
                 subject: item.subject,
                 average: item.average
               }))}
               keys={['average']}
               indexBy="subject"
               margin={{ top: 20, right: 80, bottom: 60, left: 60 }}
               padding={0.3}
               valueScale={{ type: 'linear', min: 0, max: 100 }}
               indexScale={{ type: 'band', round: true }}
               colors={{ scheme: 'paired' }}
               borderColor={{
                 from: 'color',
                 modifiers: [['darker', 1.6]]
               }}
               axisTop={null}
               axisRight={null}
               axisBottom={{
                 tickSize: 5,
                 tickPadding: 5,
                 tickRotation: 0,
                 legend: 'Subject',
                 legendPosition: 'middle',
                 legendOffset: 40
               }}
               axisLeft={{
                 tickSize: 5,
                 tickPadding: 5,
                 tickRotation: 0,
                 legend: 'Average Score (%)',
                 legendPosition: 'middle',
                 legendOffset: -50
               }}
               labelSkipWidth={12}
               labelSkipHeight={12}
               labelTextColor={{
                 from: 'color',
                 modifiers: [['darker', 1.6]]
               }}
               animate={true}
               motionConfig={{
                 mass: 1,
                 tension: 120,
                 friction: 14,
                 clamp: false,
                 precision: 0.01,
                 velocity: 0
               }}
             />
           </div>
         ) : (
           <div className="h-96 flex items-center justify-center">
             <p className="text-gray-500">Loading chart data...</p>
           </div>
         )}
       </div>
     </div>

     {/* Attendance Trend Chart */}
     <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
       <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">Monthly Attendance Trends</h3>
       {attendanceChartData ? (
         <div className="h-96 w-full">
           <ResponsiveLine
             data={[
               {
                 id: 'Present',
                 color: '#10B981',
                 data: attendanceChartData.map(item => ({
                   x: item.month,
                   y: item.present
                 }))
               },
               {
                 id: 'Absent',
                 color: '#EF4444',
                 data: attendanceChartData.map(item => ({
                   x: item.month,
                   y: item.absent
                 }))
               }
             ]}
             margin={{ top: 20, right: 110, bottom: 60, left: 60 }}
             xScale={{ type: 'point' }}
             yScale={{
               type: 'linear',
               min: 0,
               max: 100,
               stacked: false,
               reverse: false
             }}
             yFormat=" >-.2f"
             axisTop={null}
             axisRight={null}
             axisBottom={{
               orient: 'bottom',
               tickSize: 5,
               tickPadding: 5,
               tickRotation: 0,
               legend: 'Month',
               legendOffset: 40,
               legendPosition: 'middle'
             }}
             axisLeft={{
               orient: 'left',
               tickSize: 5,
               tickPadding: 5,
               tickRotation: 0,
               legend: 'Percentage (%)',
               legendOffset: -50,
               legendPosition: 'middle'
             }}
             pointSize={8}
             pointColor={{ theme: 'background' }}
             pointBorderWidth={2}
             pointBorderColor={{ from: 'serieColor' }}
             pointLabelYOffset={-12}
             useMesh={true}
             enableGridX={true}
             enableGridY={true}
             legends={[
               {
                 anchor: 'bottom-right',
                 direction: 'column',
                 justify: false,
                 translateX: 100,
                 translateY: 0,
                 itemsSpacing: 0,
                 itemDirection: 'left-to-right',
                 itemWidth: 80,
                 itemHeight: 20,
                 itemOpacity: 0.75,
                 symbolSize: 12,
                 symbolShape: 'circle',
                 symbolBorderColor: 'rgba(0, 0, 0, .5)',
                 effects: [
                   {
                     on: 'hover',
                     style: {
                       itemBackground: 'rgba(0, 0, 0, .03)',
                       itemOpacity: 1
                     }
                   }
                 ]
               }
             ]}
             animate={true}
             motionConfig={{
               mass: 1,
               tension: 120,
               friction: 14,
               clamp: false,
               precision: 0.01,
               velocity: 0
             }}
           />
         </div>
       ) : (
         <div className="h-96 flex items-center justify-center">
           <p className="text-gray-500">Loading chart data...</p>
         </div>
       )}
     </div>

     {/* Schedule */}
     <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
       <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">
         Schedule for {scheduleDate.toLocaleDateString('en-US', {
           weekday: 'long',
           year: 'numeric',
           month: 'long',
           day: 'numeric'
         })}
       </h3>
        {scheduleRoutines.length > 0 ? (
          <div className="grid grid-cols-3 gap-6">
            {scheduleRoutines.map(routine => (
              <div key={routine._id} className="bg-white/60 backdrop-blur-sm p-4 rounded-2xl shadow-lg border border-white/20 teacher-card">
                <div className="flex items-start space-x-4">
                  <span className="text-xl">📚</span>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-800">Subject: {routine.subject?.name || 'N/A'}</p>
                    <p className="text-gray-600">Period: {routine.period} ({routine.startTime} - {routine.endTime})</p>
                    <p className="text-sm text-gray-500">Class: {routine.classLevel}</p>
                    <p className="text-sm text-gray-500">Room: {routine.room}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No classes scheduled for this day</p>
        )}
      </div>

      {/* Recent Assignments - Interactive Carousel */}
      <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
        <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">Recent Assignments</h3>
        {assignments.length > 0 ? (
          <div className="relative">
            <Slider
              dots={true}
              infinite={assignments.length > 1}
              speed={500}
              slidesToShow={Math.min(assignments.length, 2)}
              slidesToScroll={1}
              autoplay={assignments.length > 1}
              autoplaySpeed={4000}
              pauseOnHover={true}
              responsive={[
                {
                  breakpoint: 768,
                  settings: {
                    slidesToShow: 1,
                    slidesToScroll: 1
                  }
                }
              ]}
              customPaging={() => (
                <div className="w-2 h-2 bg-blue-300 rounded-full hover:bg-blue-500 transition-colors"></div>
              )}
            >
              {assignments.slice(0, 6).map((assignment, index) => (
                <motion.div
                  key={assignment._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="px-2"
                >
                  <div className="border-l-4 border-green-500 pl-6 bg-gradient-to-r from-green-50 to-transparent rounded-r-2xl p-4 hover:shadow-lg transition-shadow cursor-pointer">
                    <h4 className="font-semibold text-gray-800 mb-2">{assignment.title}</h4>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {assignment.description?.substring(0, 120)}...
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span>Class: {assignment.class?.name || 'N/A'}</span>
                        <span>Due: {new Date(assignment.dueDate).toLocaleDateString()}</span>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        assignment.status === 'published'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {assignment.status}
                      </span>
                    </div>
                    {assignment.submissions && (
                      <div className="mt-2 text-sm text-blue-600">
                        {assignment.submissions.length} submission{assignment.submissions.length !== 1 ? 's' : ''}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </Slider>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">📝</div>
            <p className="text-gray-500">No assignments available</p>
            <p className="text-gray-400 text-sm mt-1">Create your first assignment to get started</p>
          </div>
        )}
      </div>

     {/* Recent Notices - Interactive Cards */}
     <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
       <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">Recent Notices</h3>
       {notices.length > 0 ? (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
           {notices.slice(0, 6).map((notice, index) => (
             <motion.div
               key={notice._id}
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               transition={{
                 delay: index * 0.1,
                 type: "spring",
                 stiffness: 100
               }}
               whileHover={{
                 scale: 1.05,
                 transition: { duration: 0.2 }
               }}
               className="border-l-4 border-blue-500 pl-4 bg-gradient-to-r from-blue-50 to-transparent rounded-r-2xl p-4 hover:shadow-lg transition-all cursor-pointer group"
             >
               <div className="flex items-start justify-between mb-2">
                 <h4 className="font-semibold text-gray-800 font-heading text-base group-hover:text-blue-700 transition-colors line-clamp-1">
                   {notice.title}
                 </h4>
                 <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                   {new Date(notice.createdAt).toLocaleDateString()}
                 </span>
               </div>
               <p className="text-gray-600 text-sm font-sans line-clamp-3 leading-relaxed">
                 {notice.content?.substring(0, 120)}...
               </p>
               <div className="mt-3 flex items-center text-xs text-blue-600 font-medium">
                 <span>📢</span>
                 <span className="ml-1">School Notice</span>
               </div>
             </motion.div>
           ))}
         </div>
       ) : (
         <div className="text-center py-8">
           <div className="text-4xl mb-4">📢</div>
           <p className="text-gray-500 font-sans">No notices available</p>
           <p className="text-gray-400 text-sm mt-1">New notices will appear here</p>
         </div>
       )}
     </div>

     {/* Upcoming Holidays - Interactive Timeline */}
     <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
       <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">Upcoming Holidays</h3>
       {holidays.length > 0 ? (
         <div className="relative">
           {/* Timeline line */}
           <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-green-300"></div>

           <div className="space-y-6">
             {holidays
               .filter(holiday => new Date(holiday.startDate) >= new Date())
               .slice(0, 5)
               .map((holiday, index) => (
                 <motion.div
                   key={holiday._id}
                   initial={{ opacity: 0, x: -20 }}
                   animate={{ opacity: 1, x: 0 }}
                   transition={{
                     delay: index * 0.15,
                     type: "spring",
                     stiffness: 100
                   }}
                   className="relative flex items-start space-x-4"
                 >
                   {/* Timeline dot */}
                   <div className="relative z-10 flex-shrink-0">
                     <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                       <span className="text-white text-lg">🏖️</span>
                     </div>
                   </div>

                   {/* Holiday content */}
                   <motion.div
                     whileHover={{ scale: 1.02 }}
                     className="flex-1 bg-gradient-to-r from-green-50 to-transparent rounded-2xl p-4 border border-green-200 hover:shadow-lg transition-all cursor-pointer"
                   >
                     <div className="flex items-start justify-between mb-2">
                       <h4 className="font-semibold text-gray-800 font-heading text-lg">
                         {holiday.title}
                       </h4>
                       <div className="text-right">
                         <div className="text-sm font-medium text-green-700">
                           {new Date(holiday.startDate).toLocaleDateString('en-US', {
                             month: 'short',
                             day: 'numeric'
                           })}
                         </div>
                         <div className="text-xs text-gray-500">
                           {new Date(holiday.startDate).toLocaleDateString('en-US', {
                             weekday: 'short'
                           })}
                         </div>
                       </div>
                     </div>

                     <p className="text-gray-600 text-sm font-sans mb-2">
                       {new Date(holiday.startDate).toLocaleDateString('en-US', {
                         weekday: 'long',
                         year: 'numeric',
                         month: 'long',
                         day: 'numeric'
                       })}
                       {holiday.endDate && new Date(holiday.startDate).toDateString() !== new Date(holiday.endDate).toDateString() && (
                         <span className="text-green-600 font-medium">
                           {' '}to {new Date(holiday.endDate).toLocaleDateString('en-US', {
                             weekday: 'long',
                             year: 'numeric',
                             month: 'long',
                             day: 'numeric'
                           })}
                         </span>
                       )}
                     </p>

                     {holiday.description && (
                       <p className="text-gray-500 text-xs font-sans bg-green-100 px-3 py-1 rounded-full inline-block">
                         {holiday.description}
                       </p>
                     )}

                     {/* Days until holiday */}
                     <div className="mt-2 text-xs text-green-600 font-medium">
                       {Math.ceil((new Date(holiday.startDate) - new Date()) / (1000 * 60 * 60 * 24))} days away
                     </div>
                   </motion.div>
                 </motion.div>
               ))}
           </div>
         </div>
       ) : (
         <div className="text-center py-8">
           <div className="text-4xl mb-4">🏖️</div>
           <p className="text-gray-500 font-sans">No upcoming holidays</p>
           <p className="text-gray-400 text-sm mt-1">Holiday schedule will appear here</p>
         </div>
       )}
     </div>

      
    </div>
  );

  const renderClassSection = () => {
    // Get assigned subjects and classes for this teacher
    const assignedSubjects = [];
    const classStats = {};

    classes.forEach(cls => {
      cls.teacherAssignments?.forEach(ta => {
        if (String(ta.teacher._id) === String(user._id || user.id)) {
          assignedSubjects.push({
            subject: ta.subject,
            class: cls,
            assignment: ta
          });

          // Calculate class statistics
          const classKey = `${cls.level}-${cls.section}`;
          if (!classStats[classKey]) {
            classStats[classKey] = {
              class: cls,
              subjects: [],
              studentCount: cls.students?.length || 0,
              assignments: assignments.filter(a => a.class?._id === cls._id).length
            };
          }
          classStats[classKey].subjects.push(ta.subject);
        }
      });
    });

    const classStatsArray = Object.values(classStats);

    return (
      <div className="space-y-8">
        {/* Header with Quick Stats */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <h2 className="text-3xl font-heading font-bold text-gray-800 mb-2">My Classes</h2>
            <p className="text-gray-600 font-sans">
              Managing {classStatsArray.length} classes with {assignedSubjects.length} subject assignments
            </p>
          </div>

          {/* Quick Stats Cards */}
          <div className="flex gap-4">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-2xl shadow-lg">
              <div className="text-2xl font-bold">{classStatsArray.length}</div>
              <div className="text-sm opacity-90">Classes</div>
            </div>
            <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-4 rounded-2xl shadow-lg">
              <div className="text-2xl font-bold">{assignedSubjects.length}</div>
              <div className="text-sm opacity-90">Subjects</div>
            </div>
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-4 rounded-2xl shadow-lg">
              <div className="text-2xl font-bold">
                {totalStudents}
              </div>
              <div className="text-sm opacity-90">Students</div>
            </div>
          </div>
        </div>

        {/* Class Overview Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {classStatsArray.map((classStat, index) => (
            <motion.div
              key={`${classStat.class.level}-${classStat.class.section}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white/90 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 hover:shadow-3xl transition-all duration-300 teacher-card group"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-heading font-bold text-gray-800 mb-1">
                    Class {classStat.class.level}
                  </h3>
                  <p className="text-gray-600 font-sans text-sm">Section {classStat.class.section}</p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center text-white font-bold">
                  {classStat.class.level}
                </div>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Students</span>
                  <span className="font-semibold text-blue-600">{classStat.studentCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">My Subjects</span>
                  <span className="font-semibold text-green-600">{classStat.subjects.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Assignments</span>
                  <span className="font-semibold text-purple-600">{classStat.assignments}</span>
                </div>
              </div>

              {/* Subject Pills */}
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">Teaching:</p>
                <div className="flex flex-wrap gap-2">
                  {classStat.subjects.slice(0, 3).map((subject, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-medium"
                    >
                      {subject.name}
                    </span>
                  ))}
                  {classStat.subjects.length > 3 && (
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                      +{classStat.subjects.length - 3} more
                    </span>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveSection('assignments')}
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white text-sm py-2 px-3 rounded-xl transition-colors"
                >
                  📝 Assignments
                </button>
                <button
                  onClick={() => setActiveSection('attendance')}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white text-sm py-2 px-3 rounded-xl transition-colors"
                >
                  📊 Attendance
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Subject Details Grid */}
        <div className="bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-heading font-bold text-gray-800">Subject Assignments</h3>
            <div className="text-sm text-gray-600">
              {assignedSubjects.length} active assignments
            </div>
          </div>

          {assignedSubjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {assignedSubjects.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-gradient-to-br from-white to-blue-50 p-6 rounded-2xl shadow-lg border border-blue-100 hover:shadow-xl transition-all duration-300 group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h4 className="font-bold text-lg text-blue-700 font-heading mb-1">
                        {item.subject.name}
                      </h4>
                      <p className="text-gray-600 font-sans text-sm">
                        Class {item.class.level} - Section {item.class.section}
                      </p>
                    </div>
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-sm">
                      {item.subject.name.charAt(0)}
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Students:</span>
                      <span className="font-semibold text-blue-600">
                        {totalStudents}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Assignments:</span>
                      <span className="font-semibold text-green-600">
                        {assignments.filter(a =>
                          a.subject === item.subject._id &&
                          a.class === item.class._id
                        ).length}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setActiveSection('assignments');
                        // Could add filtering logic here
                      }}
                      className="flex-1 bg-blue-500 hover:bg-blue-600 text-white text-sm py-2 px-3 rounded-lg transition-colors"
                    >
                      📝 Create
                    </button>
                    <button
                      onClick={() => setActiveSection('resources')}
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white text-sm py-2 px-3 rounded-lg transition-colors"
                    >
                      📚 Resources
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📚</div>
              <h3 className="text-xl font-heading font-bold text-gray-600 mb-2">
                No Subject Assignments
              </h3>
              <p className="text-gray-500 text-sm max-w-md mx-auto">
                You haven't been assigned to teach any subjects yet. Contact your administrator for class assignments.
              </p>
            </div>
          )}
        </div>

        {/* Upcoming Classes Timeline */}
        <div className="bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-heading font-bold text-gray-800">Tomorrow's Schedule</h3>
            <button
              onClick={() => setActiveSection('schedule')}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              View Full Schedule →
            </button>
          </div>

          {upcomingRoutines.length > 0 ? (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-400 to-purple-400"></div>

              <div className="space-y-4">
                {upcomingRoutines.slice(0, 5).map((routine, index) => (
                  <motion.div
                    key={routine._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="relative flex items-start space-x-6"
                  >
                    {/* Timeline dot */}
                    <div className="relative z-10 flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center shadow-lg">
                        <span className="text-white text-sm font-bold">
                          {routine.period || index + 1}
                        </span>
                      </div>
                    </div>

                    {/* Class content */}
                    <div className="flex-1 bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-2xl border border-blue-100 hover:shadow-lg transition-all duration-300">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-bold text-gray-800 mb-1">
                            {routine.subject?.name || 'Unknown Subject'}
                          </h4>
                          <p className="text-gray-600 text-sm mb-2">
                            Class {routine.classLevel} • Room {routine.room}
                          </p>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <span>🕐 {routine.startTime} - {routine.endTime}</span>
                            <span>👥 {routine.classLevel ? `Class ${routine.classLevel}` : 'TBD'}</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setActiveSection('attendance')}
                            className="bg-green-500 hover:bg-green-600 text-white text-xs py-1 px-3 rounded-lg transition-colors"
                          >
                            Mark Attendance
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {upcomingRoutines.length > 5 && (
                <div className="text-center mt-6">
                  <button
                    onClick={() => setActiveSection('schedule')}
                    className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-3 rounded-2xl hover:shadow-lg transition-all duration-300"
                  >
                    View All {upcomingRoutines.length} Classes
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📅</div>
              <h3 className="text-xl font-heading font-bold text-gray-600 mb-2">
                No Classes Tomorrow
              </h3>
              <p className="text-gray-500 text-sm max-w-md mx-auto">
                Enjoy your day off! Check back later for your upcoming schedule.
              </p>
            </div>
          )}
        </div>

        {/* Quick Actions Panel */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 rounded-3xl shadow-2xl text-white">
          <h3 className="text-2xl font-heading font-bold mb-6">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={() => setActiveSection('assignments')}
              className="bg-white/20 hover:bg-white/30 p-4 rounded-2xl transition-all duration-300 text-left group"
            >
              <div className="text-2xl mb-2">📝</div>
              <div className="font-semibold">Create Assignment</div>
              <div className="text-sm opacity-80">Assign homework & tasks</div>
            </button>

            <button
              onClick={() => setActiveSection('attendance')}
              className="bg-white/20 hover:bg-white/30 p-4 rounded-2xl transition-all duration-300 text-left group"
            >
              <div className="text-2xl mb-2">📊</div>
              <div className="font-semibold">Mark Attendance</div>
              <div className="text-sm opacity-80">Track student presence</div>
            </button>

            <button
              onClick={() => setActiveSection('resources')}
              className="bg-white/20 hover:bg-white/30 p-4 rounded-2xl transition-all duration-300 text-left group"
            >
              <div className="text-2xl mb-2">📚</div>
              <div className="font-semibold">Share Resources</div>
              <div className="text-sm opacity-80">Upload study materials</div>
            </button>

            <button
              onClick={() => setActiveSection('questions')}
              className="bg-white/20 hover:bg-white/30 p-4 rounded-2xl transition-all duration-300 text-left group"
            >
              <div className="text-2xl mb-2">❓</div>
              <div className="font-semibold">Answer Questions</div>
              <div className="text-sm opacity-80">Help your students</div>
            </button>
          </div>
        </div>
      </div>
    );
  };
  
  // Questions Section Component
  const QuestionsSection = ({
    questions,
    selectedClassFilter,
    selectedSubjectFilter,
    setSelectedClassFilter,
    setSelectedSubjectFilter,
    answerModal,
    setAnswerModal,
    answerForm,
    setAnswerForm,
    answerQuestion
  }) => {
    // Get unique classes and subjects for filters
    const uniqueClasses = [...new Set(questions.map(q => q.class?.level))].filter(Boolean);
    const uniqueSubjects = [...new Set(questions.map(q => q.subject?.name))].filter(Boolean);

    // Filter questions based on selected filters
    const filteredQuestions = questions.filter(question => {
      const classMatch = !selectedClassFilter || question.class?.level === selectedClassFilter;
      const subjectMatch = !selectedSubjectFilter || question.subject?.name === selectedSubjectFilter;
      return classMatch && subjectMatch;
    });

    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-heading font-bold text-gray-800">Student Questions</h2>
          <div className="flex space-x-4">
            <button
              onClick={() => {
                setSelectedClassFilter('');
                setSelectedSubjectFilter('');
              }}
              className="bg-gray-600 text-white px-4 py-2 rounded-2xl hover:bg-gray-700 transition-colors font-sans"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/20 teacher-card">
          <h3 className="text-lg font-heading font-semibold text-gray-800 mb-4">Filter Questions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Class</label>
              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Classes</option>
                {uniqueClasses.map(classLevel => (
                  <option key={classLevel} value={classLevel}>
                    Class {classLevel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Subject</label>
              <select
                value={selectedSubjectFilter}
                onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Subjects</option>
                {uniqueSubjects.map(subjectName => (
                  <option key={subjectName} value={subjectName}>
                    {subjectName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {(selectedClassFilter || selectedSubjectFilter) && (
            <div className="mt-4 text-sm text-gray-600">
              Showing {filteredQuestions.length} of {questions.length} questions
              {selectedClassFilter && ` in Class ${selectedClassFilter}`}
              {selectedSubjectFilter && ` for ${selectedSubjectFilter}`}
            </div>
          )}
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-3xl border-2 border-dashed border-gray-300 teacher-card">
            <div className="text-5xl mb-4">❓</div>
            <h3 className="text-xl font-heading font-bold text-gray-600 mb-2">
              {questions.length === 0 ? 'No Questions Yet' : 'No Questions Match Filters'}
            </h3>
            <p className="text-gray-500 text-sm max-w-xs mx-auto font-sans">
              {questions.length === 0
                ? 'Students haven\'t asked any questions yet.'
                : 'Try adjusting your filters to see more questions.'
              }
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredQuestions.map(question => (
              <div key={question._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/20 teacher-card">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h3 className="text-lg font-semibold">{question.subject?.name}</h3>
                      <span className={`px-2 py-1 text-xs rounded ${
                        question.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {question.status === 'pending' ? 'Pending Answer' : 'Answered'}
                      </span>
                      <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-800">
                        Class {question.class?.level}
                      </span>
                    </div>
                    <p className="text-gray-700 mb-3">{question.question}</p>
                    <p className="text-sm text-gray-500">
                      Asked by {question.student?.name} • {new Date(question.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {question.status === 'pending' && (
                    <button
                      onClick={() => {
                        setAnswerModal({ isOpen: true, question });
                        setAnswerForm('');
                      }}
                      className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition duration-200"
                    >
                      Answer
                    </button>
                  )}
                </div>

                {question.status === 'answered' && (
                  <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-400">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="font-semibold text-green-800">Your Answer:</span>
                      <span className="text-sm text-green-600">
                        {new Date(question.answeredAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-green-700">{question.answer}</p>
                  </div>
                )}
              </div>
            ))}

            {/* Answer Modal */}
            {answerModal.isOpen && answerModal.question && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg max-w-2xl w-full">
                  <div className="p-6">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-bold text-gray-800">
                        Answer Question: {answerModal.question.subject?.name}
                      </h3>
                      <button
                        onClick={() => setAnswerModal({ isOpen: false, question: null })}
                        className="text-gray-500 hover:text-gray-700 text-xl"
                      >
                        ×
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-800 mb-2">Student's Question:</h4>
                        <p className="text-gray-700">{answerModal.question.question}</p>
                        <p className="text-sm text-gray-500 mt-2">
                          Asked by {answerModal.question.student?.name} • {new Date(answerModal.question.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Your Answer
                        </label>
                        <textarea
                          value={answerForm}
                          onChange={(e) => setAnswerForm(e.target.value)}
                          placeholder="Type your answer here..."
                          rows={6}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div className="flex justify-end space-x-3">
                        <button
                          onClick={() => setAnswerModal({ isOpen: false, question: null })}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition duration-200"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => answerQuestion(answerModal.question)}
                          disabled={!answerForm.trim()}
                          className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Send Answer
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // Grade Submission Form Component
  const GradeSubmissionForm = ({ onGrade }) => {
    const [grade, setGrade] = useState('');
    const [feedback, setFeedback] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
  
    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!grade || grade < 0 || grade > 100) {
        alert('Please enter a valid grade between 0 and 100');
        return;
      }
  
      setIsSubmitting(true);
      try {
        await onGrade(grade, feedback);
        setGrade('');
        setFeedback('');
      } catch (error) {
        console.error('Error grading submission:', error);
      } finally {
        setIsSubmitting(false);
      }
    };
  
    return (
      <form onSubmit={handleSubmit} className="bg-gray-50 p-4 rounded-lg">
        <h5 className="font-semibold text-gray-800 mb-3">Grade Submission</h5>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Grade (0-100) *
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Feedback
            </label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Optional feedback for the student..."
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Grading...' : 'Submit Grade'}
          </button>
        </div>
      </form>
    );
  };

  const renderAssignments = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-heading font-bold text-gray-800">My Assignments</h2>
        <div className="flex space-x-4">
          <button
            onClick={fetchAssignments}
            className="bg-gray-600 text-white px-6 py-3 rounded-2xl hover:bg-gray-700 transition-colors font-sans"
          >
            🔄 Refresh
          </button>
          <button
            onClick={handleCreateAssignment}
            className="bg-blue-600 text-white px-6 py-3 rounded-2xl hover:bg-blue-700 transition-colors font-sans"
          >
            + Create Assignment
          </button>
        </div>
      </div>

      {assignments.length > 0 ? (
        <div className="space-y-6">
          {assignments.map(assignment => (
            <div key={assignment._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/20 teacher-card">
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
                    onClick={() => handleViewSubmissions(assignment)}
                    className="text-green-600 hover:text-green-800 px-3 py-1 rounded cursor-pointer"
                  >
                    View Submissions
                  </button>
                  <button
                    onClick={() => handleEditAssignment(assignment)}
                    className="text-blue-600 hover:text-blue-800 px-3 py-1 rounded cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteAssignment(assignment._id)}
                    className="text-red-600 hover:text-red-800 px-3 py-1 rounded cursor-pointer"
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

    </div>
  );

  const renderResources = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-heading font-bold text-gray-800">My Resources</h2>
        <button
          onClick={handleCreateResource}
          className="bg-blue-600 text-white px-6 py-3 rounded-2xl hover:bg-blue-700 transition-colors font-sans"
        >
          + Add Resource
        </button>
      </div>

      {resources.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {resources.map(resource => (
            <div key={resource._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/20 hover:shadow-3xl transition duration-300 teacher-card">
              <div className="mb-4">
                <h3 className="text-xl font-bold text-gray-800 mb-2">{resource.title}</h3>
                {resource.description && (
                  <p className="text-gray-600 text-sm mb-2">{resource.description}</p>
                )}
                <div className="text-sm text-gray-500 space-y-1">
                  <p><strong>Subject:</strong> {resource.subject.name}</p>
                  <p><strong>Class:</strong> {resource.classLevel}</p>
                  <p><strong>Type:</strong> {resource.type}</p>
                  <p><strong>Uploaded:</strong> {new Date(resource.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="space-y-2">
                {resource.type === 'link' ? (
                  <a
                    href={resource.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors inline-block text-center"
                  >
                    🔗 Open Link
                  </a>
                ) : (
                  <a
                    href={`http://localhost:5000${resource.fileUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors inline-block text-center"
                  >
                    📁 View File
                  </a>
                )}
                <button
                  onClick={() => handleEditResource(resource)}
                  className="w-full bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors"
                >
                  ✏️ Edit
                </button>
                <button
                  onClick={() => handleDeleteResource(resource._id)}
                  className="w-full bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors"
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
          <div className="text-5xl mb-4">📚</div>
          <h3 className="text-xl font-bold text-gray-600 mb-2">No Resources Yet</h3>
          <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
            Upload study materials, documents, and links for your students.
          </p>
          <button
            onClick={handleCreateResource}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200"
          >
            Add First Resource
          </button>
        </div>
      )}

      {/* Resource Modal */}
      {showResourceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">
                  {editingResource ? 'Edit Resource' : 'Add New Resource'}
                </h3>
                <button
                  onClick={() => setShowResourceModal(false)}
                  className="text-gray-500 hover:text-gray-700 text-xl"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmitResource} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={resourceForm.title}
                    onChange={(e) => setResourceForm({...resourceForm, title: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={resourceForm.description}
                    onChange={(e) => setResourceForm({...resourceForm, description: e.target.value})}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Class Level *
                    </label>
                    <select
                      value={resourceForm.classLevel}
                      onChange={(e) => setResourceForm({...resourceForm, classLevel: e.target.value, subject: ''})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Class Level</option>
                      {[...new Set(resourceForm.assignedSubjects?.map(item => item.class.level))].map(level => (
                        <option key={level} value={level}>
                          Class {level}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Subject *
                    </label>
                    <select
                      value={resourceForm.subject}
                      onChange={(e) => setResourceForm({...resourceForm, subject: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                      disabled={!resourceForm.classLevel}
                    >
                      <option value="">Select Subject</option>
                      {resourceForm.assignedSubjects
                        ?.filter(item => item.class.level === resourceForm.classLevel)
                        .map((item, index) => (
                          <option key={index} value={item.subject._id}>
                            {item.subject.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type *
                  </label>
                  <select
                    value={resourceForm.type}
                    onChange={(e) => setResourceForm({...resourceForm, type: e.target.value, file: null, linkUrl: ''})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="pdf">PDF Document</option>
                    <option value="image">Image</option>
                    <option value="document">Word Document</option>
                    <option value="link">External Link</option>
                    <option value="video">Video Link</option>
                  </select>
                </div>

                {resourceForm.type === 'link' || resourceForm.type === 'video' ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      URL *
                    </label>
                    <input
                      type="url"
                      value={resourceForm.linkUrl}
                      onChange={(e) => setResourceForm({...resourceForm, linkUrl: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="https://example.com"
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      File *
                    </label>
                    <div
                      className={`w-full h-48 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors ${
                        isDragOver
                          ? 'border-blue-500 bg-blue-50'
                          : resourceForm.file
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => document.getElementById('file-input').click()}
                    >
                      <div className="text-center">
                        <div className="text-4xl mb-2">
                          {resourceForm.file ? '📎' : '📎'}
                        </div>
                        <p className="text-gray-600 mb-1">
                          {resourceForm.file
                            ? `Selected: ${resourceForm.file.name}`
                            : 'Click to select or drag and drop file here'
                          }
                        </p>
                        <p className="text-sm text-gray-500">
                          {resourceForm.type === 'pdf' && 'PDF files only'}
                          {resourceForm.type === 'image' && 'JPG, PNG, GIF files only'}
                          {resourceForm.type === 'document' && 'DOC, DOCX files only'}
                        </p>
                      </div>
                    </div>
                    <input
                      id="file-input"
                      type="file"
                      accept={resourceForm.type === 'pdf' ? '.pdf' :
                             resourceForm.type === 'image' ? '.jpg,.jpeg,.png,.gif' :
                             resourceForm.type === 'document' ? '.doc,.docx' : '*'}
                      onChange={(e) => setResourceForm({...resourceForm, file: e.target.files[0]})}
                      className="hidden"
                      required={!editingResource}
                    />
                    {editingResource && (
                      <p className="text-sm text-gray-500 mt-1">
                        Leave empty to keep current file
                      </p>
                    )}
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowResourceModal(false)}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    {editingResource ? 'Update Resource' : 'Add Resource'}
                  </button>
                </div>
              </form>
            </div>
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
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-heading font-bold text-gray-800">My Schedule</h2>
        </div>

        {/* Legend */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl border border-white/20 p-6 teacher-card">
          <h3 className="text-xl font-heading font-semibold mb-4">Calendar Legend</h3>
          <div className="flex flex-wrap gap-6 text-sm font-sans">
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
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => handleMonthChange(-1)}
            className="px-6 py-3 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 font-sans"
          >
            ← Previous
          </button>
          <h3 className="text-2xl font-heading font-bold text-gray-800">
            {monthNames[currentMonth]} {currentYear}
          </h3>
          <button
            onClick={() => handleMonthChange(1)}
            className="px-6 py-3 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 font-sans"
          >
            Next →
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl border border-white/20 p-8 teacher-card">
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
              const isSelected = selectedDayDate && date.toDateString() === selectedDayDate.toDateString();

              let dayClass = 'h-12 rounded-lg border hover:bg-blue-50 hover:cursor-pointer transition-colors ';
              if (isSelected) {
                dayClass += 'bg-purple-200 border-purple-400 ';
              } else if (isToday) {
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
          <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
            <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">
              Schedule for {selectedDayDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </h3>

            <div className="grid grid-cols-3 gap-6">
              {selectedDayRoutines.map(routine => (
                <div key={routine._id} className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-2xl border border-white/30 teacher-card">
                  <div className="flex items-start space-x-4">
                    <span className="text-2xl">📚</span>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">Subject: {routine.subject?.name || 'N/A'}</p>
                      <p className="text-gray-600">Period: {routine.period} ({routine.startTime} - {routine.endTime})</p>
                      <p className="text-sm text-gray-500">Class: {routine.classLevel}</p>
                      <p className="text-sm text-gray-500">Room: {routine.room}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Attendance Section - Only show when a day is clicked */}
        {selectedDayDate && !selectedHoliday && (
          <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
            <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">
              Mark Attendance for {selectedDayDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </h3>

            <AttendanceManagement selectedDate={selectedDayDate} />
          </div>
        )}

        {/* Selected Holiday */}
        {selectedHoliday && (
          <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
            <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">
              Holiday on {selectedDayDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </h3>

            <div className="space-y-4">
              <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 teacher-card">
                <h4 className="font-semibold text-gray-800 font-heading text-lg">{selectedHoliday.title}</h4>
                <p className="text-gray-600 mt-2 font-sans">{selectedHoliday.description}</p>
                <p className="text-sm text-gray-500 mt-3 font-sans">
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
          <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card text-center">
            <p className="text-gray-500 font-sans text-lg">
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
      case 'resources':
        return renderResources();
      case 'attendance':
        return (
          <div className="space-y-8">
            <h2 className="text-3xl font-heading font-bold text-gray-800">Attendance Management</h2>
            <AttendanceManagement />
          </div>
        );
      case 'analytics':
        return (
          <div className="space-y-8">
            <h2 className="text-3xl font-heading font-bold text-gray-800">Analytics Dashboard</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Assignment Status Chart */}
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
                <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">Assignment Status Overview</h3>
                {assignmentChartData ? (
                  <div className="h-80">
                    <Pie
                      data={assignmentChartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            position: 'bottom',
                          },
                          tooltip: {
                            callbacks: {
                              label: function(context) {
                                return `${context.label}: ${context.parsed} assignments`;
                              }
                            }
                          }
                        }
                      }}
                    />
                  </div>
                ) : (
                  <div className="h-80 flex items-center justify-center">
                    <p className="text-gray-500">Loading chart data...</p>
                  </div>
                )}
              </div>

              {/* Student Performance Chart */}
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
                <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">Average Performance by Subject</h3>
                {studentPerformanceData ? (
                  <div className="h-96">
                    <ResponsiveBar
                      data={studentPerformanceData.map(item => ({
                        subject: item.subject,
                        average: item.average
                      }))}
                      keys={['average']}
                      indexBy="subject"
                      margin={{ top: 20, right: 80, bottom: 60, left: 60 }}
                      padding={0.3}
                      valueScale={{ type: 'linear', min: 0, max: 100 }}
                      indexScale={{ type: 'band', round: true }}
                      colors={{ scheme: 'paired' }}
                      borderColor={{
                        from: 'color',
                        modifiers: [['darker', 1.6]]
                      }}
                      axisTop={null}
                      axisRight={null}
                      axisBottom={{
                        tickSize: 5,
                        tickPadding: 5,
                        tickRotation: 0,
                        legend: 'Subject',
                        legendPosition: 'middle',
                        legendOffset: 40
                      }}
                      axisLeft={{
                        tickSize: 5,
                        tickPadding: 5,
                        tickRotation: 0,
                        legend: 'Average Score (%)',
                        legendPosition: 'middle',
                        legendOffset: -50
                      }}
                      labelSkipWidth={12}
                      labelSkipHeight={12}
                      labelTextColor={{
                        from: 'color',
                        modifiers: [['darker', 1.6]]
                      }}
                      animate={true}
                      motionConfig={{
                        mass: 1,
                        tension: 120,
                        friction: 14,
                        clamp: false,
                        precision: 0.01,
                        velocity: 0
                      }}
                    />
                  </div>
                ) : (
                  <div className="h-96 flex items-center justify-center">
                    <p className="text-gray-500">Loading chart data...</p>
                  </div>
                )}
              </div>
            </div>

            {/* Attendance Trend Chart */}
            <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 teacher-card">
              <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6">Monthly Attendance Trends</h3>
              {attendanceChartData ? (
                <div className="h-96">
                  <ResponsiveLine
                    data={[
                      {
                        id: 'Present',
                        color: '#10B981',
                        data: attendanceChartData.map(item => ({
                          x: item.month,
                          y: item.present
                        }))
                      },
                      {
                        id: 'Absent',
                        color: '#EF4444',
                        data: attendanceChartData.map(item => ({
                          x: item.month,
                          y: item.absent
                        }))
                      }
                    ]}
                    margin={{ top: 20, right: 110, bottom: 60, left: 60 }}
                    xScale={{ type: 'point' }}
                    yScale={{
                      type: 'linear',
                      min: 0,
                      max: 100,
                      stacked: false,
                      reverse: false
                    }}
                    yFormat=" >-.2f"
                    axisTop={null}
                    axisRight={null}
                    axisBottom={{
                      orient: 'bottom',
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                      legend: 'Month',
                      legendOffset: 40,
                      legendPosition: 'middle'
                    }}
                    axisLeft={{
                      orient: 'left',
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                      legend: 'Percentage (%)',
                      legendOffset: -50,
                      legendPosition: 'middle'
                    }}
                    pointSize={8}
                    pointColor={{ theme: 'background' }}
                    pointBorderWidth={2}
                    pointBorderColor={{ from: 'serieColor' }}
                    pointLabelYOffset={-12}
                    useMesh={true}
                    enableGridX={true}
                    enableGridY={true}
                    legends={[
                      {
                        anchor: 'bottom-right',
                        direction: 'column',
                        justify: false,
                        translateX: 100,
                        translateY: 0,
                        itemsSpacing: 0,
                        itemDirection: 'left-to-right',
                        itemWidth: 80,
                        itemHeight: 20,
                        itemOpacity: 0.75,
                        symbolSize: 12,
                        symbolShape: 'circle',
                        symbolBorderColor: 'rgba(0, 0, 0, .5)',
                        effects: [
                          {
                            on: 'hover',
                            style: {
                              itemBackground: 'rgba(0, 0, 0, .03)',
                              itemOpacity: 1
                            }
                          }
                        ]
                      }
                    ]}
                    animate={true}
                    motionConfig={{
                      mass: 1,
                      tension: 120,
                      friction: 14,
                      clamp: false,
                      precision: 0.01,
                      velocity: 0
                    }}
                  />
                </div>
              ) : (
                <div className="h-96 flex items-center justify-center">
                  <p className="text-gray-500">Loading chart data...</p>
                </div>
              )}
            </div>
          </div>
        );
      case 'questions':
        return <QuestionsSection
          questions={questions}
          selectedClassFilter={selectedClassFilter}
          selectedSubjectFilter={selectedSubjectFilter}
          setSelectedClassFilter={setSelectedClassFilter}
          setSelectedSubjectFilter={setSelectedSubjectFilter}
          answerModal={answerModal}
          setAnswerModal={setAnswerModal}
          answerForm={answerForm}
          setAnswerForm={setAnswerForm}
          answerQuestion={answerQuestion}
        />;
      case 'settings':
        return <Settings />;
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg">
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
          <div className="space-y-3">
            <button
              onClick={() => setActiveSection('dashboard')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'dashboard'
                  ? 'bg-blue-100 text-blue-700 shadow-lg'
                  : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📊 Dashboard
            </button>
            <button
              onClick={() => setActiveSection('class-section')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'class-section'
                  ? 'bg-blue-100 text-blue-700 shadow-lg'
                  : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📚 Class Section
            </button>
            <button
              onClick={() => setActiveSection('assignments')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'assignments'
                  ? 'bg-blue-100 text-blue-700 shadow-lg'
                  : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📝 Assignments
            </button>
            <button
              onClick={() => setActiveSection('schedule')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'schedule'
                  ? 'bg-blue-100 text-blue-700 shadow-lg'
                  : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📅 Schedule
            </button>
            <button
              onClick={() => setActiveSection('analytics')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'analytics'
                  ? 'bg-blue-100 text-blue-700 shadow-lg'
                  : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📊 Analytics
            </button>
            <button
              onClick={() => setActiveSection('resources')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'resources'
                  ? 'bg-blue-100 text-blue-700 shadow-lg'
                  : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              📚 Resources
            </button>
            <button
              onClick={() => setActiveSection('questions')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'questions'
                  ? 'bg-blue-100 text-blue-700 shadow-lg'
                  : 'hover:bg-gray-100 hover:shadow-md'
              }`}
            >
              ❓ Student Questions
            </button>
            <button
              onClick={() => setActiveSection('settings')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'settings'
                  ? 'bg-blue-100 text-blue-700 shadow-lg'
                  : 'hover:bg-gray-100 hover:shadow-md'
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
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8">
        {/* Top Section */}
        <div className="flex justify-between items-center mb-8">
          <img
            src="/src/assets/school-logo.png"
            alt="School Logo"
            className="max-h-8"
          />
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

        {renderContent()}
      </div>

      {/* Global Modals */}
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
                    Class *
                  </label>
                  <select
                    value={assignmentForm.classId}
                    onChange={(e) => setAssignmentForm({...assignmentForm, classId: e.target.value, subject: ''})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Class</option>
                    {[...new Set(assignmentForm.assignedSubjects?.map(item => item.class._id))].map(classId => {
                      const classItem = assignmentForm.assignedSubjects.find(item => item.class._id === classId);
                      return (
                        <option key={classId} value={classId}>
                          Class {classItem.class.level} - Section {classItem.class.section}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject *
                  </label>
                  <select
                    value={assignmentForm.subject}
                    onChange={(e) => setAssignmentForm({...assignmentForm, subject: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    disabled={!assignmentForm.classId}
                  >
                    <option value="">Select Subject</option>
                    {assignmentForm.assignedSubjects
                      ?.filter(item => item.class._id === assignmentForm.classId)
                      .map((item, index) => (
                        <option key={index} value={item.subject._id}>
                          {item.subject.name}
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

      {/* Submissions Modal */}
      {showSubmissionsModal && selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">
                  Submissions for: {selectedAssignment.title}
                </h3>
                <button
                  onClick={() => setShowSubmissionsModal(false)}
                  className="text-gray-500 hover:text-gray-700 text-xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                {selectedAssignment.submissions && selectedAssignment.submissions.length > 0 ? (
                  selectedAssignment.submissions.map(submission => (
                    <div key={submission._id} className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 teacher-card">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-4 mb-2">
                            <h4 className="font-semibold text-gray-800">
                              {submission.student?.name || 'Unknown Student'}
                            </h4>
                            <span className={`px-2 py-1 text-xs rounded ${
                              submission.status === 'graded'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {submission.status === 'graded' ? 'Graded' : 'Pending Grade'}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">
                            Submitted: {new Date(submission.submittedAt).toLocaleDateString()}
                          </p>
                          {submission.fileUrl && (
                            <a
                              href={`http://localhost:5000${submission.fileUrl}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 text-sm underline"
                            >
                              📁 View Submitted File
                            </a>
                          )}
                        </div>

                        {submission.status !== 'graded' && (
                          <GradeSubmissionForm
                            onGrade={(grade, feedback) => handleGradeSubmission(selectedAssignment._id, submission._id, grade, feedback)}
                          />
                        )}
                      </div>

                      {submission.status === 'graded' && (
                        <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-400">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="font-semibold text-green-800">Grade:</span>
                            <span className="text-lg font-bold text-green-600">{submission.grade}/100</span>
                          </div>
                          {submission.feedback && (
                            <div>
                              <span className="font-semibold text-green-800">Feedback:</span>
                              <p className="text-green-700 mt-1 inline"> {submission.feedback}</p>
                            </div>
                          )}
                          <p className="text-sm text-green-600 mt-2">
                            Graded on: {new Date(submission.gradedAt).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No submissions yet for this assignment.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherPortal;