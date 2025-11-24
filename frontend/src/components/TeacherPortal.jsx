import { useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import Settings from './Settings';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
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
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import AttendanceManagement from './AttendanceManagement';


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
  const [classStudentCounts, setClassStudentCounts] = useState({});

  // Question filters
  const [selectedClassFilter, setSelectedClassFilter] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('');

  // Resource filters
  const [resourceSubjectFilter, setResourceSubjectFilter] = useState('');
  const [resourceClassFilter, setResourceClassFilter] = useState('');
  const [resourceTypeFilter, setResourceTypeFilter] = useState('');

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

  // Course management state
   const [courses, setCourses] = useState([]);
   const [showCourseModal, setShowCourseModal] = useState(false);
   const [editingCourse, setEditingCourse] = useState(null);
   const [courseForm, setCourseForm] = useState({
     title: '',
     description: '',
     subject: '',
     class: '',
     price: '',
     thumbnail: null,
     videos: [],
     resources: [],
     quizzes: [],
     certificateTemplate: {
       design: 'classic',
       customText: '',
       includeFields: {
         studentName: true,
         class: true,
         teacherName: true,
         subject: true,
         completionDate: true,
         grade: true
       }
     },
     tags: [],
     difficulty: 'beginner',
     estimatedDuration: '',
     prerequisites: []
   });

   // File upload states
   const [thumbnailFile, setThumbnailFile] = useState(null);
   const [isDragOverThumbnail, setIsDragOverThumbnail] = useState(false);
   const [dragOverVideoIndex, setDragOverVideoIndex] = useState(null);
   const [dragOverResourceIndex, setDragOverResourceIndex] = useState(null);
   const [fileErrors, setFileErrors] = useState({});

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

  const fetchCourses = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/courses', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setCourses(response.data);
    } catch (error) {
      console.error('Error fetching courses:', error);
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

        // Filter classes where teacher is assigned to specific classes
        const filteredClasses = classesRes.data.filter(cls =>
          cls.teacherAssignments?.some(ta => String(ta.teacher._id || ta.teacher) === String(user._id || user.id))
        );

        // Calculate total students for teacher (from Student model, not class.students)
        const totalStudents = await filteredClasses.reduce(async (sumPromise, cls) => {
          const sum = await sumPromise;
          // Count actual students from Student model for this class
          try {
            const response = await axios.get(`http://localhost:5000/api/students?class=${cls.level}&section=${cls.section}`, {
              headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            return sum + response.data.length;
          } catch (error) {
            console.error('Error fetching students for class:', cls.level, cls.section, error);
            return sum;
          }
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
      gsap.fromTo('.teacher-card',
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
    }
  }, [user, loading, error]);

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


  // Fetch student counts for each class
  const fetchClassStudentCounts = useCallback(async () => {
    const counts = {};
    await Promise.all(classes.map(async (cls) => {
      try {
        const response = await axios.get(`http://localhost:5000/api/students?class=${cls.level}&section=${cls.section}`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        counts[`${cls.level}-${cls.section}`] = response.data.length;
      } catch (error) {
        console.error('Error fetching students for class:', cls.level, error);
        counts[`${cls.level}-${cls.section}`] = 0;
      }
    }));
    setClassStudentCounts(counts);
  }, [classes]);

  // Calculate chart data
  const calculateChartData = useCallback(() => {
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
  }, [assignments]);

  // Load resources, questions, and courses when component mounts
  useEffect(() => {
    if (user && classes.length > 0) {
      fetchResources();
      fetchQuestions();
      fetchCourses();
      calculateChartData();
      fetchClassStudentCounts();
    }
  }, [user, classes, assignments, calculateChartData, fetchClassStudentCounts]);

  // File validation functions
  const validateVideoFile = (file) => {
    const maxSize = 500 * 1024 * 1024; // 500MB
    const allowedTypes = ['video/mp4', 'video/avi', 'video/quicktime', 'video/x-msvideo'];

    if (!allowedTypes.includes(file.type)) {
      return 'Invalid file type. Only MP4, AVI, and MOV files are allowed.';
    }
    if (file.size > maxSize) {
      return 'File size too large. Maximum size is 500MB.';
    }
    return null;
  };

  const validateResourceFile = (file) => {
    const maxSize = 50 * 1024 * 1024; // 50MB
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    if (!allowedTypes.includes(file.type)) {
      return 'Invalid file type. Only PDF, DOC, DOCX, PPT, PPTX, XLS, and XLSX files are allowed.';
    }
    if (file.size > maxSize) {
      return 'File size too large. Maximum size is 50MB.';
    }
    return null;
  };


  // URL validation functions
  const isValidVideoUrl = (url) => {
    if (!url || typeof url !== 'string') return false;

    try {
      const urlObj = new URL(url);

      // YouTube patterns
      const youtubeRegex = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\\s]{11})/;
      if (youtubeRegex.test(url)) return true;

      // Vimeo patterns
      const vimeoRegex = /(?:vimeo\.com\/)(?:.*#|.*\/videos\/|.*\/|channels\/.*\/|groups\/.*\/videos\/|album\/.*\/video\/|video\/)?([0-9]+)(?:$|\/|\?)/;
      if (vimeoRegex.test(url)) return true;

      // Dailymotion patterns
      const dailymotionRegex = /(?:dailymotion\.com\/(?:video|hub)\/|dai\.ly\/)([a-zA-Z0-9]+)/;
      if (dailymotionRegex.test(url)) return true;

      // Direct video file URLs
      const videoExtensions = ['.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv', '.wmv'];
      const pathname = urlObj.pathname.toLowerCase();
      if (videoExtensions.some(ext => pathname.endsWith(ext))) return true;

      return false;
    } catch {
      return false;
    }
  };

  const getVideoPlatform = (url) => {
    if (!url || typeof url !== 'string') return 'Unknown';

    try {
      const urlObj = new URL(url);

      if (url.includes('youtube.com') || url.includes('youtu.be')) {
        return 'YouTube';
      } else if (url.includes('vimeo.com')) {
        return 'Vimeo';
      } else if (url.includes('dailymotion.com') || url.includes('dai.ly')) {
        return 'Dailymotion';
      } else {
        // Check for direct video files
        const videoExtensions = ['.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv', '.wmv'];
        const pathname = urlObj.pathname.toLowerCase();
        if (videoExtensions.some(ext => pathname.endsWith(ext))) {
          return 'Direct Video';
        }
      }

      return 'Unknown';
    } catch {
      return 'Unknown';
    }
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

  const handleSubmitCourse = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();
      formData.append('title', courseForm.title);
      formData.append('description', courseForm.description);
      formData.append('subject', courseForm.subject);
      formData.append('class', courseForm.class);
      formData.append('price', courseForm.price);
      formData.append('difficulty', courseForm.difficulty);
      formData.append('estimatedDuration', courseForm.estimatedDuration);
      formData.append('certificateTemplate', JSON.stringify(courseForm.certificateTemplate));
      formData.append('tags', JSON.stringify(courseForm.tags));
      formData.append('prerequisites', JSON.stringify(courseForm.prerequisites));

      // Handle thumbnail upload
      if (thumbnailFile) {
        formData.append('thumbnail', thumbnailFile);
      }

      // Handle video uploads and data
      const videosData = courseForm.videos.map((video, index) => ({
        title: video.title,
        description: video.description,
        duration: video.duration,
        order: video.order || index + 1
      }));
      formData.append('videos', JSON.stringify(videosData));

      // Add video files
      courseForm.videos.forEach((video, index) => {
        if (video.file) {
          formData.append(`videoFiles`, video.file);
          formData.append(`videoFileIndices`, index.toString());
        }
      });

      // Handle resource uploads and data
      const resourcesData = courseForm.resources.map((resource, index) => ({
        title: resource.title,
        description: resource.description,
        order: resource.order || index + 1
      }));
      formData.append('resources', JSON.stringify(resourcesData));

      // Add resource files
      courseForm.resources.forEach((resource, index) => {
        if (resource.file) {
          formData.append(`resourceFiles`, resource.file);
          formData.append(`resourceFileIndices`, index.toString());
        }
      });

      // Handle quizzes
      formData.append('quizzes', JSON.stringify(courseForm.quizzes));

      let response;
      if (editingCourse) {
        response = await axios.put(
          `http://localhost:5000/api/courses/${editingCourse._id}`,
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
          'http://localhost:5000/api/courses',
          formData,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );
      }

      if (editingCourse) {
        setCourses(courses.map(course =>
          course._id === editingCourse._id ? response.data : course
        ));
      } else {
        setCourses([...courses, response.data]);
      }

      setShowCourseModal(false);
      setEditingCourse(null);
      setThumbnailFile(null);
      setCourseForm({
        title: '',
        description: '',
        subject: '',
        class: '',
        price: '',
        videos: [],
        resources: [],
        quizzes: [],
        certificateTemplate: {
          design: 'classic',
          customText: '',
          includeFields: {
            studentName: true,
            class: true,
            teacherName: true,
            subject: true,
            completionDate: true,
            grade: true
          }
        },
        tags: [],
        difficulty: 'beginner',
        estimatedDuration: '',
        prerequisites: []
      });
      alert(editingCourse ? 'Course updated successfully!' : 'Course created successfully!');
    } catch (error) {
      console.error('Error saving course:', error);
      const errorMessage = error.response?.data?.error || error.message;
      const errorDetails = error.response?.data?.details;
      
      if (error.response?.status === 400 && error.response?.data?.error?.includes('subject you teach')) {
        alert(`Course Creation Failed: ${errorMessage}\n\nThis usually means:\n1. The selected subject is not assigned to you\n2. Your administrator needs to assign you to this subject\n\nDetails: ${errorDetails || 'Contact your administrator for subject assignments'}`);
      } else {
        alert('Failed to save course: ' + errorMessage);
      }
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course? This action cannot be undone.')) return;

    try {
      await axios.delete(`http://localhost:5000/api/courses/${courseId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      setCourses(courses.filter(course => course._id !== courseId));
      alert('Course deleted successfully!');
    } catch (error) {
      console.error('Error deleting course:', error);
      alert('Failed to delete course');
    }
  };
  const handleTogglePublish = async (course) => {
    try {
      const newPublishedStatus = !course.isPublished;

      const response = await axios.put(
        `http://localhost:5000/api/courses/${course._id}/publish`,
        { isPublished: newPublishedStatus },
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }
      );

      setCourses(courses.map(c =>
        c._id === course._id ? response.data : c
      ));

      alert(`Course ${newPublishedStatus ? 'published' : 'unpublished'} successfully!`);
    } catch (error) {
      console.error('Error toggling publish status:', error);
      alert('Failed to update course status: ' + (error.response?.data?.error || error.message));
    }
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
      <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="relative z-10">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <span className="text-3xl">👨‍🏫</span>
            </div>
            <div>
              <h2 className="text-4xl font-bold mb-2">Hello, {user.name}!</h2>
              <p className="text-blue-100 text-lg">Welcome back to your teaching dashboard</p>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
            <p className="text-white/90 italic text-lg font-medium">
              "The best teachers are those who show you where to look, but don't tell you what to see."
            </p>
          </div>
        </div>
      </div>

     {/* Quick Stats */}
     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
       <div className="teacher-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
         <div className="flex items-center space-x-4">
           <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
             <span className="text-white text-xl">📚</span>
           </div>
           <div>
             <h3 className="font-bold text-gray-800 text-lg">Total Classes</h3>
             <p className="text-3xl font-bold text-blue-500 mt-1">{classes.length}</p>
           </div>
         </div>
       </div>

       <div className="teacher-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
         <div className="flex items-center space-x-4">
           <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
             <span className="text-white text-xl">📝</span>
           </div>
           <div>
             <h3 className="font-bold text-gray-800 text-lg">Assignments</h3>
             <p className="text-3xl font-bold text-green-500 mt-1">{assignments.length}</p>
           </div>
         </div>
       </div>

       <div className="teacher-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
         <div className="flex items-center space-x-4">
           <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl flex items-center justify-center shadow-lg">
             <span className="text-white text-xl">👨‍🎓</span>
           </div>
           <div>
             <h3 className="font-bold text-gray-800 text-lg">Total Students</h3>
             <p className="text-3xl font-bold text-purple-500 mt-1">{totalStudents}</p>
           </div>
         </div>
       </div>

       <div className="teacher-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
         <div className="flex items-center space-x-4">
           <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
             <span className="text-white text-xl">❓</span>
           </div>
           <div>
             <h3 className="font-bold text-gray-800 text-lg">Questions</h3>
             <p className="text-3xl font-bold text-orange-500 mt-1">{questions.length}</p>
           </div>
         </div>
       </div>
     </div>

     {/* Charts Section */}
     <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
       {/* Assignment Status Chart */}
       <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
         <div className="flex items-center space-x-3 mb-6">
           <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
             <span className="text-white text-lg">📊</span>
           </div>
           <h3 className="text-2xl font-bold text-gray-800">Assignment Status Overview</h3>
         </div>
         {assignmentChartData ? (
           <div className="h-80 w-full">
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
       <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
         <div className="flex items-center space-x-3 mb-6">
           <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
             <span className="text-white text-lg">📈</span>
           </div>
           <h3 className="text-2xl font-bold text-gray-800">Average Performance by Subject</h3>
         </div>
         {studentPerformanceData ? (
           <div className="h-80 w-full">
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
           <div className="h-80 flex items-center justify-center">
             <p className="text-gray-500">Loading chart data...</p>
           </div>
         )}
       </div>
     </div>

     {/* Attendance Trend Chart */}
     <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
       <div className="flex items-center space-x-3 mb-6">
         <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
           <span className="text-white text-lg">📈</span>
         </div>
         <h3 className="text-2xl font-bold text-gray-800">Monthly Attendance Trends</h3>
       </div>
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

      {/* Recent Assignments */}
      <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
            <span className="text-white text-lg">📝</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-800">Recent Assignments</h3>
        </div>
        {assignments.length > 0 ? (
          <div className="space-y-4">
            {assignments.slice(0, 3).map((assignment) => (
              <div key={assignment._id} className="bg-gradient-to-r from-white to-orange-50/30 p-6 rounded-3xl border border-orange-100/50 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center shadow-lg">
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
                        <span className="text-blue-500">🏫</span>
                        <span className="text-gray-700 font-medium">Class {assignment.class?.level || 'N/A'}</span>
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
                    <div className={`bg-gradient-to-r px-6 py-3 rounded-2xl font-bold text-sm shadow-lg ${
                      assignment.status === 'published'
                        ? 'from-green-500 to-emerald-500 text-white'
                        : 'from-yellow-500 to-orange-500 text-white'
                    }`}>
                      {assignment.status === 'published' ? 'Published' : 'Draft'}
                    </div>
                    {assignment.submissions && (
                      <div className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-xl font-medium text-sm shadow-lg">
                        {assignment.submissions.length} submissions
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
            <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
              <span className="text-4xl">📝</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-600 mb-3">No Assignments Yet</h3>
            <p className="text-gray-500 text-lg max-w-md mx-auto">
              You haven't created any assignments yet. Start by creating your first assignment!
            </p>
            <div className="mt-6 text-6xl">🎓</div>
          </div>
        )}
      </div>

     {/* Recent Notices */}
     <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
       <div className="flex items-center space-x-3 mb-6">
         <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
           <span className="text-white text-lg">🔔</span>
         </div>
         <h2 className="text-2xl font-bold text-gray-800">Recent Notices</h2>
       </div>
       <div className="space-y-4">
         {notices
           .filter(notice => notice.type === 'academic' || notice.type === 'teacher')
           .slice(0, 3)
           .map((notice) => (
             <div key={notice._id} className="bg-gradient-to-r from-white to-gray-50/50 p-6 rounded-2xl border border-gray-100/50 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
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
                       {notice.type === 'academic' ? '🎓 Academic' : '👨‍🏫 Teacher'}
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
              studentCount: 0, // Will be updated below
              assignments: assignments.filter(a => a.class?._id === cls._id).length
            };
          }
          classStats[classKey].subjects.push(ta.subject);
        }
      });
    });

    // Update student counts for each class (synchronously for now, will be updated when data loads)
    Object.values(classStats).forEach((classStat) => {
      // Use the classStudentCounts state if available, otherwise fallback to class.students
      const key = `${classStat.class.level}-${classStat.class.section}`;
      classStat.studentCount = classStudentCounts[key] !== undefined ? classStudentCounts[key] : (classStat.class.students?.length || 0);
    });

    const classStatsArray = Object.values(classStats);

    return (
      <div className="space-y-10">
        {/* Enhanced Header Section */}
        <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 p-10 rounded-3xl shadow-2xl text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative z-10">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
              <div className="flex items-center space-x-6">
                <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center backdrop-blur-sm">
                  <span className="text-4xl">📚</span>
                </div>
                <div>
                  <h2 className="text-4xl font-bold mb-2">My Classes</h2>
                  <p className="text-blue-100 text-lg">
                    Managing {classStatsArray.length} classes with {assignedSubjects.length} subject assignments
                  </p>
                </div>
              </div>

              {/* Enhanced Quick Stats Cards */}
              <div className="grid grid-cols-3 gap-4 w-full lg:w-auto">
                <div className="bg-white/20 backdrop-blur-sm p-6 rounded-2xl text-center">
                  <div className="text-3xl font-bold mb-1">{classStatsArray.length}</div>
                  <div className="text-sm opacity-90 font-medium">Classes</div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm p-6 rounded-2xl text-center">
                  <div className="text-3xl font-bold mb-1">{assignedSubjects.length}</div>
                  <div className="text-sm opacity-90 font-medium">Subjects</div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm p-6 rounded-2xl text-center">
                  <div className="text-3xl font-bold mb-1">{totalStudents}</div>
                  <div className="text-sm opacity-90 font-medium">Students</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Class Overview Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
          {classStatsArray.map((classStat) => (
            <div
              key={`${classStat.class.level}-${classStat.class.section}`}
              className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/30 hover:shadow-3xl transition-all duration-500 transform hover:-translate-y-2 hover:scale-[1.02] relative overflow-hidden group"
            >
              {/* Background Pattern */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-400/10 to-purple-400/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-1">
                         Class : {classStat.class.level}
                        </h3>
                        <p className="text-gray-600 font-medium">Section {classStat.class.section}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm text-green-600 font-medium">Active</span>
                  </div>
                </div>

                {/* Enhanced Stats Grid */}
                <div className="grid grid-cols-2 place-center gap-4 mb-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-2xl border border-blue-200/50">
                    <div className="text-2xl font-bold text-blue-700 mb-1">{classStat.studentCount}</div>
                    <div className="text-xs text-blue-600 font-medium">Students</div>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-2xl border border-green-200/50">
                    <div className="text-2xl font-bold text-green-700 mb-1">{classStat.subjects.length}</div>
                    <div className="text-xs text-green-600 font-medium">Subjects</div>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-2xl border border-purple-200/50">
                    <div className="text-2xl font-bold text-purple-700 mb-1">{classStat.assignments}</div>
                    <div className="text-xs text-purple-600 font-medium">Assignments</div>
                  </div>
                </div>

                {/* Enhanced Subject Pills */}
                <div className="mb-6">
                  <p className="text-sm text-gray-700 font-semibold mb-3 flex items-center">
                    <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                    Teaching Subjects:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {classStat.subjects.slice(0, 4).map((subject, idx) => (
                      <span
                        key={idx}
                        className="px-4 py-2 bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 text-sm rounded-full font-semibold border border-blue-200/50 hover:shadow-md transition-all duration-300"
                      >
                        {subject.name}
                      </span>
                    ))}
                    {classStat.subjects.length > 4 && (
                      <span className="px-4 py-2 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 text-sm rounded-full font-semibold border border-gray-200/50">
                        +{classStat.subjects.length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Enhanced Quick Actions */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setActiveSection('assignments')}
                    className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white py-3 px-4 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold text-sm flex items-center justify-center space-x-2"
                  >
                    <span>📝</span>
                    <span>Assignments</span>
                  </button>
                  <button
                    onClick={() => setActiveSection('attendance')}
                    className="bg-gradient-to-r from-green-500 to-emerald-500 text-white py-3 px-4 rounded-2xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold text-sm flex items-center justify-center space-x-2"
                  >
                    <span>📊</span>
                    <span>Attendance</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Enhanced Subject Details Grid */}
        <div className="bg-white/95 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/30 relative overflow-hidden">
          {/* Background Elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-400/5 to-purple-400/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-br from-blue-400/5 to-cyan-400/5 rounded-full blur-2xl"></div>

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-xl">📖</span>
                </div>
                <div>
                  <h3 className="text-3xl font-bold text-gray-800">Subject Assignments</h3>
                  <p className="text-gray-600 font-medium mt-1">{assignedSubjects.length} active teaching assignments</p>
                </div>
              </div>
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 px-6 py-3 rounded-2xl border border-indigo-200">
                <div className="text-sm text-indigo-700 font-semibold">
                  {assignedSubjects.length} Active Assignments
                </div>
              </div>
            </div>

            {assignedSubjects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {assignedSubjects.map((item) => (
                  <div
                    key={`${item.subject._id}-${item.class._id}`}
                    className="bg-gradient-to-br from-white via-blue-50/20 to-indigo-50/20 p-8 rounded-3xl border border-blue-200/50 shadow-xl hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 hover:scale-[1.02] relative overflow-hidden group"
                  >
                    {/* Card Background Pattern */}
                    <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-400/10 to-indigo-400/10 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700"></div>

                    <div className="relative z-10">
                      <div className="flex items-start justify-between mb-6">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                              {item.subject.name.charAt(0)}
                            </div>
                            <div>
                              <h4 className="font-bold text-xl text-blue-800 mb-1">
                                {item.subject.name}
                              </h4>
                              <p className="text-gray-600 font-medium">
                                Class {item.class.level} - Section {item.class.section}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                          <span className="text-xs text-green-600 font-medium">Active</span>
                        </div>
                      </div>

                      {/* Enhanced Stats */}
                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-2xl border border-blue-200/50">
                          <div className="text-xl font-bold text-blue-700 mb-1">
                            {totalStudents}
                          </div>
                          <div className="text-xs text-blue-600 font-medium">Students</div>
                        </div>
                        <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-2xl border border-green-200/50">
                          <div className="text-xl font-bold text-green-700 mb-1">
                            {assignments.filter(a =>
                              a.subject === item.subject._id &&
                              a.class === item.class._id
                            ).length}
                          </div>
                          <div className="text-xs text-green-600 font-medium">Assignments</div>
                        </div>
                      </div>

                      {/* Enhanced Action Buttons */}
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => {
                            setActiveSection('assignments');
                            // Could add filtering logic here
                          }}
                          className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white py-3 px-4 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold text-sm flex items-center justify-center space-x-2"
                        >
                          <span>📝</span>
                          <span>Create</span>
                        </button>
                        <button
                          onClick={() => setActiveSection('resources')}
                          className="bg-gradient-to-r from-green-500 to-emerald-500 text-white py-3 px-4 rounded-2xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold text-sm flex items-center justify-center space-x-2"
                        >
                          <span>📚</span>
                          <span>Resources</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl border border-gray-200/50 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-400/5 to-purple-400/5"></div>
                <div className="relative z-10">
                  <div className="w-20 h-20 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                    <span className="text-4xl">📚</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-700 mb-3">
                    No Subject Assignments
                  </h3>
                  <p className="text-gray-600 text-lg max-w-md mx-auto mb-6">
                    You haven't been assigned to teach any subjects yet. Contact your administrator for class assignments.
                  </p>
                  <div className="text-6xl mb-4">🎓</div>
                  <div className="w-16 h-1 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full mx-auto"></div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Enhanced Upcoming Classes Timeline */}
        <div className="bg-white/95 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/30 relative overflow-hidden">
          {/* Background Elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-cyan-400/5 to-blue-400/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-br from-indigo-400/5 to-purple-400/5 rounded-full blur-2xl"></div>

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-xl">📅</span>
                </div>
                <div>
                  <h3 className="text-3xl font-bold text-gray-800">Tomorrow's Schedule</h3>
                  <p className="text-gray-600 font-medium mt-1">Your upcoming classes and activities</p>
                </div>
              </div>
              <button
                onClick={() => setActiveSection('schedule')}
                className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold text-sm flex items-center space-x-2"
              >
                <span>View Full Schedule</span>
                <span>→</span>
              </button>
            </div>

            {upcomingRoutines.length > 0 ? (
              <div className="relative">
                {/* Enhanced Timeline line */}
                <div className="absolute left-8 top-0 bottom-0 w-1 bg-gradient-to-b from-cyan-400 via-blue-400 to-indigo-400 rounded-full shadow-lg"></div>

                <div className="space-y-6">
                  {upcomingRoutines.slice(0, 5).map((routine, index) => (
                    <div
                      key={routine._id}
                      className="relative flex items-start space-x-8"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      {/* Enhanced Timeline dot */}
                      <div className="relative z-20 flex-shrink-0">
                        <div className="w-16 h-16 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center shadow-xl ring-4 ring-white/50">
                          <span className="text-white text-sm font-bold">
                            {routine.period || '1'}
                          </span>
                        </div>
                        {/* Connecting line */}
                        <div className="absolute top-16 left-1/2 transform -translate-x-1/2 w-0.5 h-6 bg-gradient-to-b from-cyan-400 to-transparent"></div>
                      </div>

                      {/* Enhanced Class content */}
                      <div className="flex-1 bg-gradient-to-r from-white via-cyan-50/30 to-blue-50/30 p-6 rounded-3xl border border-cyan-200/50 shadow-xl hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-1 hover:scale-[1.01] relative overflow-hidden group">
                        {/* Card background pattern */}
                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-cyan-400/10 to-blue-400/10 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700"></div>

                        <div className="relative z-10 flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-3">
                              <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl flex items-center justify-center shadow-lg">
                                <span className="text-white text-lg">📚</span>
                              </div>
                              <div>
                                <h4 className="font-bold text-xl text-gray-800 mb-1">
                                  {routine.subject?.name || 'Unknown Subject'}
                                </h4>
                                <p className="text-gray-600 font-medium">
                                  Class {routine.classLevel} • Room {routine.room}
                                </p>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div className="flex items-center space-x-2 text-gray-600">
                                <span className="text-cyan-500">🕐</span>
                                <span className="font-medium">{routine.startTime} - {routine.endTime}</span>
                              </div>
                              <div className="flex items-center space-x-2 text-gray-600">
                                <span className="text-blue-500">👥</span>
                                <span className="font-medium">Class {routine.classLevel}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-3">
                            <button
                              onClick={() => setActiveSection('attendance')}
                              className="bg-gradient-to-r from-green-500 to-emerald-500 text-white py-3 px-4 rounded-2xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold text-sm flex items-center space-x-2"
                            >
                              <span>📊</span>
                              <span>Mark Attendance</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {upcomingRoutines.length > 5 && (
                  <div className="text-center mt-8">
                    <button
                      onClick={() => setActiveSection('schedule')}
                      className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-8 py-4 rounded-3xl hover:shadow-xl transition-all duration-300 transform hover:scale-105 shadow-xl font-semibold flex items-center space-x-2 mx-auto"
                    >
                      <span>View All {upcomingRoutines.length} Classes</span>
                      <span>→</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-20 bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl border border-gray-200/50 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/5 to-blue-400/5"></div>
                <div className="relative z-10">
                  <div className="w-20 h-20 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                    <span className="text-4xl">📅</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-700 mb-3">
                    No Classes Tomorrow
                  </h3>
                  <p className="text-gray-600 text-lg max-w-md mx-auto mb-6">
                    Enjoy your day off! Check back later for your upcoming schedule.
                  </p>
                  <div className="text-6xl mb-4">🎓</div>
                  <div className="w-16 h-1 bg-gradient-to-r from-cyan-400 to-blue-400 rounded-full mx-auto"></div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Enhanced Quick Actions Panel */}
        <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 p-10 rounded-3xl shadow-2xl text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative z-10">
            <div className="flex items-center space-x-4 mb-8">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <span className="text-2xl">⚡</span>
              </div>
              <div>
                <h3 className="text-3xl font-bold">Quick Actions</h3>
                <p className="text-blue-100 text-lg mt-1">Access your most used features</p>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <button
                onClick={() => setActiveSection('assignments')}
                className="bg-white/20 backdrop-blur-sm hover:bg-white/30 p-6 rounded-3xl transition-all duration-300 text-left group transform hover:scale-105 shadow-xl border border-white/10"
              >
                <div className="text-3xl mb-3 group-hover:scale-110 transition-transform duration-300">📝</div>
                <div className="font-bold text-lg mb-1">Create Assignment</div>
                <div className="text-sm text-blue-100 opacity-90">Add new assignments for students</div>
              </button>
              <button
                onClick={() => setActiveSection('resources')}
                className="bg-white/20 backdrop-blur-sm hover:bg-white/30 p-6 rounded-3xl transition-all duration-300 text-left group transform hover:scale-105 shadow-xl border border-white/10"
              >
                <div className="text-3xl mb-3 group-hover:scale-110 transition-transform duration-300">📚</div>
                <div className="font-bold text-lg mb-1">Upload Resources</div>
                <div className="text-sm text-blue-100 opacity-90">Share study materials</div>
              </button>
              <button
                onClick={() => setActiveSection('attendance')}
                className="bg-white/20 backdrop-blur-sm hover:bg-white/30 p-6 rounded-3xl transition-all duration-300 text-left group transform hover:scale-105 shadow-xl border border-white/10"
              >
                <div className="text-3xl mb-3 group-hover:scale-110 transition-transform duration-300">📊</div>
                <div className="font-bold text-lg mb-1">Mark Attendance</div>
                <div className="text-sm text-blue-100 opacity-90">Track student presence</div>
              </button>
              <button
                onClick={() => setActiveSection('questions')}
                className="bg-white/20 backdrop-blur-sm hover:bg-white/30 p-6 rounded-3xl transition-all duration-300 text-left group transform hover:scale-105 shadow-xl border border-white/10"
              >
                <div className="text-3xl mb-3 group-hover:scale-110 transition-transform duration-300">❓</div>
                <div className="font-bold text-lg mb-1">Answer Questions</div>
                <div className="text-sm text-blue-100 opacity-90">Help your students</div>
              </button>
            </div>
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
        {/* Header Section */}
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                  <span className="text-3xl">❓</span>
                </div>
                <div>
                  <h2 className="text-4xl font-bold mb-2">Student Questions</h2>
                  <p className="text-amber-100 text-lg">Connect with your students and provide guidance</p>
                </div>
              </div>
              <div className="flex space-x-4">
                <button
                  onClick={() => {
                    setSelectedClassFilter('');
                    setSelectedSubjectFilter('');
                  }}
                  className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
                >
                  <span className="flex items-center space-x-2">
                    <span>🔄</span>
                    <span>Clear Filters</span>
                  </span>
                </button>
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
                <span className="text-white text-xl">📈</span>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-lg">Response Rate</h3>
                <p className="text-3xl font-bold text-blue-500 mt-1">
                  {questions.length > 0 ? Math.round((questions.filter(q => q.status === 'answered').length / questions.length) * 100) : 0}%
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center">
              <span className="text-white text-lg">🔍</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-800">Filter Questions</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
              <label className="block text-sm font-bold text-blue-800 mb-3">Filter by Class</label>
              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
              >
                <option value="">All Classes</option>
                {uniqueClasses.map(classLevel => (
                  <option key={classLevel} value={classLevel}>
                    Class {classLevel}
                  </option>
                ))}
              </select>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
              <label className="block text-sm font-bold text-green-800 mb-3">Filter by Subject</label>
              <select
                value={selectedSubjectFilter}
                onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-300"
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
            <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-100">
              <div className="flex items-center space-x-2">
                <span className="text-blue-600 font-medium">📊 Showing {filteredQuestions.length} of {questions.length} questions</span>
                {selectedClassFilter && <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">Class {selectedClassFilter}</span>}
                {selectedSubjectFilter && <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">{selectedSubjectFilter}</span>}
              </div>
            </div>
          )}
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
            <div className="w-24 h-24 bg-gradient-to-br from-amber-400 to-orange-400 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
              <span className="text-4xl">❓</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-600 mb-3">
              {questions.length === 0 ? 'No Questions Yet' : 'No Questions Match Filters'}
            </h3>
            <p className="text-gray-500 text-lg max-w-md mx-auto">
              {questions.length === 0
                ? 'Students haven\'t asked any questions yet. Encourage your students to reach out!'
                : 'Try adjusting your filters to see more questions.'
              }
            </p>
            <div className="mt-6 text-6xl">🎓</div>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredQuestions.map(question => (
              <div key={question._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${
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
                        <p className="text-gray-600 font-medium">Class {question.class?.level}</p>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-2xl mb-4">
                      <h4 className="font-semibold text-gray-800 mb-2">Student's Question:</h4>
                      <p className="text-gray-700 leading-relaxed">{question.question}</p>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-2">
                        <span className="text-blue-500">👨‍🎓</span>
                        <span className="font-medium">{question.student?.name || 'Unknown Student'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-green-500">📅</span>
                        <span className="font-medium">
                          {new Date(question.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {question.status === 'pending' && (
                    <button
                      onClick={() => {
                        setAnswerModal({ isOpen: true, question });
                        setAnswerForm('');
                      }}
                      className="bg-gradient-to-r from-amber-500 to-orange-500 text-white px-6 py-3 rounded-2xl hover:from-amber-600 hover:to-orange-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
                    >
                      Answer Question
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
                        <h4 className="text-lg font-bold text-green-800">Your Answer</h4>
                        <p className="text-green-600 text-sm font-medium">
                          Answered on {new Date(question.answeredAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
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

            {/* Answer Modal */}
            {answerModal.isOpen && answerModal.question && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="p-8">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-bold text-gray-800">
                        Answer Question: {answerModal.question.subject?.name}
                      </h3>
                      <button
                        onClick={() => setAnswerModal({ isOpen: false, question: null })}
                        className="text-gray-500 hover:text-gray-700 text-xl"
                      >
                        ×
                      </button>
                    </div>

                    <div className="space-y-6">
                      <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-6 rounded-3xl border border-amber-100">
                        <div className="flex items-center space-x-3 mb-4">
                          <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                            <span className="text-white text-lg">❓</span>
                          </div>
                          <h4 className="font-bold text-amber-800">Student's Question</h4>
                        </div>
                        <div className="bg-white/80 p-4 rounded-2xl border border-amber-200">
                          <p className="text-amber-800 leading-relaxed">{answerModal.question.question}</p>
                        </div>
                        <div className="flex items-center space-x-4 mt-4 text-sm text-amber-600">
                          <div className="flex items-center space-x-2">
                            <span>👨‍🎓</span>
                            <span className="font-medium">{answerModal.question.student?.name}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span>🏫</span>
                            <span className="font-medium">Class {answerModal.question.class?.level}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span>📅</span>
                            <span className="font-medium">
                              {new Date(answerModal.question.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-3xl border border-blue-100">
                        <label className="block text-sm font-bold text-blue-800 mb-4">
                          Your Answer
                        </label>
                        <textarea
                          value={answerForm}
                          onChange={(e) => setAnswerForm(e.target.value)}
                          placeholder="Provide a clear and helpful answer to guide your student..."
                          rows={8}
                          className="w-full px-4 py-3 bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 resize-none"
                          required
                        />
                      </div>

                      <div className="flex justify-end space-x-4 pt-4">
                        <button
                          onClick={() => setAnswerModal({ isOpen: false, question: null })}
                          className="px-6 py-3 text-gray-600 border border-gray-300 rounded-xl hover:bg-gray-50 transition-all duration-300 font-medium"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => answerQuestion(answerModal.question)}
                          disabled={!answerForm.trim()}
                          className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl hover:from-amber-600 hover:to-orange-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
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

  const renderCourses = () => (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-700 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="relative z-10">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <span className="text-3xl">🎓</span>
              </div>
              <div>
                <h2 className="text-4xl font-bold mb-2">My Courses</h2>
                <p className="text-purple-100 text-lg">Create and manage online courses for your students</p>
              </div>
            </div>
            <button
              onClick={() => setShowCourseModal(true)}
              className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
            >
              <span className="flex items-center space-x-2">
                <span>+</span>
                <span>Create Course</span>
              </span>
            </button>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
            <p className="text-white/90 italic text-lg font-medium">
              "The best way to predict the future is to create it."
            </p>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white text-xl">🎓</span>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Total Courses</h3>
              <p className="text-3xl font-bold text-purple-500 mt-1">{courses.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white text-xl">✅</span>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Published</h3>
              <p className="text-3xl font-bold text-green-500 mt-1">
                {courses.filter(c => c.isPublished).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white text-xl">👨‍🎓</span>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Total Enrollments</h3>
              <p className="text-3xl font-bold text-blue-500 mt-1">
                {courses.reduce((sum, c) => sum + (c.totalEnrollments || 0), 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white text-xl">💰</span>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Total Revenue</h3>
              <p className="text-3xl font-bold text-orange-500 mt-1">
                ${courses.reduce((sum, c) => sum + ((c.totalEnrollments || 0) * (c.price || 0)), 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {courses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
          {courses.map(course => (
            <div key={course._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex items-start space-x-4 mb-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${
                  course.isPublished
                    ? 'bg-gradient-to-br from-green-500 to-emerald-500'
                    : 'bg-gradient-to-br from-yellow-500 to-orange-500'
                }`}>
                  <span className="text-white text-lg">
                    {course.isPublished ? '✅' : '📝'}
                  </span>
                </div>
                <div className="flex-1">
                  <h4 className="text-xl font-bold text-gray-800 mb-2">{course.title}</h4>
                  <p className="text-gray-600 text-sm leading-relaxed mb-3">{course.description.length > 30 ? course.description.substring(0, 30) + '...' : course.description}</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center space-x-2">
                      <span className="text-blue-500">📚</span>
                      <span className="text-gray-700 font-medium">{course.subject?.name || 'Unknown Subject'}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-green-500">🏫</span>
                      <span className="text-gray-700 font-medium">Class {course.class?.level || 'N/A'}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-purple-500">💰</span>
                      <span className="text-gray-700 font-medium">${course.price}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-orange-500">👨‍🎓</span>
                      <span className="text-gray-700 font-medium">{course.totalEnrollments || 0} enrolled</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className={`px-3 py-1 rounded-full font-bold ${
                    course.isPublished
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {course.isPublished ? 'Published' : 'Draft'}
                  </span>
                  <span className="text-gray-500">
                    {new Date(course.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleTogglePublish(course)}
                    className={`py-2 px-3 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-xs ${
                      course.isPublished
                        ? 'bg-gradient-to-r from-orange-500 to-yellow-500 text-white hover:from-orange-600 hover:to-yellow-600'
                        : 'bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:from-green-600 hover:to-emerald-600'
                    }`}
                  >
                    {course.isPublished ? '🔓 Unpublish' : '📤 Publish'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      setEditingCourse(course);
                      setCourseForm({
                        title: course.title,
                        description: course.description,
                        subject: course.subject._id,
                        class: course.class._id,
                        price: course.price,
                        videos: course.videos || [],
                        resources: course.resources || [],
                        quizzes: course.quizzes || [],
                        certificateTemplate: course.certificateTemplate || {
                          design: 'classic',
                          customText: '',
                          includeFields: {
                            studentName: true,
                            class: true,
                            teacherName: true,
                            subject: true,
                            completionDate: true,
                            grade: true
                          }
                        },
                        tags: course.tags || [],
                        difficulty: course.difficulty || 'beginner',
                        estimatedDuration: course.estimatedDuration || '',
                        prerequisites: course.prerequisites || []
                      });
                      setShowCourseModal(true);
                    }}
                    className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white py-2 px-4 rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteCourse(course._id)}
                    className="bg-gradient-to-r from-red-500 to-pink-500 text-white py-2 px-4 rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
          <div className="w-24 h-24 bg-gradient-to-br from-purple-400 to-indigo-400 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
            <span className="text-4xl">🎓</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-600 mb-3">No Courses Yet</h3>
          <p className="text-gray-500 text-lg max-w-md mx-auto">
            Start creating your first online course to share knowledge with students worldwide.
          </p>
          <button
            onClick={() => setShowCourseModal(true)}
            className="mt-6 bg-gradient-to-r from-purple-500 to-indigo-500 text-white px-8 py-4 rounded-3xl hover:shadow-xl transition-all duration-300 transform hover:scale-105 shadow-xl font-semibold flex items-center space-x-2 mx-auto"
          >
            <span>🎓</span>
            <span>Create Your First Course</span>
          </button>
        </div>
      )}
    </div>
  );

  const renderAssignments = () => (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="relative z-10">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <span className="text-3xl">📝</span>
              </div>
              <div>
                <h2 className="text-4xl font-bold mb-2">My Assignments</h2>
                <p className="text-orange-100 text-lg">Manage and track student assignments</p>
              </div>
            </div>
            <div className="flex space-x-4">
              <button
                onClick={fetchAssignments}
                className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
              >
                <span className="flex items-center space-x-2">
                  <span>🔄</span>
                  <span>Refresh</span>
                </span>
              </button>
              <button
                onClick={handleCreateAssignment}
                className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
              >
                <span className="flex items-center space-x-2">
                  <span>+</span>
                  <span>Create Assignment</span>
                </span>
              </button>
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
              <span className="text-white text-xl">📝</span>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Total Assignments</h3>
              <p className="text-3xl font-bold text-blue-500 mt-1">{assignments.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white text-xl">✅</span>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Published</h3>
              <p className="text-3xl font-bold text-green-500 mt-1">
                {assignments.filter(a => a.status === 'published').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white text-xl">📝</span>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Drafts</h3>
              <p className="text-3xl font-bold text-yellow-500 mt-1">
                {assignments.filter(a => a.status === 'draft').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white text-xl">📤</span>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Total Submissions</h3>
              <p className="text-3xl font-bold text-purple-500 mt-1">
                {assignments.reduce((sum, a) => sum + (a.submissions?.length || 0), 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {assignments.length > 0 ? (
        <div className="space-y-6">
          {assignments.map(assignment => (
            <div key={assignment._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">📝</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 mb-1">
                        {assignment.title}
                      </h3>
                      <p className="text-gray-600 font-medium">{assignment.subject?.name || 'Unknown Subject'}</p>
                    </div>
                  </div>
                  <p className="text-gray-700 text-sm leading-relaxed mb-4">{assignment.description}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <span className="text-blue-500">🏫</span>
                      <span className="text-gray-700 font-medium">Class {assignment.class?.level || 'N/A'}</span>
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
                  <div className="flex items-center space-x-4 mt-4">
                    <span className={`px-4 py-2 rounded-full text-sm font-bold ${
                      assignment.status === 'published'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {assignment.status === 'published' ? '✅ Published' : '📝 Draft'}
                    </span>
                    {assignment.submissions && (
                      <span className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-bold">
                        📤 {assignment.submissions.length} submissions
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col space-y-3 ml-6">
                  <button
                    onClick={() => handleViewSubmissions(assignment)}
                    className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
                  >
                    View Submissions
                  </button>
                  <button
                    onClick={() => handleEditAssignment(assignment)}
                    className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
                  >
                    Edit Assignment
                  </button>
                  <button
                    onClick={() => handleDeleteAssignment(assignment._id)}
                    className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-6 py-3 rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
      ))}
    </div>
  ) : (
        <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
          <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
            <span className="text-4xl">📝</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-600 mb-3">No Assignments Yet</h3>
          <p className="text-gray-500 text-lg max-w-md mx-auto">
            You haven't created any assignments yet. Start by creating your first assignment to engage your students!
          </p>
          <div className="mt-6 text-6xl">🎓</div>
        </div>
      )}

    </div>
  );

  const renderResources = () => {
    // Get unique values for filters
    const uniqueSubjects = [...new Set(resources.map(r => r.subject?.name))].filter(Boolean);
    const uniqueClasses = [...new Set(resources.map(r => r.classLevel))].filter(Boolean);
    const uniqueTypes = [...new Set(resources.map(r => r.type))].filter(Boolean);

    // Filter resources based on selected filters
    const filteredResources = resources.filter(resource => {
      const subjectMatch = !resourceSubjectFilter || resource.subject?.name === resourceSubjectFilter;
      const classMatch = !resourceClassFilter || resource.classLevel === resourceClassFilter;
      const typeMatch = !resourceTypeFilter || resource.type === resourceTypeFilter;
      return subjectMatch && classMatch && typeMatch;
    });

    return (
      <div className="space-y-8">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-cyan-600 via-teal-600 to-green-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative z-10">
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                  <span className="text-3xl">📚</span>
                </div>
                <div>
                  <h2 className="text-4xl font-bold mb-2">My Resources</h2>
                  <p className="text-cyan-100 text-lg">Manage and share learning materials with your students</p>
                </div>
              </div>
              <button
                onClick={handleCreateResource}
                className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
              >
                <span className="flex items-center space-x-2">
                  <span>+</span>
                  <span>Add Resource</span>
                </span>
              </button>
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
                  {resources.filter(r => r.type === 'document' || r.type === 'pdf').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                <span className="text-white text-xl">👨‍🎓</span>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-lg">Classes Served</h3>
                <p className="text-3xl font-bold text-purple-500 mt-1">
                  {new Set(resources.map(r => r.classLevel)).size}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-teal-500 rounded-xl flex items-center justify-center">
              <span className="text-white text-lg">🔍</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-800">Filter Resources</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
              <label className="block text-sm font-bold text-blue-800 mb-3">Filter by Subject</label>
              <select
                value={resourceSubjectFilter}
                onChange={(e) => setResourceSubjectFilter(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
              >
                <option value="">All Subjects</option>
                {uniqueSubjects.map(subject => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
              <label className="block text-sm font-bold text-green-800 mb-3">Filter by Class</label>
              <select
                value={resourceClassFilter}
                onChange={(e) => setResourceClassFilter(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-300"
              >
                <option value="">All Classes</option>
                {uniqueClasses.map(classLevel => (
                  <option key={classLevel} value={classLevel}>
                    Class {classLevel}
                  </option>
                ))}
              </select>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-2xl border border-purple-100">
              <label className="block text-sm font-bold text-purple-800 mb-3">Filter by Type</label>
              <select
                value={resourceTypeFilter}
                onChange={(e) => setResourceTypeFilter(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
              >
                <option value="">All Types</option>
                {uniqueTypes.map(type => (
                  <option key={type} value={type}>
                    {type === 'link' ? '🔗 Link' :
                     type === 'video' ? '🎥 Video' :
                     type === 'document' ? '📄 Document' :
                     type === 'pdf' ? '📄 PDF' : type}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {(resourceSubjectFilter || resourceClassFilter || resourceTypeFilter) && (
            <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-100">
              <div className="flex items-center space-x-2">
                <span className="text-blue-600 font-medium">📊 Showing {filteredResources.length} of {resources.length} resources</span>
                {resourceSubjectFilter && <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">{resourceSubjectFilter}</span>}
                {resourceClassFilter && <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">Class {resourceClassFilter}</span>}
                {resourceTypeFilter && <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-medium">{resourceTypeFilter}</span>}
              </div>
            </div>
          )}
        </div>

        {filteredResources.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredResources.map(resource => (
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
                        <span className="text-blue-500">📚</span>
                        <span className="text-gray-700 font-medium">{resource.subject?.name || 'Unknown Subject'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-green-500">🏫</span>
                        <span className="text-gray-700 font-medium">Class {resource.classLevel}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-purple-500">📅</span>
                        <span className="text-gray-700 font-medium">
                          {new Date(resource.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-orange-500">🏷️</span>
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

                <div className="pt-4 border-t border-gray-100 space-y-3">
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
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleEditResource(resource)}
                      className="bg-gradient-to-r from-gray-500 to-slate-500 text-white py-2 px-4 rounded-xl hover:from-gray-600 hover:to-slate-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                    >
                      ✏️ Edit
                    </button>
                    <button
                      onClick={() => handleDeleteResource(resource._id)}
                      className="bg-gradient-to-r from-red-500 to-pink-500 text-white py-2 px-4 rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
            <div className="w-24 h-24 bg-gradient-to-br from-cyan-400 to-teal-400 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
              <span className="text-4xl">📚</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-600 mb-3">
              {resources.length === 0 ? 'No Resources Yet' : 'No Resources Match Filters'}
            </h3>
            <p className="text-gray-500 text-lg max-w-md mx-auto">
              {resources.length === 0
                ? 'Upload study materials, documents, and links for your students.'
                : 'Try adjusting your filters to see more resources.'
              }
            </p>
            <div className="mt-6 text-6xl">🎓</div>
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
};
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
        <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-6">
          <h3 className="text-xl font-bold mb-4">Calendar Legend</h3>
          <div className="flex flex-wrap gap-6 text-sm">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-blue-100 border border-blue-300 rounded mr-2"></div>
              <span className="font-medium">Today</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-gray-100 border border-gray-300 rounded mr-2"></div>
              <span className="font-medium">Regular Day</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-red-100 border border-red-300 rounded mr-2"></div>
              <span className="font-medium">Off Day (Fri/Sat)</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-green-100 border border-green-300 rounded mr-2"></div>
              <span className="font-medium">Holiday</span>
            </div>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => handleMonthChange(-1)}
            className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
          >
            ← Previous
          </button>
          <h3 className="text-2xl font-bold text-gray-800">
            {monthNames[currentMonth]} {currentYear}
          </h3>
          <button
            onClick={() => handleMonthChange(1)}
            className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
          >
            Next →
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-8">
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
          <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">
              Schedule for {selectedDayDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </h3>

            <div className="grid grid-cols-3 gap-6">
              {selectedDayRoutines.map(routine => (
                <div key={routine._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">📚</span>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800 mb-1">Subject: {routine.subject?.name || 'N/A'}</p>
                      <p className="text-gray-600 text-sm">Period: {routine.period} ({routine.startTime} - {routine.endTime})</p>
                      <p className="text-sm text-gray-500">Class: {routine.classLevel} • Room: {routine.room}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Attendance Section - Only show when a day is clicked */}
        {selectedDayDate && !selectedHoliday && (
          <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">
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
          <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">
              Holiday on {selectedDayDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </h3>

            <div className="space-y-4">
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-3xl border border-green-100">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-lg">🏖️</span>
                  </div>
                  <h4 className="font-bold text-green-800 text-lg">{selectedHoliday.title}</h4>
                </div>
                <p className="text-green-700 leading-relaxed">{selectedHoliday.description}</p>
                <p className="text-sm text-green-600 mt-3 font-medium">
                  {new Date(selectedHoliday.startDate).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                  {selectedHoliday.endDate && new Date(selectedHoliday.startDate).toDateString() !== new Date(selectedHoliday.endDate).toDateString() && (
                    <span className="text-green-600">
                      {' '}to {new Date(selectedHoliday.endDate).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {(selectedDayRoutines.length === 0 && !selectedHoliday) && (
          <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20 text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-gray-400 to-gray-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <span className="text-3xl">📅</span>
            </div>
            <p className="text-gray-500 text-lg font-medium">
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
                    <h2 className="text-4xl font-bold mb-2">Attendance Management</h2>
                    <p className="text-teal-100 text-lg">Track and manage student attendance records</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "Success is the sum of small efforts, repeated day in and day out."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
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

            {/* Attendance Management Component */}
            <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <AttendanceManagement />
            </div>
          </div>
        );
      case 'analytics':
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
                    <span className="text-3xl">📊</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">Analytics Dashboard</h2>
                    <p className="text-purple-100 text-lg">Comprehensive insights into your teaching performance</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "Data is the new oil. Analytics is the combustion engine."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📈</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Avg Performance</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">87%</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✅</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Graded Assignments</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">
                      {assignments.reduce((sum, a) => sum + (a.submissions?.filter(s => s.status === 'graded').length || 0), 0)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📊</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Attendance Rate</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">94%</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">❓</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Questions Answered</h3>
                    <p className="text-3xl font-bold text-orange-500 mt-1">
                      {questions.filter(q => q.status === 'answered').length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Assignment Status Chart */}
              <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📊</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Assignment Status Overview</h3>
                </div>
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
              <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📈</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Average Performance by Subject</h3>
                </div>
                {studentPerformanceData ? (
                  <div className="h-80">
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
                  <div className="h-80 flex items-center justify-center">
                    <p className="text-gray-500">Loading chart data...</p>
                  </div>
                )}
              </div>
            </div>

            {/* Additional Analytics Charts */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Attendance Trend Chart */}
              <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📈</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Monthly Attendance Trends</h3>
                </div>
                {attendanceChartData ? (
                  <div className="h-80">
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
                  <div className="h-80 flex items-center justify-center">
                    <p className="text-gray-500">Loading chart data...</p>
                  </div>
                )}
              </div>

              {/* Question Response Time Chart */}
              <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">⏱️</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Question Response Times</h3>
                </div>
                <div className="h-80 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-orange-400 to-red-400 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <span className="text-2xl">📊</span>
                    </div>
                    <p className="text-gray-600 font-medium">Response Time Analytics</p>
                    <p className="text-sm text-gray-500 mt-2">Coming Soon</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Student Engagement Metrics */}
            <div className="chart-container bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-8">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">🎯</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Student Engagement Overview</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">📝</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800">Assignment Submissions</h4>
                      <p className="text-sm text-gray-600">Rate this month</p>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-blue-600">89%</div>
                  <div className="text-sm text-gray-500 mt-2">↑ 5% from last month</div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">❓</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800">Questions Asked</h4>
                      <p className="text-sm text-gray-600">Student engagement</p>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-green-600">{questions.length}</div>
                  <div className="text-sm text-gray-500 mt-2">Active discussions</div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-violet-50 p-6 rounded-2xl border border-purple-100">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-500 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">📚</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800">Resources Accessed</h4>
                      <p className="text-sm text-gray-600">Learning materials</p>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-purple-600">{resources.length}</div>
                  <div className="text-sm text-gray-500 mt-2">Available resources</div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'courses':
        return renderCourses();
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="floating-bg-1 absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl"></div>
        <div className="floating-bg-2 absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-pink-400/20 rounded-full blur-3xl"></div>
        <div className="floating-bg-3 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-blue-400/10 rounded-full blur-3xl"></div>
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
                  <span className="text-3xl text-white">👨‍🏫</span>
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-lg"></div>
            </div>
            <h3 className="font-bold text-xl text-gray-800 mb-1">{user.name}</h3>
            <p className="text-blue-600 font-medium mb-2">Teacher</p>
            <div className="bg-gray-50/80 rounded-xl p-3">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-800">Classes:</span> {classes.length}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-800">Students:</span> {totalStudents}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-6">
          <nav className="space-y-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: '📊' },
              { id: 'class-section', label: 'Class Section', icon: '📚' },
              { id: 'assignments', label: 'Assignments', icon: '📝' },
              { id: 'courses', label: 'Courses', icon: '🎓' },
              { id: 'schedule', label: 'Schedule', icon: '📅' },
              { id: 'analytics', label: 'Analytics', icon: '📊' },
              { id: 'resources', label: 'Resources', icon: '📚' },
              { id: 'questions', label: 'Questions', icon: '❓' },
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
                <h1 className="text-lg font-bold text-gray-800">Teacher Portal</h1>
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

      {/* Global Modals */}
      {/* Assignment Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 p-8 text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10 flex justify-between items-center">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">📝</span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-bold">
                      {editingAssignment ? 'Edit Assignment' : 'Create New Assignment'}
                    </h3>
                    <p className="text-blue-100 text-lg mt-1">
                      {editingAssignment ? 'Update assignment details' : 'Create engaging assignments for your students'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center hover:bg-white/30 transition-all duration-300 backdrop-blur-sm"
                >
                  <span className="text-2xl">✕</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitAssignment} className="p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                  <label className="block text-sm font-bold text-blue-800 mb-3">
                    Assignment Title *
                  </label>
                  <input
                    type="text"
                    value={assignmentForm.title}
                    onChange={(e) => setAssignmentForm({...assignmentForm, title: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                    placeholder="Enter assignment title"
                    required
                  />
                  <p className="text-xs text-blue-600 mt-2 font-medium">Choose a clear, descriptive title</p>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
                  <label className="block text-sm font-bold text-green-800 mb-3">
                    Status
                  </label>
                  <select
                    value={assignmentForm.status}
                    onChange={(e) => setAssignmentForm({...assignmentForm, status: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                  >
                    <option value="draft">📝 Draft - Save for later</option>
                    <option value="published">📢 Published - Students can see it</option>
                  </select>
                  <p className="text-xs text-green-600 mt-2 font-medium">Control when students can access this assignment</p>
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-2xl border border-purple-100">
                <label className="block text-sm font-bold text-purple-800 mb-3">
                  Assignment Description
                </label>
                <textarea
                  value={assignmentForm.description}
                  onChange={(e) => setAssignmentForm({...assignmentForm, description: e.target.value})}
                  rows="6"
                  className="w-full px-4 py-3 bg-white border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium resize-none"
                  placeholder="Describe the assignment objectives, requirements, and any special instructions..."
                />
                <p className="text-xs text-purple-600 mt-2 font-medium">Provide clear instructions and expectations</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-gradient-to-br from-orange-50 to-red-50 p-6 rounded-2xl border border-orange-100">
                  <label className="block text-sm font-bold text-orange-800 mb-3">
                    Class *
                  </label>
                  <select
                    value={assignmentForm.classId}
                    onChange={(e) => setAssignmentForm({...assignmentForm, classId: e.target.value, subject: ''})}
                    className="w-full px-4 py-3 bg-white border border-orange-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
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
                  <p className="text-xs text-orange-600 mt-2 font-medium">Choose the target class for this assignment</p>
                </div>

                <div className="bg-gradient-to-br from-teal-50 to-cyan-50 p-6 rounded-2xl border border-teal-100">
                  <label className="block text-sm font-bold text-teal-800 mb-3">
                    Subject *
                  </label>
                  <select
                    value={assignmentForm.subject}
                    onChange={(e) => setAssignmentForm({...assignmentForm, subject: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-teal-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium disabled:bg-gray-50 disabled:text-gray-400"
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
                  <p className="text-xs text-teal-600 mt-2 font-medium">Select the subject this assignment covers</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-gradient-to-br from-red-50 to-pink-50 p-6 rounded-2xl border border-red-100">
                  <label className="block text-sm font-bold text-red-800 mb-3">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    value={assignmentForm.dueDate}
                    onChange={(e) => setAssignmentForm({...assignmentForm, dueDate: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-red-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                    required
                  />
                  <p className="text-xs text-red-600 mt-2 font-medium">When should students submit this assignment?</p>
                </div>

                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-2xl border border-indigo-100">
                  <label className="block text-sm font-bold text-indigo-800 mb-3">
                    Release Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={assignmentForm.scheduledReleaseDate}
                    onChange={(e) => setAssignmentForm({...assignmentForm, scheduledReleaseDate: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                  />
                  <p className="text-xs text-indigo-600 mt-2 font-medium">When should students see this assignment?</p>
                </div>
              </div>

              <div className="bg-gradient-to-r from-gray-50 to-slate-50 p-6 rounded-2xl border border-gray-100">
                <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                  <span className="w-8 h-8 bg-gradient-to-br from-gray-500 to-slate-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm">ℹ️</span>
                  </span>
                  Assignment Summary
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-gray-200">
                    <div className="text-sm text-gray-600 font-medium">Target Class</div>
                    <div className="text-lg font-bold text-gray-800">
                      {assignmentForm.classId ?
                        `Class ${assignmentForm.assignedSubjects?.find(item => item.class._id === assignmentForm.classId)?.class.level || 'N/A'}` :
                        'Not selected'
                      }
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200">
                    <div className="text-sm text-gray-600 font-medium">Subject</div>
                    <div className="text-lg font-bold text-gray-800">
                      {assignmentForm.subject ?
                        assignmentForm.assignedSubjects?.find(item => item.class._id === assignmentForm.classId)?.subject.name || 'N/A' :
                        'Not selected'
                      }
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200">
                    <div className="text-sm text-gray-600 font-medium">Due In</div>
                    <div className="text-lg font-bold text-gray-800">
                      {assignmentForm.dueDate ?
                        (() => {
                          const daysLeft = Math.ceil((new Date(assignmentForm.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
                          return daysLeft > 0 ? `${daysLeft} days` : daysLeft === 0 ? 'Today' : 'Overdue';
                        })() :
                        'Not set'
                      }
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-8 py-4 text-gray-600 border border-gray-300 rounded-2xl hover:bg-gray-50 transition-all duration-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-2xl hover:from-blue-600 hover:to-purple-600 transition-all duration-300 transform hover:scale-105 shadow-xl font-bold"
                >
                  <span className="flex items-center space-x-2">
                    <span>{editingAssignment ? '✏️' : '📝'}</span>
                    <span>{editingAssignment ? 'Update Assignment' : 'Create Assignment'}</span>
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submissions Modal */}
      {showSubmissionsModal && selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-gradient-to-r from-green-600 via-teal-600 to-cyan-700 p-8 text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10 flex justify-between items-center">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">📊</span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-bold">
                      Assignment Submissions
                    </h3>
                    <p className="text-green-100 text-lg mt-1">
                      Review and grade student work for: {selectedAssignment.title}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowSubmissionsModal(false)}
                  className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center hover:bg-white/30 transition-all duration-300 backdrop-blur-sm"
                >
                  <span className="text-2xl">✕</span>
                </button>
              </div>
            </div>

            <div className="p-8">
              {/* Submission Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">📝</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-blue-800">Total Submissions</h4>
                      <p className="text-sm text-blue-600">Students submitted</p>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-blue-600">
                    {selectedAssignment.submissions?.length || 0}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">✅</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-green-800">Graded</h4>
                      <p className="text-sm text-green-600">Submissions reviewed</p>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-green-600">
                    {selectedAssignment.submissions?.filter(s => s.status === 'graded').length || 0}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-yellow-50 to-orange-50 p-6 rounded-2xl border border-yellow-100">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">⏳</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-yellow-800">Pending</h4>
                      <p className="text-sm text-yellow-600">Awaiting review</p>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-yellow-600">
                    {selectedAssignment.submissions?.filter(s => s.status !== 'graded').length || 0}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-2xl border border-purple-100">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">📊</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-purple-800">Average Grade</h4>
                      <p className="text-sm text-purple-600">Current average</p>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-purple-600">
                    {(() => {
                      const gradedSubs = selectedAssignment.submissions?.filter(s => s.status === 'graded') || [];
                      if (gradedSubs.length === 0) return '0.0';
                      const avg = gradedSubs.reduce((sum, s) => sum + parseInt(s.grade || 0), 0) / gradedSubs.length;
                      return avg.toFixed(1);
                    })()}
                  </div>
                </div>
              </div>

              {/* Submissions List */}
              <div className="space-y-6">
                {selectedAssignment.submissions && selectedAssignment.submissions.length > 0 ? (
                  selectedAssignment.submissions.map(submission => (
                    <div key={submission._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                      <div className="flex justify-between items-start mb-6">
                        <div className="flex-1">
                          <div className="flex items-center space-x-4 mb-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${
                              submission.status === 'graded'
                                ? 'bg-gradient-to-br from-green-500 to-emerald-500'
                                : 'bg-gradient-to-br from-yellow-500 to-orange-500'
                            }`}>
                              <span className="text-white text-lg">
                                {submission.status === 'graded' ? '✅' : '⏳'}
                              </span>
                            </div>
                            <div>
                              <h4 className="text-xl font-bold text-gray-800">
                                {submission.student?.name || 'Unknown Student'}
                              </h4>
                              <p className="text-gray-600 font-medium">Student ID: {submission.student?.studentId || 'N/A'}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-100">
                              <div className="text-sm text-blue-600 font-medium">Submitted</div>
                              <div className="text-lg font-bold text-blue-800">
                                {new Date(submission.submittedAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </div>
                            </div>

                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-2xl border border-green-100">
                              <div className="text-sm text-green-600 font-medium">Status</div>
                              <div className={`text-lg font-bold ${
                                submission.status === 'graded' ? 'text-green-800' : 'text-yellow-800'
                              }`}>
                                {submission.status === 'graded' ? '✅ Graded' : '⏳ Pending Review'}
                              </div>
                            </div>

                            {submission.status === 'graded' && (
                              <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-2xl border border-purple-100">
                                <div className="text-sm text-purple-600 font-medium">Grade</div>
                                <div className="text-2xl font-bold text-purple-800">
                                  {submission.grade}/100
                                </div>
                              </div>
                            )}
                          </div>

                          {submission.fileUrl && (
                            <div className="bg-gradient-to-r from-gray-50 to-slate-50 p-4 rounded-2xl border border-gray-100 mb-4">
                              <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                                  <span className="text-white text-sm">📁</span>
                                </div>
                                <div className="flex-1">
                                  <p className="text-gray-800 font-medium">Submitted File Available</p>
                                  <p className="text-sm text-gray-600">Click to download and review the submission</p>
                                </div>
                                <a
                                  href={`http://localhost:5000${submission.fileUrl}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
                                >
                                  View File
                                </a>
                              </div>
                            </div>
                          )}
                        </div>

                        {submission.status !== 'graded' && (
                          <div className="ml-6">
                            <GradeSubmissionForm
                              onGrade={(grade, feedback) => handleGradeSubmission(selectedAssignment._id, submission._id, grade, feedback)}
                            />
                          </div>
                        )}
                      </div>

                      {submission.status === 'graded' && (
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-3xl border border-green-100">
                          <div className="flex items-center space-x-3 mb-4">
                            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                              <span className="text-white text-lg">📝</span>
                            </div>
                            <div>
                              <h4 className="text-lg font-bold text-green-800">Grading Complete</h4>
                              <p className="text-green-600 text-sm font-medium">
                                Graded on {new Date(submission.gradedAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-white/80 p-4 rounded-2xl border border-green-200">
                              <div className="text-sm text-green-600 font-medium mb-2">Final Grade</div>
                              <div className="text-3xl font-bold text-green-800">{submission.grade}/100</div>
                            </div>

                            {submission.feedback && (
                              <div className="bg-white/80 p-4 rounded-2xl border border-green-200">
                                <div className="text-sm text-green-600 font-medium mb-2">Teacher Feedback</div>
                                <p className="text-green-800 leading-relaxed">{submission.feedback}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
                    <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                      <span className="text-4xl">📝</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-600 mb-3">No Submissions Yet</h3>
                    <p className="text-gray-500 text-lg max-w-md mx-auto">
                      Students haven't submitted this assignment yet. Check back later or send a reminder.
                    </p>
                    <div className="mt-6 text-6xl">🎓</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Course Creation Modal */}
      {showCourseModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-700 p-8 text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10 flex justify-between items-center">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">🎓</span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-bold">
                      {editingCourse ? 'Edit Course' : 'Create New Course'}
                    </h3>
                    <p className="text-purple-100 text-lg mt-1">
                      {editingCourse ? 'Update course details' : 'Create an engaging online course for your students'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCourseModal(false)}
                  className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center hover:bg-white/30 transition-all duration-300 backdrop-blur-sm"
                >
                  <span className="text-2xl">✕</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitCourse} className="p-8 space-y-8">
              {/* Basic Information */}
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 p-6 rounded-2xl border border-purple-100">
                <h4 className="text-lg font-bold text-purple-800 mb-4 flex items-center">
                  <span className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm">📝</span>
                  </span>
                  Basic Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-purple-800 mb-3">
                      Course Title *
                    </label>
                    <input
                      type="text"
                      value={courseForm.title}
                      onChange={(e) => setCourseForm({...courseForm, title: e.target.value})}
                      className="w-full px-4 py-3 bg-white border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                      placeholder="Enter course title"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-purple-800 mb-3">
                      Price (USD) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={courseForm.price}
                      onChange={(e) => setCourseForm({...courseForm, price: e.target.value})}
                      className="w-full px-4 py-3 bg-white border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>
                <div className="mt-6">
                  <label className="block text-sm font-bold text-purple-800 mb-3">
                    Course Description *
                  </label>
                  <textarea
                    value={courseForm.description}
                    onChange={(e) => setCourseForm({...courseForm, description: e.target.value})}
                    rows="4"
                    className="w-full px-4 py-3 bg-white border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium resize-none"
                    placeholder="Describe what students will learn in this course..."
                    required
                  />
                </div>
              </div>

              {/* Course Thumbnail */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                <h4 className="text-lg font-bold text-blue-800 mb-4 flex items-center">
                  <span className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm">🖼️</span>
                  </span>
                  Course Thumbnail
                </h4>
                <div className="space-y-4">
                  <div
                    className={`w-full h-48 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors ${
                      isDragOverThumbnail
                        ? 'border-blue-500 bg-blue-50'
                        : thumbnailFile
                        ? 'border-green-500 bg-green-50'
                        : 'border-blue-300 hover:border-blue-400'
                    }`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOverThumbnail(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDragOverThumbnail(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOverThumbnail(false);
                      const files = e.dataTransfer.files;
                      if (files.length > 0) {
                        const file = files[0];
                        if (file.type.startsWith('image/')) {
                          setThumbnailFile(file);
                        } else {
                          alert('Please select an image file for the thumbnail.');
                        }
                      }
                    }}
                    onClick={() => document.getElementById('thumbnail-input').click()}
                  >
                    <div className="text-center">
                      <div className="text-4xl mb-2">
                        {thumbnailFile ? '🖼️' : '📎'}
                      </div>
                      <p className="text-gray-600 mb-1">
                        {thumbnailFile
                          ? `Selected: ${thumbnailFile.name}`
                          : 'Click to select or drag and drop thumbnail image'
                        }
                      </p>
                      <p className="text-sm text-gray-500">
                        JPG, PNG, GIF files only (recommended: 1280x720)
                      </p>
                    </div>
                  </div>
                  <input
                    id="thumbnail-input"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setThumbnailFile(e.target.files[0])}
                    className="hidden"
                  />
                  {thumbnailFile && (
                    <div className="flex items-center justify-between bg-green-50 p-3 rounded-lg border border-green-200">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                          <span className="text-white text-sm">✓</span>
                        </div>
                        <div>
                          <p className="text-green-800 font-medium">{thumbnailFile.name}</p>
                          <p className="text-green-600 text-sm">{(thumbnailFile.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setThumbnailFile(null)}
                        className="text-red-500 hover:text-red-700 text-xl"
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Course Settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                  <h4 className="text-lg font-bold text-blue-800 mb-4 flex items-center">
                    <span className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center mr-3">
                      <span className="text-white text-sm">📚</span>
                    </span>
                    Subject & Class
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-blue-800 mb-2">
                        Subject *
                      </label>
                      <select
                        value={courseForm.subject}
                        onChange={(e) => setCourseForm({...courseForm, subject: e.target.value, class: ''})}
                        className="w-full px-4 py-3 bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                        required
                      >
                        <option value="">Select Subject</option>
                        {classes.flatMap(cls =>
                          cls.teacherAssignments
                            ?.filter(ta => String(ta.teacher._id) === String(user._id || user.id))
                            .map(ta => (
                              <option key={ta.subject._id} value={ta.subject._id}>
                                {ta.subject.name}
                              </option>
                            ))
                        ).filter((subject, index, self) =>
                          self.findIndex(s => s.props.value === subject.props.value) === index
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-blue-800 mb-2">
                        Class Level *
                      </label>
                      <select
                        value={courseForm.class}
                        onChange={(e) => setCourseForm({...courseForm, class: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                        required
                        disabled={!courseForm.subject}
                      >
                        <option value="">Select Class</option>
                        {classes
                          .filter(cls =>
                            cls.teacherAssignments?.some(ta =>
                              String(ta.teacher._id) === String(user._id || user.id) &&
                              String(ta.subject._id) === courseForm.subject
                            )
                          )
                          .map(cls => (
                            <option key={cls._id} value={cls._id}>
                              Class {cls.level} - Section {cls.section}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
                  <h4 className="text-lg font-bold text-green-800 mb-4 flex items-center">
                    <span className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center mr-3">
                      <span className="text-white text-sm">⚙️</span>
                    </span>
                    Course Settings
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-green-800 mb-2">
                        Difficulty Level
                      </label>
                      <select
                        value={courseForm.difficulty}
                        onChange={(e) => setCourseForm({...courseForm, difficulty: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-green-800 mb-2">
                        Estimated Duration (hours)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={courseForm.estimatedDuration}
                        onChange={(e) => setCourseForm({...courseForm, estimatedDuration: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                        placeholder="e.g., 10"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Course Content */}
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 p-6 rounded-2xl border border-purple-100">
                <h4 className="text-lg font-bold text-purple-800 mb-4 flex items-center">
                  <span className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm">🎥</span>
                  </span>
                  Course Videos
                </h4>
                <div className="space-y-4">
                  {courseForm.videos.map((video, index) => (
                    <div key={index} className="bg-white p-4 rounded-xl border border-purple-200">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Video Title"
                            value={video.title}
                            onChange={(e) => {
                              const newVideos = [...courseForm.videos];
                              newVideos[index].title = e.target.value;
                              setCourseForm({...courseForm, videos: newVideos});
                            }}
                            className="w-full px-3 py-2 border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 mb-2"
                          />
                          <input
                            type="text"
                            placeholder="Video Description (optional)"
                            value={video.description}
                            onChange={(e) => {
                              const newVideos = [...courseForm.videos];
                              newVideos[index].description = e.target.value;
                              setCourseForm({...courseForm, videos: newVideos});
                            }}
                            className="w-full px-3 py-2 border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 mb-2"
                          />
                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <input
                              type="number"
                              placeholder="Duration (seconds)"
                              value={video.duration}
                              onChange={(e) => {
                                const newVideos = [...courseForm.videos];
                                newVideos[index].duration = parseInt(e.target.value) || 0;
                                setCourseForm({...courseForm, videos: newVideos});
                              }}
                              className="px-3 py-2 border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                            <input
                              type="number"
                              placeholder="Order"
                              value={video.order || index + 1}
                              onChange={(e) => {
                                const newVideos = [...courseForm.videos];
                                newVideos[index].order = parseInt(e.target.value) || index + 1;
                                setCourseForm({...courseForm, videos: newVideos});
                              }}
                              className="px-3 py-2 border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                          </div>

                          {/* Video Source Toggle */}
                          <div className="mb-4">
                            <label className="block text-sm font-medium text-purple-700 mb-2">Video Source</label>
                            <div className="flex space-x-2 mb-4">
                              <button
                                type="button"
                                onClick={() => {
                                  const newVideos = [...courseForm.videos];
                                  newVideos[index].sourceType = 'file';
                                  delete newVideos[index].url;
                                  setCourseForm({...courseForm, videos: newVideos});
                                }}
                                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-300 ${
                                  video.sourceType !== 'url'
                                    ? 'bg-purple-500 text-white shadow-lg'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                              >
                                📁 Upload File
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const newVideos = [...courseForm.videos];
                                  newVideos[index].sourceType = 'url';
                                  delete newVideos[index].file;
                                  setCourseForm({...courseForm, videos: newVideos});
                                }}
                                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-300 ${
                                  video.sourceType === 'url'
                                    ? 'bg-purple-500 text-white shadow-lg'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                              >
                                🔗 Embed URL
                              </button>
                            </div>

                            {video.sourceType === 'url' ? (
                              /* Video URL Input */
                              <div className="space-y-3">
                                <input
                                  type="url"
                                  placeholder="Enter video URL (YouTube, Vimeo, etc.)"
                                  value={video.url || ''}
                                  onChange={(e) => {
                                    const newVideos = [...courseForm.videos];
                                    newVideos[index].url = e.target.value;
                                    setCourseForm({...courseForm, videos: newVideos});
                                  }}
                                  className="w-full px-4 py-3 bg-white border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                                />
                                <p className="text-xs text-purple-600 font-medium">
                                  Supported platforms: YouTube, Vimeo, Dailymotion, and direct video URLs
                                </p>
                                {video.url && isValidVideoUrl(video.url) && (
                                  <div className="mt-3 bg-green-50 p-4 rounded-xl border border-green-200">
                                    <div className="flex items-center space-x-3 mb-2">
                                      <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                                        <span className="text-white text-sm">✓</span>
                                      </div>
                                      <div>
                                        <span className="text-green-800 text-sm font-medium block">Valid {getVideoPlatform(video.url)} URL</span>
                                        <span className="text-green-600 text-xs">Video will be embedded from this source</span>
                                      </div>
                                    </div>
                                    {/* Video Preview */}
                                    <div className="mt-3 bg-white p-3 rounded-lg border border-green-300">
                                      <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                                        <div className="text-center">
                                          <div className="text-2xl mb-2">🎥</div>
                                          <p className="text-sm text-gray-600">Video Preview</p>
                                          <p className="text-xs text-gray-500 mt-1">{getVideoPlatform(video.url)} Video</p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                                {video.url && !isValidVideoUrl(video.url) && video.url.trim() !== '' && (
                                  <div className="mt-2 flex items-center space-x-3 bg-red-50 p-3 rounded-lg border border-red-200">
                                    <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                                      <span className="text-white text-sm">⚠️</span>
                                    </div>
                                    <span className="text-red-800 text-sm font-medium">Invalid video URL. Please check the format.</span>
                                  </div>
                                )}
                              </div>
                            ) : (
                              /* Video File Upload */
                              <>
                                <div
                                  className={`w-full h-32 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
                                    dragOverVideoIndex === index
                                      ? 'border-purple-500 bg-purple-50 scale-105'
                                      : video.file
                                      ? 'border-green-500 bg-green-50'
                                      : 'border-purple-300 hover:border-purple-400 hover:bg-purple-25'
                                  }`}
                                  onDragOver={(e) => {
                                    e.preventDefault();
                                    setDragOverVideoIndex(index);
                                  }}
                                  onDragLeave={(e) => {
                                    e.preventDefault();
                                    setDragOverVideoIndex(null);
                                  }}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    setDragOverVideoIndex(null);
                                    const files = e.dataTransfer.files;
                                    if (files.length > 0) {
                                      const file = files[0];
                                      const error = validateVideoFile(file);
                                      if (error) {
                                        setFileErrors(prev => ({ ...prev, [`video-${index}`]: error }));
                                        setTimeout(() => {
                                          setFileErrors(prev => {
                                            const newErrors = { ...prev };
                                            delete newErrors[`video-${index}`];
                                            return newErrors;
                                          });
                                        }, 5000);
                                      } else {
                                        const newVideos = [...courseForm.videos];
                                        newVideos[index].file = file;
                                        setCourseForm({...courseForm, videos: newVideos});
                                        setFileErrors(prev => {
                                          const newErrors = { ...prev };
                                          delete newErrors[`video-${index}`];
                                          return newErrors;
                                        });
                                      }
                                    }
                                  }}
                                  onClick={() => document.getElementById(`video-file-${index}`).click()}
                                >
                                  <div className="text-center">
                                    <div className="text-2xl mb-1">
                                      {video.file ? '🎥' : dragOverVideoIndex === index ? '📥' : '📎'}
                                    </div>
                                    <p className="text-gray-600 text-sm">
                                      {video.file
                                        ? `Selected: ${video.file.name}`
                                        : dragOverVideoIndex === index
                                        ? 'Drop video file here'
                                        : 'Click to select or drag and drop video file'
                                      }
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      MP4, AVI, MOV files (max 500MB)
                                    </p>
                                  </div>
                                </div>
                                <input
                                  id={`video-file-${index}`}
                                  type="file"
                                  accept="video/*"
                                  onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                      const newVideos = [...courseForm.videos];
                                      newVideos[index].file = file;
                                      setCourseForm({...courseForm, videos: newVideos});
                                    }
                                  }}
                                  className="hidden"
                                />
                                {fileErrors[`video-${index}`] && (
                                  <div className="mt-2 flex items-center space-x-3 bg-red-50 p-3 rounded-lg border border-red-200">
                                    <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                                      <span className="text-white text-sm">⚠️</span>
                                    </div>
                                    <span className="text-red-800 text-sm font-medium">{fileErrors[`video-${index}`]}</span>
                                  </div>
                                )}
                                {video.file && (
                                  <div className="mt-2 flex items-center justify-between bg-green-50 p-3 rounded-lg border border-green-200">
                                    <div className="flex items-center space-x-3">
                                      <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                                        <span className="text-white text-sm">✓</span>
                                      </div>
                                      <div>
                                        <span className="text-green-800 text-sm font-medium block">{video.file.name}</span>
                                        <span className="text-green-600 text-xs">{(video.file.size / (1024 * 1024)).toFixed(2)} MB</span>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newVideos = [...courseForm.videos];
                                        delete newVideos[index].file;
                                        setCourseForm({...courseForm, videos: newVideos});
                                      }}
                                      className="text-red-500 hover:text-red-700 text-sm font-medium px-3 py-1 rounded hover:bg-red-50 transition-colors"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newVideos = courseForm.videos.filter((_, i) => i !== index);
                            setCourseForm({...courseForm, videos: newVideos});
                          }}
                          className="ml-3 text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCourseForm({
                      ...courseForm,
                      videos: [...courseForm.videos, { title: '', description: '', duration: 0, order: courseForm.videos.length + 1, sourceType: 'file' }]
                    })}
                    className="w-full py-3 bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-xl hover:from-purple-600 hover:to-indigo-600 transition-all duration-300 font-medium"
                  >
                    + Add Video
                  </button>
                </div>
              </div>

              {/* Course Resources */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
                <h4 className="text-lg font-bold text-green-800 mb-4 flex items-center">
                  <span className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm">📚</span>
                  </span>
                  Course Resources
                </h4>
                <div className="space-y-4">
                  {courseForm.resources.map((resource, index) => (
                    <div key={index} className="bg-white p-4 rounded-xl border border-green-200">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Resource Title"
                            value={resource.title}
                            onChange={(e) => {
                              const newResources = [...courseForm.resources];
                              newResources[index].title = e.target.value;
                              setCourseForm({...courseForm, resources: newResources});
                            }}
                            className="w-full px-3 py-2 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 mb-2"
                          />
                          <input
                            type="text"
                            placeholder="Resource Description (optional)"
                            value={resource.description}
                            onChange={(e) => {
                              const newResources = [...courseForm.resources];
                              newResources[index].description = e.target.value;
                              setCourseForm({...courseForm, resources: newResources});
                            }}
                            className="w-full px-3 py-2 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 mb-2"
                          />
                          <input
                            type="number"
                            placeholder="Order"
                            value={resource.order || index + 1}
                            onChange={(e) => {
                              const newResources = [...courseForm.resources];
                              newResources[index].order = parseInt(e.target.value) || index + 1;
                              setCourseForm({...courseForm, resources: newResources});
                            }}
                            className="w-full px-3 py-2 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 mb-4"
                          />

                          {/* Resource File Upload */}
                          <div className="mb-4">
                            <label className="block text-sm font-medium text-green-700 mb-2">Resource File</label>
                            <div
                              className={`w-full h-32 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
                                dragOverResourceIndex === index
                                  ? 'border-green-500 bg-green-50 scale-105'
                                  : resource.file
                                  ? 'border-green-500 bg-green-50'
                                  : 'border-green-300 hover:border-green-400 hover:bg-green-25'
                              }`}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setDragOverResourceIndex(index);
                              }}
                              onDragLeave={(e) => {
                                e.preventDefault();
                                setDragOverResourceIndex(null);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                setDragOverResourceIndex(null);
                                const files = e.dataTransfer.files;
                                if (files.length > 0) {
                                  const file = files[0];
                                  const error = validateResourceFile(file);
                                  if (error) {
                                    setFileErrors(prev => ({ ...prev, [`resource-${index}`]: error }));
                                    setTimeout(() => {
                                      setFileErrors(prev => {
                                        const newErrors = { ...prev };
                                        delete newErrors[`resource-${index}`];
                                        return newErrors;
                                      });
                                    }, 5000);
                                  } else {
                                    const newResources = [...courseForm.resources];
                                    newResources[index].file = file;
                                    setCourseForm({...courseForm, resources: newResources});
                                    setFileErrors(prev => {
                                      const newErrors = { ...prev };
                                      delete newErrors[`resource-${index}`];
                                      return newErrors;
                                    });
                                  }
                                }
                              }}
                              onClick={() => document.getElementById(`resource-file-${index}`).click()}
                            >
                              <div className="text-center">
                                <div className="text-2xl mb-1">
                                  {resource.file ? '📄' : dragOverResourceIndex === index ? '📥' : '📎'}
                                </div>
                                <p className="text-gray-600 text-sm">
                                  {resource.file
                                    ? `Selected: ${resource.file.name}`
                                    : dragOverResourceIndex === index
                                    ? 'Drop resource file here'
                                    : 'Click to select or drag and drop resource file'
                                  }
                                </p>
                                <p className="text-xs text-gray-500">
                                  PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX (max 50MB)
                                </p>
                              </div>
                            </div>
                            <input
                              id={`resource-file-${index}`}
                              type="file"
                              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                              onChange={(e) => {
                                const file = e.target.files[0];
                                if (file) {
                                  const newResources = [...courseForm.resources];
                                  newResources[index].file = file;
                                  setCourseForm({...courseForm, resources: newResources});
                                }
                              }}
                              className="hidden"
                            />
                            {fileErrors[`resource-${index}`] && (
                              <div className="mt-2 flex items-center space-x-3 bg-red-50 p-3 rounded-lg border border-red-200">
                                <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                                  <span className="text-white text-sm">⚠️</span>
                                </div>
                                <span className="text-red-800 text-sm font-medium">{fileErrors[`resource-${index}`]}</span>
                              </div>
                            )}
                            {resource.file && (
                              <div className="mt-2 flex items-center justify-between bg-green-50 p-3 rounded-lg border border-green-200">
                                <div className="flex items-center space-x-3">
                                  <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                                    <span className="text-white text-sm">✓</span>
                                  </div>
                                  <div>
                                    <span className="text-green-800 text-sm font-medium block">{resource.file.name}</span>
                                    <span className="text-green-600 text-xs">{(resource.file.size / (1024 * 1024)).toFixed(2)} MB</span>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newResources = [...courseForm.resources];
                                    delete newResources[index].file;
                                    setCourseForm({...courseForm, resources: newResources});
                                  }}
                                  className="text-red-500 hover:text-red-700 text-sm font-medium px-3 py-1 rounded hover:bg-red-50 transition-colors"
                                >
                                  Remove
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newResources = courseForm.resources.filter((_, i) => i !== index);
                            setCourseForm({...courseForm, resources: newResources});
                          }}
                          className="ml-3 text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCourseForm({
                      ...courseForm,
                      resources: [...courseForm.resources, { title: '', description: '', order: courseForm.resources.length + 1 }]
                    })}
                    className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 font-medium"
                  >
                    + Add Resource
                  </button>
                </div>
              </div>

              {/* Course Quizzes */}
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-6 rounded-2xl border border-blue-100">
                <h4 className="text-lg font-bold text-blue-800 mb-4 flex items-center">
                  <span className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm">🧠</span>
                  </span>
                  Course Quizzes
                </h4>
                <div className="space-y-4">
                  {courseForm.quizzes.map((quiz, quizIndex) => (
                    <div key={quizIndex} className="bg-white p-4 rounded-xl border border-blue-200">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder="Quiz Title"
                            value={quiz.title}
                            onChange={(e) => {
                              const newQuizzes = [...courseForm.quizzes];
                              newQuizzes[quizIndex].title = e.target.value;
                              setCourseForm({...courseForm, quizzes: newQuizzes});
                            }}
                            className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                          />
                          <input
                            type="text"
                            placeholder="Quiz Description (optional)"
                            value={quiz.description}
                            onChange={(e) => {
                              const newQuizzes = [...courseForm.quizzes];
                              newQuizzes[quizIndex].description = e.target.value;
                              setCourseForm({...courseForm, quizzes: newQuizzes});
                            }}
                            className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                          />
                          <div className="grid grid-cols-2 gap-4">
                            <input
                              type="number"
                              placeholder="Passing Score (%)"
                              value={quiz.passingScore}
                              onChange={(e) => {
                                const newQuizzes = [...courseForm.quizzes];
                                newQuizzes[quizIndex].passingScore = parseInt(e.target.value) || 70;
                                setCourseForm({...courseForm, quizzes: newQuizzes});
                              }}
                              className="px-3 py-2 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="number"
                              placeholder="Time Limit (minutes)"
                              value={quiz.timeLimit}
                              onChange={(e) => {
                                const newQuizzes = [...courseForm.quizzes];
                                newQuizzes[quizIndex].timeLimit = parseInt(e.target.value) || 30;
                                setCourseForm({...courseForm, quizzes: newQuizzes});
                              }}
                              className="px-3 py-2 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newQuizzes = courseForm.quizzes.filter((_, i) => i !== quizIndex);
                            setCourseForm({...courseForm, quizzes: newQuizzes});
                          }}
                          className="ml-3 text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>

                      {/* Quiz Questions */}
                      <div className="mt-6">
                        <div className="flex items-center justify-between mb-4">
                          <h5 className="font-bold text-blue-800 flex items-center">
                            <span className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center mr-2">
                              <span className="text-white text-xs">❓</span>
                            </span>
                            Questions ({quiz.questions.length})
                          </h5>
                          <div className="text-sm text-blue-600 font-medium">
                            Total Points: {quiz.questions.reduce((sum, q) => sum + (q.points || 1), 0)}
                          </div>
                        </div>
                        {quiz.questions.map((question, qIndex) => (
                          <div key={qIndex} className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-xl mb-4 border border-blue-200/50 shadow-sm">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center space-x-2">
                                <span className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                                  {qIndex + 1}
                                </span>
                                <span className="text-blue-800 font-semibold">Question {qIndex + 1}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const newQuizzes = [...courseForm.quizzes];
                                  newQuizzes[quizIndex].questions.splice(qIndex, 1);
                                  setCourseForm({...courseForm, quizzes: newQuizzes});
                                }}
                                className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-colors"
                                title="Remove question"
                              >
                                <span className="text-sm">✕</span>
                              </button>
                            </div>

                            <div className="space-y-4">
                              <div>
                                <label className="block text-sm font-medium text-blue-700 mb-2">Question Text</label>
                                <input
                                  type="text"
                                  placeholder="Enter your question here..."
                                  value={question.question}
                                  onChange={(e) => {
                                    const newQuizzes = [...courseForm.quizzes];
                                    newQuizzes[quizIndex].questions[qIndex].question = e.target.value;
                                    setCourseForm({...courseForm, quizzes: newQuizzes});
                                  }}
                                  className="w-full px-4 py-3 bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                                />
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-blue-700 mb-3">Answer Options</label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {question.options.map((option, oIndex) => (
                                    <div key={oIndex} className="relative">
                                      <div className="flex items-center space-x-3">
                                        <input
                                          type="radio"
                                          name={`correct-${quizIndex}-${qIndex}`}
                                          checked={question.correctAnswer === oIndex}
                                          onChange={() => {
                                            const newQuizzes = [...courseForm.quizzes];
                                            newQuizzes[quizIndex].questions[qIndex].correctAnswer = oIndex;
                                            setCourseForm({...courseForm, quizzes: newQuizzes});
                                          }}
                                          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                                        />
                                        <input
                                          type="text"
                                          placeholder={`Option ${oIndex + 1}`}
                                          value={option}
                                          onChange={(e) => {
                                            const newQuizzes = [...courseForm.quizzes];
                                            newQuizzes[quizIndex].questions[qIndex].options[oIndex] = e.target.value;
                                            setCourseForm({...courseForm, quizzes: newQuizzes});
                                          }}
                                          className={`flex-1 px-3 py-2 bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 font-medium ${
                                            question.correctAnswer === oIndex
                                              ? 'border-green-500 bg-green-50 text-green-800'
                                              : 'border-blue-200 text-gray-800'
                                          }`}
                                        />
                                        {question.correctAnswer === oIndex && (
                                          <div className="absolute -top-2 -right-2 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                                            <span className="text-white text-xs">✓</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <p className="text-xs text-blue-600 mt-2 font-medium">
                                  Select the radio button next to the correct answer
                                </p>
                              </div>

                              <div className="flex items-center space-x-4 pt-2 border-t border-blue-200">
                                <div className="flex items-center space-x-2">
                                  <label className="text-sm font-medium text-blue-700">Points:</label>
                                  <input
                                    type="number"
                                    min="1"
                                    max="10"
                                    value={question.points || 1}
                                    onChange={(e) => {
                                      const newQuizzes = [...courseForm.quizzes];
                                      newQuizzes[quizIndex].questions[qIndex].points = parseInt(e.target.value) || 1;
                                      setCourseForm({...courseForm, quizzes: newQuizzes});
                                    }}
                                    className="w-16 px-2 py-1 bg-white border border-blue-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-center font-medium"
                                  />
                                </div>
                                <div className="text-sm text-blue-600 font-medium">
                                  Correct Answer: Option {question.correctAnswer + 1}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => {
                            const newQuizzes = [...courseForm.quizzes];
                            newQuizzes[quizIndex].questions.push({
                              question: '',
                              options: ['', '', '', ''],
                              correctAnswer: 0,
                              points: 1
                            });
                            setCourseForm({...courseForm, quizzes: newQuizzes});
                          }}
                          className="w-full py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-bold flex items-center justify-center space-x-2"
                        >
                          <span>➕</span>
                          <span>Add New Question</span>
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCourseForm({
                      ...courseForm,
                      quizzes: [...courseForm.quizzes, {
                        title: '',
                        description: '',
                        questions: [],
                        passingScore: 70,
                        timeLimit: 30,
                        order: courseForm.quizzes.length + 1
                      }]
                    })}
                    className="w-full py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all duration-300 font-medium"
                  >
                    + Add Quiz
                  </button>
                </div>
              </div>

              {/* Certificate Template */}
              <div className="bg-gradient-to-br from-yellow-50 to-orange-50 p-6 rounded-2xl border border-yellow-100">
                <h4 className="text-lg font-bold text-yellow-800 mb-4 flex items-center">
                  <span className="w-8 h-8 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm">🏆</span>
                  </span>
                  Certificate Template
                </h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-yellow-800 mb-2">Design Template</label>
                    <select
                      value={courseForm.certificateTemplate.design}
                      onChange={(e) => setCourseForm({
                        ...courseForm,
                        certificateTemplate: {
                          ...courseForm.certificateTemplate,
                          design: e.target.value
                        }
                      })}
                      className="w-full px-4 py-3 bg-white border border-yellow-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                    >
                      <option value="classic">Classic</option>
                      <option value="modern">Modern</option>
                      <option value="elegant">Elegant</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-yellow-800 mb-2">Custom Text (Optional)</label>
                    <textarea
                      value={courseForm.certificateTemplate.customText}
                      onChange={(e) => setCourseForm({
                        ...courseForm,
                        certificateTemplate: {
                          ...courseForm.certificateTemplate,
                          customText: e.target.value
                        }
                      })}
                      rows="3"
                      className="w-full px-4 py-3 bg-white border border-yellow-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium resize-none"
                      placeholder="Add custom congratulatory text..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-yellow-800 mb-3">Include Fields</label>
                    <div className="grid grid-cols-2 gap-4">
                      {Object.entries(courseForm.certificateTemplate.includeFields).map(([field, checked]) => (
                        <label key={field} className="flex items-center space-x-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => setCourseForm({
                              ...courseForm,
                              certificateTemplate: {
                                ...courseForm.certificateTemplate,
                                includeFields: {
                                  ...courseForm.certificateTemplate.includeFields,
                                  [field]: e.target.checked
                                }
                              }
                            })}
                            className="w-4 h-4 text-yellow-600 bg-gray-100 border-gray-300 rounded focus:ring-yellow-500"
                          />
                          <span className="text-sm font-medium text-yellow-800 capitalize">
                            {field.replace(/([A-Z])/g, ' $1').toLowerCase()}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Prerequisites */}
              <div className="bg-gradient-to-br from-orange-50 to-red-50 p-6 rounded-2xl border border-orange-100">
                <h4 className="text-lg font-bold text-orange-800 mb-4 flex items-center">
                  <span className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm">📋</span>
                  </span>
                  Prerequisites
                </h4>
                <textarea
                  value={courseForm.prerequisites.join('\n')}
                  onChange={(e) => setCourseForm({...courseForm, prerequisites: e.target.value.split('\n').filter(p => p.trim())})}
                  rows="3"
                  className="w-full px-4 py-3 bg-white border border-orange-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium resize-none"
                  placeholder="Enter prerequisites (one per line)..."
                />
              </div>

              {/* Tags */}
              <div className="bg-gradient-to-br from-teal-50 to-cyan-50 p-6 rounded-2xl border border-teal-100">
                <h4 className="text-lg font-bold text-teal-800 mb-4 flex items-center">
                  <span className="w-8 h-8 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm">🏷️</span>
                  </span>
                  Tags
                </h4>
                <input
                  type="text"
                  value={courseForm.tags.join(', ')}
                  onChange={(e) => setCourseForm({...courseForm, tags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag)})}
                  className="w-full px-4 py-3 bg-white border border-teal-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                  placeholder="Enter tags separated by commas..."
                />
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowCourseModal(false)}
                  className="px-8 py-4 text-gray-600 border border-gray-300 rounded-2xl hover:bg-gray-50 transition-all duration-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-8 py-4 bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-2xl hover:from-purple-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-xl font-bold"
                >
                  <span className="flex items-center space-x-2">
                    <span>{editingCourse ? '✏️' : '🎓'}</span>
                    <span>{editingCourse ? 'Update Course' : 'Create Course'}</span>
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherPortal;