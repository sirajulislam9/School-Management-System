import { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import RichTextEditor from './RichTextEditor';
import AddTeacherModal from './AddTeacherModal';
import AddStudentModal from './AddStudentModal';
import EditTeacherModal from './EditTeacherModal';
import EditStudentModal from './EditStudentModal';
import AddParentModal from './AddParentModal';
import EditParentModal from './EditParentModal';
import AddHolidayModal from './AddHolidayModal';
import TeacherAppointments from './TeacherAppointments';
import ClassSchedules from './ClassSchedules';
import ExamSchedules from './ExamSchedules';
import FeeManagement from './FeeManagement';
import AnalyticsDashboard from './AnalyticsDashboard';
import SettingsManagement from './SettingsManagement';
import RoleManagement from './RoleManagement';
import EventManagement from './EventManagement';
import SupportSystem from './SupportSystem';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import schoolLogo from '../assets/school-logo.png';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import { ResponsiveBar } from '@nivo/bar';
import { ResponsiveLine } from '@nivo/line';
import { ResponsivePie } from '@nivo/pie';
import Slider from 'react-slick';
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

const AdminPortal = () => {
  const { user, logout, authChecked } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('dashboard');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'detail'
  const [selectedItem, setSelectedItem] = useState(null);
  const [notices, setNotices] = useState([]);
  const [news, setNews] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isEditTeacherModalOpen, setIsEditTeacherModalOpen] = useState(false);
  const [isEditStudentModalOpen, setIsEditStudentModalOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [parents, setParents] = useState([]);
  const [isParentModalOpen, setIsParentModalOpen] = useState(false);
  const [isEditParentModalOpen, setIsEditParentModalOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [heroSliders, setHeroSliders] = useState([]);
  const [carousels, setCarousels] = useState([]);
  const [editingHeroSlider, setEditingHeroSlider] = useState(null);
  const [editingCarousel, setEditingCarousel] = useState(null);

  // Subjects state
  const [subjects, setSubjects] = useState([]);
  const [subjectForm, setSubjectForm] = useState({
    name: '',
    type: 'main',
    papers: '',
    applicableClassLevels: []
  });
  const [editingSubjectId, setEditingSubjectId] = useState(null);
  const [subjectClassFilter, setSubjectClassFilter] = useState('');
  const [subjectTypeFilter, setSubjectTypeFilter] = useState('');
  const [subjectSearchTerm, setSubjectSearchTerm] = useState('');
  const [seedingSubjects, setSeedingSubjects] = useState(false);
  const [clearingDuplicates, setClearingDuplicates] = useState(false);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [bulkOperationLoading, setBulkOperationLoading] = useState(false);

  // Routines state
  const [routines, setRoutines] = useState([]);
  const [routineForm, setRoutineForm] = useState({
    class: '',
    section: 'A',
    dayOfWeek: 'Monday',
    period: 1,
    startTime: '09:00',
    endTime: '09:45',
    subject: '',
    teacher: '',
    room: ''
  });

  // Auto-set start and end times based on period with break after 4th period
  const updateTimesForPeriod = (period) => {
    const periodTimes = {
      1: { start: '09:00', end: '09:45' },
      2: { start: '09:46', end: '10:30' },
      3: { start: '10:31', end: '11:15' },
      4: { start: '11:16', end: '12:00' },
      5: { start: '12:46', end: '13:30' }, // After 45-minute break
      6: { start: '13:31', end: '14:15' }  // After period 5
    };

    const times = periodTimes[period] || { start: '09:00', end: '09:45' };
    setRoutineForm(prev => ({
      ...prev,
      startTime: times.start,
      endTime: times.end
    }));
  };
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState(null);

  // Filter states
  const [newsTypeFilter, setNewsTypeFilter] = useState('');
  const [newsTagFilter, setNewsTagFilter] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');
  const [studentSectionFilter, setStudentSectionFilter] = useState('');
  const [noticeTypeFilter, setNoticeTypeFilter] = useState('');

  // Teacher management states
  const [teacherSearchTerm, setTeacherSearchTerm] = useState('');
  const [teacherRankFilter, setTeacherRankFilter] = useState('');
  const [teacherStatusFilter, setTeacherStatusFilter] = useState('');
  const [selectedTeachers, setSelectedTeachers] = useState([]);
  const [teacherBulkOperationLoading, setTeacherBulkOperationLoading] = useState(false);

  // Student management states
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [studentBulkOperationLoading, setStudentBulkOperationLoading] = useState(false);

  // Parent management states
  const [parentSearchTerm, setParentSearchTerm] = useState('');
  const [parentRelationshipFilter, setParentRelationshipFilter] = useState('');
  const [selectedParents, setSelectedParents] = useState([]);
  const [parentBulkOperationLoading, setParentBulkOperationLoading] = useState(false);

  // Map class levels from student format to subject format
  const mapClassLevel = (classLevel) => {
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
  };

  // Notice form state
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    content: '',
    type: 'academic',
    pinned: false,
    scheduledDate: '',
    published: true
  });

  // File attachments state
  const [selectedFiles, setSelectedFiles] = useState([]);

  // News form state
  const [newsForm, setNewsForm] = useState({
    title: '',
    content: '',
    richContent: '',
    type: 'general',
    tags: '',
    published: false,
    layout: 'single',
    scheduledDate: ''
  });
  const [selectedFeaturedImage, setSelectedFeaturedImage] = useState(null);

  // Edit state
  const [editingNoticeId, setEditingNoticeId] = useState(null);
  const [editingNewsId, setEditingNewsId] = useState(null);

  // Scroll to top when active section changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeSection]);

  useEffect(() => {
    console.log('AdminPortal - Current user:', user);
    console.log('AdminPortal - User role:', user?.role);
    console.log('AdminPortal - Token exists:', !!localStorage.getItem('token'));
    console.log('AdminPortal - Auth checked:', authChecked);

    // Only fetch data after authentication has been verified
    if (!authChecked) {
      return;
    }

    const fetchData = async () => {
      const token = localStorage.getItem('token');

      // Check if user is authenticated
      if (!user || !token) {
        setError('Please log in to access admin portal');
        setLoading(false);
        return;
      }

      try {
        const [noticesRes, newsRes, teachersRes, studentsRes, classesRes, parentsRes, holidaysRes, heroSlidersRes, carouselsRes, subjectsRes, routinesRes] = await Promise.all([
          axios.get('http://localhost:5000/api/notices', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/news/admin', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/teachers/admin', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/students', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/classes', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/parents', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/holidays', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/hero-sliders/admin', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/carousels/admin', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/subjects', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }),
          axios.get('http://localhost:5000/api/routines', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
        ]);
        setNotices(noticesRes.data);
        setNews(newsRes.data);
        setTeachers(teachersRes.data);
        setStudents(studentsRes.data);
        setClasses(classesRes.data);
        setParents(parentsRes.data);
        setHolidays(holidaysRes.data);
        setHeroSliders(heroSlidersRes.data);
        setCarousels(carouselsRes.data);
        setSubjects(subjectsRes.data);
        setRoutines(routinesRes.data);
      } catch (err) {
        console.error('AdminPortal fetch error:', err);
        if (err.response?.status === 401) {
          setError('Session expired. Please log in again.');
          // Optionally clear token and redirect to login
          localStorage.removeItem('token');
          logout();
        } else {
          setError('Failed to load data');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, logout, authChecked]);

  // Computed variables
  const filteredSubjects = subjects.filter(subject => {
    if (!routineForm.class) return true;
    return subject.applicableClassLevels && subject.applicableClassLevels.includes(routineForm.class);
  });

  // Filtered teachers for management
  const filteredTeachers = teachers.filter(teacher => {
    // Search filter
    if (teacherSearchTerm && !teacher.name.toLowerCase().includes(teacherSearchTerm.toLowerCase()) &&
        !teacher.teacherId?.toLowerCase().includes(teacherSearchTerm.toLowerCase()) &&
        !teacher.subjects?.some(subject => subject.toLowerCase().includes(teacherSearchTerm.toLowerCase()))) {
      return false;
    }
    // Rank filter
    if (teacherRankFilter && teacher.rank !== teacherRankFilter) return false;
    // Status filter
    if (teacherStatusFilter && teacher.isActive !== (teacherStatusFilter === 'active')) return false;
    return true;
  });

  // Filtered students for management
  const filteredStudents = students.filter(student => {
    // Search filter
    if (studentSearchTerm && !student.name.toLowerCase().includes(studentSearchTerm.toLowerCase()) &&
        !student.studentId?.toLowerCase().includes(studentSearchTerm.toLowerCase()) &&
        !student.email?.toLowerCase().includes(studentSearchTerm.toLowerCase())) {
      return false;
    }
    // Class filter (existing)
    if (studentClassFilter && mapClassLevel(student.class.toString()) !== studentClassFilter) return false;
    // Section filter (existing)
    if (studentSectionFilter && student.section !== studentSectionFilter) return false;
    return true;
  });

  // Filtered parents for management
  const filteredParents = parents.filter(parent => {
    // Search filter
    if (parentSearchTerm && !parent.name.toLowerCase().includes(parentSearchTerm.toLowerCase()) &&
        !parent.parentId?.toLowerCase().includes(parentSearchTerm.toLowerCase()) &&
        !parent.email?.toLowerCase().includes(parentSearchTerm.toLowerCase())) {
      return false;
    }
    // Relationship filter
    if (parentRelationshipFilter && parent.relationship !== parentRelationshipFilter) {
      return false;
    }
    return true;
  });

  // Enhanced subject filtering for subjects management
  const filteredSubjectsForManagement = subjects.filter(subject => {
    // Class filter
    if (subjectClassFilter && !subject.applicableClassLevels.includes(subjectClassFilter)) return false;
    // Type filter
    if (subjectTypeFilter && subject.type !== subjectTypeFilter) return false;
    // Search filter
    if (subjectSearchTerm && !subject.name.toLowerCase().includes(subjectSearchTerm.toLowerCase())) return false;
    return true;
  });

  const availableTeachers = teachers.filter(teacher => {
    if (!routineForm.subject) return true;
    // Filter teachers who teach the selected subject
    return teacher.subjects && teacher.subjects.includes(routineForm.subject);
  });

  // GSAP animations
  useEffect(() => {
    gsap.fromTo('.admin-card',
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

    gsap.fromTo('.admin-menu-item',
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


  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleViewItem = (item, type) => {
    setSelectedItem({ ...item, type });
    setViewMode('detail');
  };

  const handleBackToList = () => {
    setViewMode('list');
    setSelectedItem(null);
  };

  const handleTeacherUpdated = (updatedTeacher) => {
    setTeachers(prev => prev.map(teacher =>
      teacher._id === updatedTeacher._id ? updatedTeacher : teacher
    ));
  };

  const handleStudentUpdated = async () => {
    // Refresh the students list to ensure changes are visible
    try {
      const response = await axios.get('http://localhost:5000/api/students', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setStudents(response.data);
    } catch (err) {
      console.error('Error refreshing students list:', err);
    }
  };

  const handleTeacherStatusChange = async (teacherId, isActive) => {
    try {
      const response = await axios.put(`http://localhost:5000/api/teachers/${teacherId}`, {
        isActive
      }, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      setTeachers(prev => prev.map(teacher =>
        teacher._id === teacherId ? response.data : teacher
      ));

      alert(`Teacher ${isActive ? 'activated' : 'deactivated'} successfully!`);
    } catch (error) {
      console.error('Error updating teacher status:', error);
      alert('Failed to update teacher status. Please try again.');
    }
  };

  const handleStudentStatusChange = async (studentId, isActive) => {
    try {
      const response = await axios.put(`http://localhost:5000/api/students/${studentId}`, {
        isActive
      }, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      setStudents(prev => prev.map(student =>
        student._id === studentId ? response.data : student
      ));

      alert(`Student ${isActive ? 'activated' : 'deactivated'} successfully!`);
    } catch (error) {
      console.error('Error updating student status:', error);
      alert('Failed to update student status. Please try again.');
    }
  };

  const handleParentDelete = async (parentId) => {
    try {
      await axios.delete(`http://localhost:5000/api/parents/${parentId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      setParents(prev => prev.filter(parent => parent._id !== parentId));
      alert('Parent deleted successfully!');
    } catch (error) {
      console.error('Error deleting parent:', error);
      alert('Failed to delete parent. Please try again.');
    }
  };

  // Teacher management handlers
  const handleSelectAllTeachers = () => {
    if (selectedTeachers.length === filteredTeachers.length) {
      setSelectedTeachers([]);
    } else {
      setSelectedTeachers(filteredTeachers.map(t => t._id));
    }
  };

  const handleSelectTeacher = (teacherId) => {
    setSelectedTeachers(prev =>
      prev.includes(teacherId)
        ? prev.filter(id => id !== teacherId)
        : [...prev, teacherId]
    );
  };

  const handleBulkTeacherStatusChange = async (isActive) => {
    if (!window.confirm(`Are you sure you want to ${isActive ? 'activate' : 'deactivate'} ${selectedTeachers.length} teachers?`)) {
      return;
    }

    setTeacherBulkOperationLoading(true);
    try {
      const updatePromises = selectedTeachers.map(id =>
        axios.put(`http://localhost:5000/api/teachers/${id}`, { isActive }, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        })
      );

      await Promise.all(updatePromises);

      // Refresh teachers
      const response = await axios.get('http://localhost:5000/api/teachers/admin', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      setTeachers(response.data);
      setSelectedTeachers([]);
      alert(`${selectedTeachers.length} teachers ${isActive ? 'activated' : 'deactivated'} successfully!`);
    } catch (error) {
      console.error('Bulk teacher status change error:', error);
      alert('Failed to update some teachers. Please try again.');
    } finally {
      setTeacherBulkOperationLoading(false);
    }
  };

  const clearTeacherFilters = () => {
    setTeacherSearchTerm('');
    setTeacherRankFilter('');
    setTeacherStatusFilter('');
  };

  // Student management handlers
  const handleSelectAllStudents = () => {
    if (selectedStudents.length === filteredStudents.length) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(filteredStudents.map(s => s._id));
    }
  };

  const handleSelectStudent = (studentId) => {
    setSelectedStudents(prev =>
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleBulkStudentStatusChange = async (isActive) => {
    if (!window.confirm(`Are you sure you want to ${isActive ? 'activate' : 'deactivate'} ${selectedStudents.length} students?`)) {
      return;
    }

    setStudentBulkOperationLoading(true);
    try {
      const updatePromises = selectedStudents.map(id =>
        axios.put(`http://localhost:5000/api/students/${id}`, { isActive }, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        })
      );

      await Promise.all(updatePromises);

      // Refresh students
      const response = await axios.get('http://localhost:5000/api/students', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      setStudents(response.data);
      setSelectedStudents([]);
      alert(`${selectedStudents.length} students ${isActive ? 'activated' : 'deactivated'} successfully!`);
    } catch (error) {
      console.error('Bulk student status change error:', error);
      alert('Failed to update some students. Please try again.');
    } finally {
      setStudentBulkOperationLoading(false);
    }
  };

  const clearStudentFilters = () => {
    setStudentSearchTerm('');
    setStudentClassFilter('');
    setStudentSectionFilter('');
  };

  // Parent management handlers
  const handleSelectAllParents = () => {
    if (selectedParents.length === filteredParents.length) {
      setSelectedParents([]);
    } else {
      setSelectedParents(filteredParents.map(p => p._id));
    }
  };

  const handleSelectParent = (parentId) => {
    setSelectedParents(prev =>
      prev.includes(parentId)
        ? prev.filter(id => id !== parentId)
        : [...prev, parentId]
    );
  };

  const handleBulkParentDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedParents.length} parents? This action cannot be undone.`)) {
      return;
    }

    setParentBulkOperationLoading(true);
    try {
      const deletePromises = selectedParents.map(id =>
        axios.delete(`http://localhost:5000/api/parents/${id}`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        })
      );

      await Promise.all(deletePromises);

      // Refresh parents
      const response = await axios.get('http://localhost:5000/api/parents', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      setParents(response.data);
      setSelectedParents([]);
      alert(`${selectedParents.length} parents deleted successfully!`);
    } catch (error) {
      console.error('Bulk parent delete error:', error);
      alert('Failed to delete some parents. Please try again.');
    } finally {
      setParentBulkOperationLoading(false);
    }
  };

  const clearParentFilters = () => {
    setParentSearchTerm('');
    setParentRelationshipFilter('');
  };

  // Export functionality
  const exportToCSV = (data, filename, headers) => {
    const csvContent = [
      headers.join(','),
      ...data.map(item =>
        headers.map(header => {
          const value = item[header] || '';
          // Escape commas and quotes in CSV
          return `"${String(value).replace(/"/g, '""')}"`;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportTeachers = () => {
    const headers = ['name', 'teacherId', 'rank', 'educationQualification', 'researchSubject', 'contactNumber', 'subjects', 'experience', 'isActive'];
    const filename = `teachers_${new Date().toISOString().split('T')[0]}.csv`;
    exportToCSV(filteredTeachers, filename, headers);
  };

  const exportStudents = () => {
    const headers = ['name', 'studentId', 'class', 'section', 'rollNumber', 'email', 'contactNumber', 'dateOfBirth', 'gender', 'address', 'isActive'];
    const filename = `students_${new Date().toISOString().split('T')[0]}.csv`;
    exportToCSV(filteredStudents, filename, headers);
  };

  const exportParents = () => {
    const headers = ['name', 'parentId', 'relationship', 'occupation', 'email', 'phone', 'address', 'children'];
    const filename = `parents_${new Date().toISOString().split('T')[0]}.csv`;
    const dataWithChildrenCount = filteredParents.map(parent => ({
      ...parent,
      children: parent.children?.length || 0
    }));
    exportToCSV(dataWithChildrenCount, filename, headers);
  };

  const handleSubjectSubmit = async (e) => {
    e.preventDefault();

    // Validate that papers are required if Year 12 or Year 13 is selected
    if ((subjectForm.applicableClassLevels.includes('Year 12') || subjectForm.applicableClassLevels.includes('Year 13')) && !subjectForm.papers.trim()) {
      alert('Papers field is required when Year 12 or Year 13 is selected as an applicable class level.');
      return;
    }

    try {
      const url = editingSubjectId
        ? `http://localhost:5000/api/subjects/${editingSubjectId}`
        : 'http://localhost:5000/api/subjects';

      const method = editingSubjectId ? 'put' : 'post';

      // Clean the form data to remove empty papers
      const cleanFormData = { ...subjectForm };
      if (!cleanFormData.papers || typeof cleanFormData.papers !== 'string' || cleanFormData.papers.trim() === '') {
        delete cleanFormData.papers;
      } else {
        // Trim whitespace and ensure it's a valid value
        cleanFormData.papers = cleanFormData.papers.trim();
      }

      await axios[method](url, cleanFormData, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      // Refresh subjects
      const subjectsResponse = await axios.get('http://localhost:5000/api/subjects', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setSubjects(subjectsResponse.data);

      // Reset form
      setSubjectForm({
        name: '',
        type: 'main',
        papers: '',
        applicableClassLevels: []
      });
      setEditingSubjectId(null);
      setActiveSection('subjects');

      alert(editingSubjectId ? 'Subject updated successfully!' : 'Subject created successfully!');
    } catch (error) {
      console.error('Error saving subject:', error);
      alert(`Failed to save subject: ${error.response?.data?.error || error.message}`);
    }
  };

  const handleEditSubject = (subject) => {
    setSubjectForm({
      name: subject.name,
      type: subject.type,
      papers: subject.papers || '',
      applicableClassLevels: subject.applicableClassLevels
    });
    setEditingSubjectId(subject._id);
    setActiveSection('edit-subject');
  };

  const handleDeleteSubject = async (subjectId) => {
    if (window.confirm('Are you sure you want to delete this subject? This action cannot be undone.')) {
      try {
        await axios.delete(`http://localhost:5000/api/subjects/${subjectId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });

        // Refresh subjects
        const subjectsResponse = await axios.get('http://localhost:5000/api/subjects', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        setSubjects(subjectsResponse.data);
      } catch (error) {
        console.error('Failed to delete subject:', error);
        alert('Failed to delete subject. Please try again.');
      }
    }
  };

  const handleClassLevelToggle = (level) => {
    setSubjectForm(prev => {
      const newLevels = prev.applicableClassLevels.includes(level)
        ? prev.applicableClassLevels.filter(l => l !== level)
        : [...prev.applicableClassLevels, level];

      // Clear papers if Year 12 or Year 13 is not selected
      const newPapers = newLevels.includes('Year 12') || newLevels.includes('Year 13') ? prev.papers : '';

      return {
        ...prev,
        applicableClassLevels: newLevels,
        papers: newPapers
      };
    });
  };

  // Bulk operations handlers
  const handleSelectAllSubjects = () => {
    if (selectedSubjects.length === filteredSubjectsForManagement.length) {
      setSelectedSubjects([]);
    } else {
      setSelectedSubjects(filteredSubjectsForManagement.map(s => s._id));
    }
  };

  const handleSelectSubject = (subjectId) => {
    setSelectedSubjects(prev =>
      prev.includes(subjectId)
        ? prev.filter(id => id !== subjectId)
        : [...prev, subjectId]
    );
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedSubjects.length} subjects? This action cannot be undone.`)) {
      return;
    }

    setBulkOperationLoading(true);
    try {
      const deletePromises = selectedSubjects.map(id =>
        axios.delete(`http://localhost:5000/api/subjects/${id}`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        })
      );

      await Promise.all(deletePromises);

      // Refresh subjects
      const subjectsResponse = await axios.get('http://localhost:5000/api/subjects', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      setSubjects(subjectsResponse.data);
      setSelectedSubjects([]);
      alert(`${selectedSubjects.length} subjects deleted successfully!`);
    } catch (error) {
      console.error('Bulk delete error:', error);
      alert('Failed to delete some subjects. Please try again.');
    } finally {
      setBulkOperationLoading(false);
    }
  };

  const handleBulkEdit = async (updates) => {
    setBulkOperationLoading(true);
    try {
      const updatePromises = selectedSubjects.map(id =>
        axios.put(`http://localhost:5000/api/subjects/${id}`, updates, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        })
      );

      await Promise.all(updatePromises);

      // Refresh subjects
      const subjectsResponse = await axios.get('http://localhost:5000/api/subjects', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      setSubjects(subjectsResponse.data);
      setSelectedSubjects([]);
      alert(`${selectedSubjects.length} subjects updated successfully!`);
    } catch (error) {
      console.error('Bulk edit error:', error);
      alert('Failed to update some subjects. Please try again.');
    } finally {
      setBulkOperationLoading(false);
    }
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSubjectClassFilter('');
    setSubjectTypeFilter('');
    setSubjectSearchTerm('');
  };

  const handleRoutineSubmit = async (e) => {
    e.preventDefault();

    // Debug logging
    console.log('Submitting routine form:', routineForm);
    console.log('Available teachers:', teachers.length);
    console.log('Available subjects:', subjects.length);
    console.log('Filtered subjects:', filteredSubjects.length);

    // Validate required fields
    if (!routineForm.class || !routineForm.section || !routineForm.subject || !routineForm.teacher || !routineForm.room) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      // Check if class exists, if not, create it
      let classExists = classes.find(cls => cls.level === routineForm.class);
      if (!classExists) {
        // Create the class with applicable subjects
        const className = `Class ${routineForm.class}`;
        const applicableSubjects = subjects.filter(subject =>
          subject.applicableClassLevels && subject.applicableClassLevels.includes(routineForm.class)
        ).map(s => s._id);

        const classResponse = await axios.post('http://localhost:5000/api/classes', {
          name: className,
          level: routineForm.class,
          subjects: applicableSubjects
        }, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        console.log('Class created:', classResponse.data);

        // Refresh classes
        const classesResponse = await axios.get('http://localhost:5000/api/classes', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        setClasses(classesResponse.data);
        classExists = classesResponse.data.find(cls => cls.level === routineForm.class);
      }

      const response = await axios.post('http://localhost:5000/api/routines', routineForm, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      console.log('Routine created successfully:', response.data);

      // Refresh routines
      const routinesResponse = await axios.get('http://localhost:5000/api/routines', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setRoutines(routinesResponse.data);

      // Reset form
      setRoutineForm({
        class: '',
        section: 'A',
        dayOfWeek: 'Monday',
        period: 1,
        startTime: '09:00',
        endTime: '09:45',
        subject: '',
        teacher: '',
        room: ''
      });

      setActiveSection('routines');
      alert('Routine created successfully!');
    } catch (error) {
      console.error('Error creating routine:', error);
      console.error('Error response:', error.response?.data);
      alert(`Failed to create routine: ${error.response?.data?.error || error.message}`);
    }
  };



  const handleRoutineUpdated = (updatedRoutine) => {
    setRoutines(prev => prev.map(routine =>
      routine._id === updatedRoutine._id ? updatedRoutine : routine
    ));
  };

  const handleHolidayAdded = (newHoliday) => {
    setHolidays(prev => [...prev, newHoliday]);
  };

  const handleHolidayUpdated = (updatedHoliday) => {
    setHolidays(prev => prev.map(holiday =>
      holiday._id === updatedHoliday._id ? updatedHoliday : holiday
    ));
  };




  const handleEditHoliday = (holiday) => {
    setEditingHoliday(holiday);
    setIsHolidayModalOpen(true);
  };

  const handleDeleteHoliday = async (holidayId) => {
    if (!window.confirm('Are you sure you want to delete this holiday?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/holidays/${holidayId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      setHolidays(prev => prev.filter(holiday => holiday._id !== holidayId));
      alert('Holiday deleted successfully!');
    } catch (error) {
      console.error('Error deleting holiday:', error);
      alert('Failed to delete holiday');
    }
  };

  const handleClearDuplicates = async () => {
    if (!window.confirm('Are you sure you want to clear duplicate subjects? This will keep one copy of each duplicate and remove the rest.')) {
      return;
    }

    setClearingDuplicates(true);
    try {
      const response = await axios.delete('http://localhost:5000/api/subjects/clear-duplicates', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      alert(response.data.message);

      // Refresh subjects
      const subjectsResponse = await axios.get('http://localhost:5000/api/subjects', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setSubjects(subjectsResponse.data);
    } catch (error) {
      console.error('Failed to clear duplicates:', error);
      alert('Failed to clear duplicates. Please try again.');
    } finally {
      setClearingDuplicates(false);
    }
  };

  // Edit Notice
  const handleEditNotice = (notice) => {
    console.log('handleEditNotice called with notice:', notice);
    setNoticeForm({
      title: notice.title,
      content: notice.content,
      type: notice.type,
      pinned: notice.pinned,
      scheduledDate: notice.scheduledDate ? new Date(notice.scheduledDate).toISOString().slice(0, 16) : '',
      published: notice.published
    });
    setSelectedFiles([]); // Clear files for edit
    setEditingNoticeId(notice._id);
    setActiveSection('edit-notice');
  };

  // Delete Notice
  const handleDeleteNotice = async (noticeId) => {
    if (window.confirm('Are you sure you want to delete this notice? This action cannot be undone.')) {
      try {
        await axios.delete(`http://localhost:5000/api/notices/${noticeId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        // Refresh notices
        const response = await axios.get('http://localhost:5000/api/notices', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        setNotices(response.data);
      } catch (err) {
        console.error('Failed to delete notice:', err);
        alert('Failed to delete notice. Please try again.');
      }
    }
  };

  // Edit News
  const handleEditNews = (newsItem) => {
    setNewsForm({
      title: newsItem.title,
      content: newsItem.content,
      richContent: newsItem.richContent || '',
      type: newsItem.type,
      tags: newsItem.tags ? newsItem.tags.join(', ') : '',
      published: newsItem.published,
      layout: newsItem.layout || 'single',
      scheduledDate: newsItem.scheduledDate ? new Date(newsItem.scheduledDate).toISOString().slice(0, 16) : ''
    });
    setSelectedFeaturedImage(null); // Clear image for edit
    setEditingNewsId(newsItem._id);
    setActiveSection('edit-news');
  };

  // Delete News
  const handleDeleteNews = async (newsId) => {
    if (window.confirm('Are you sure you want to delete this news article? This action cannot be undone.')) {
      try {
        await axios.delete(`http://localhost:5000/api/news/${newsId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        // Refresh news
        const response = await axios.get('http://localhost:5000/api/news/admin', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        setNews(response.data);
      } catch (err) {
        console.error('Failed to delete news:', err);
        alert('Failed to delete news article. Please try again.');
      }
    }
  };

  const handleNoticeSubmit = async (e) => {
    e.preventDefault();

    // Validate scheduling
    if (!noticeForm.published && noticeForm.scheduledDate !== undefined && !noticeForm.scheduledDate) {
      alert('Please select a date and time for scheduling.');
      return;
    }

    try {
      console.log('Submitting notice form:', { noticeForm, editingNoticeId, selectedFiles });

      const formData = new FormData();

      // Add form fields
      formData.append('title', noticeForm.title);
      formData.append('content', noticeForm.content);
      formData.append('type', noticeForm.type);
      formData.append('pinned', noticeForm.pinned.toString());
      formData.append('published', noticeForm.published.toString());

      // Add scheduled date if provided
      if (noticeForm.scheduledDate) {
        formData.append('scheduledDate', noticeForm.scheduledDate);
      }

      // Add files only for new notices or if new files are selected
      if (!editingNoticeId || selectedFiles.length > 0) {
        selectedFiles.forEach((file) => {
          formData.append('attachments', file);
        });
      }

      const url = editingNoticeId
        ? `http://localhost:5000/api/notices/${editingNoticeId}`
        : 'http://localhost:5000/api/notices';

      const method = editingNoticeId ? 'put' : 'post';

      console.log('Making API call:', { method, url });

      const response = await axios[method](url, formData, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      console.log('API response:', response);

      // Refresh notices
      const noticesResponse = await axios.get('http://localhost:5000/api/notices', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setNotices(noticesResponse.data);

      // Reset form and state
      setNoticeForm({
        title: '',
        content: '',
        type: 'academic',
        pinned: false,
        scheduledDate: '',
        published: true
      });
      setSelectedFiles([]);
      setEditingNoticeId(null);
      setActiveSection('notices');

      alert(editingNoticeId ? 'Notice updated successfully!' : 'Notice created successfully!');
    } catch (err) {
      console.error('Failed to save notice:', err);
      alert(`Failed to save notice: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleNewsSubmit = async (e) => {
    e.preventDefault();

    // Validate scheduling
    if (!newsForm.published && newsForm.scheduledDate !== undefined && !newsForm.scheduledDate) {
      alert('Please select a date and time for scheduling.');
      return;
    }

    try {
      console.log('Submitting news form:', { newsForm, editingNewsId, selectedFeaturedImage });

      const formData = new FormData();

      // Add text fields
      Object.keys(newsForm).forEach(key => {
        if (key === 'tags') {
          formData.append(key, newsForm[key].split(',').map(tag => tag.trim()).join(','));
        } else if (key === 'scheduledDate' && newsForm[key]) {
          formData.append(key, newsForm[key]);
        } else if (key !== 'scheduledDate') {
          formData.append(key, newsForm[key]);
        }
      });

      // Add featured image if selected
      if (selectedFeaturedImage) {
        formData.append('featuredImage', selectedFeaturedImage);
      }

      const url = editingNewsId
        ? `http://localhost:5000/api/news/${editingNewsId}`
        : 'http://localhost:5000/api/news';

      const method = editingNewsId ? 'put' : 'post';

      console.log('Making API call:', { method, url });

      const response = await axios[method](url, formData, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      console.log('API response:', response);

      // Refresh news
      const newsResponse = await axios.get('http://localhost:5000/api/news/admin', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setNews(newsResponse.data);

      // Reset form and state
      setNewsForm({
        title: '',
        content: '',
        richContent: '',
        type: 'general',
        tags: '',
        published: false,
        layout: 'single'
      });
      setSelectedFeaturedImage(null);
      setEditingNewsId(null);
      setActiveSection('news');

      alert(editingNewsId ? 'News updated successfully!' : 'News created successfully!');
    } catch (err) {
      console.error('Failed to save news:', err);
      alert(`Failed to save news: ${err.response?.data?.error || err.message}`);
    }
  };

  // Wait for authentication check to complete before showing access denied
  if (!authChecked) {
    return (
      <div className="text-center mt-10 p-8">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 max-w-md mx-auto">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-bold text-blue-800 mb-4">Verifying Authentication</h2>
          <p className="text-blue-600">
            Please wait while we verify your session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center mt-10 p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
          <h2 className="text-xl font-bold text-red-800 mb-4">Access Denied</h2>
          <p className="text-red-600 mb-4">
            You need to be logged in to access this page.
          </p>
          <p className="text-sm text-gray-500">
            Current user: Not logged in
          </p>
        </div>
      </div>
    );
  }

  // Define role permissions
  const rolePermissions = {
    'Super Admin': ['dashboard', 'teachers', 'students', 'parents', 'subjects', 'appoint-teachers', 'routines', 'exam-schedules', 'fees', 'notices', 'news', 'hero-sliders', 'carousels', 'holidays', 'events', 'support', 'analytics', 'settings', 'role-management'],
    'admin': ['dashboard', 'teachers', 'students', 'parents', 'notices', 'news', 'hero-sliders', 'carousels', 'holidays', 'events', 'support'],
    'academic_manager': ['dashboard', 'subjects', 'appoint-teachers', 'routines', 'exam-schedules', 'fees']
  };

  const userPermissions = rolePermissions[user.role] || ['dashboard'];

  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  const renderContent = () => {
    if (viewMode === 'detail' && selectedItem) {
      return (
        <div>
          <div className="flex items-center mb-6">
            <button
              onClick={handleBackToList}
              className="mr-4 text-blue-600 hover:text-blue-800"
            >
              ← Back
            </button>
            <h2 className="text-2xl font-bold">View {selectedItem.type}</h2>
          </div>

          <div className="bg-white p-8 rounded-lg shadow">
            {selectedItem.type === 'notice' && (
              <div>
                <h3 className="text-3xl font-bold mb-4">{selectedItem.title}</h3>
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <span className={`px-3 py-1 rounded text-sm font-medium ${
                    selectedItem.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                    selectedItem.type === 'teacher' ? 'bg-green-100 text-green-800' :
                    'bg-purple-100 text-purple-800'
                  }`}>
                    {selectedItem.type}
                  </span>
                  {selectedItem.pinned && (
                    <span className="px-3 py-1 rounded text-sm bg-red-100 text-red-800">
                      📌 Pinned
                    </span>
                  )}
                </div>
                <div className="prose max-w-none mb-6">
                  <p className="text-gray-700 text-lg leading-relaxed">{selectedItem.content}</p>
                </div>
                {selectedItem.attachments && selectedItem.attachments.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-lg font-semibold mb-3">Attachments:</h4>
                    <div className="space-y-2">
                      {selectedItem.attachments.map((attachment, index) => (
                        <div key={index} className="flex items-center space-x-2 p-3 bg-gray-50 rounded">
                          <span className="text-2xl">📎</span>
                          <div>
                            <p className="font-medium">{attachment.filename}</p>
                            <p className="text-sm text-gray-500">{attachment.size} bytes</p>
                          </div>
                          <a
                            href={`http://localhost:5000/api/notices/download/${attachment.filename}`}
                            className="ml-auto px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                          >
                            Download
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="text-sm text-gray-500 border-t pt-4">
                  <p>Created: {new Date(selectedItem.createdAt || Date.now()).toLocaleDateString()}</p>
                  {selectedItem.updatedAt && selectedItem.updatedAt !== selectedItem.createdAt && (
                    <p>Last updated: {new Date(selectedItem.updatedAt).toLocaleDateString()}</p>
                  )}
                </div>
              </div>
            )}

            {selectedItem.type === 'news' && (
              <div>
                <h3 className="text-3xl font-bold mb-4">{selectedItem.title}</h3>
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <span className={`px-3 py-1 rounded text-sm font-medium ${
                    selectedItem.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                    selectedItem.type === 'event' ? 'bg-green-100 text-green-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {selectedItem.type}
                  </span>
                  {selectedItem.layout && (
                    <span className="px-3 py-1 rounded text-sm bg-purple-100 text-purple-800">
                      {selectedItem.layout}
                    </span>
                  )}
                  {selectedItem.published ? (
                    <span className="px-3 py-1 rounded text-sm bg-green-100 text-green-800">
                      Published
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded text-sm bg-yellow-100 text-yellow-800">
                      Draft
                    </span>
                  )}
                </div>
                {selectedItem.featuredImage && (
                  <img
                    src={`http://localhost:5000/api/news/image/${selectedItem.featuredImage.filename}`}
                    alt={selectedItem.title}
                    className="w-full max-w-2xl h-64 object-cover rounded-lg mb-6"
                  />
                )}
                <div className="prose max-w-none mb-6">
                  <div dangerouslySetInnerHTML={{ __html: selectedItem.richContent || selectedItem.content }} />
                </div>
                {selectedItem.tags && selectedItem.tags.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-lg font-semibold mb-3">Tags:</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedItem.tags.map(tag => (
                        <span key={tag} className="px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="text-sm text-gray-500 border-t pt-4">
                  <p>Created: {new Date(selectedItem.createdAt || Date.now()).toLocaleDateString()}</p>
                  {selectedItem.updatedAt && selectedItem.updatedAt !== selectedItem.createdAt && (
                    <p>Last updated: {new Date(selectedItem.updatedAt).toLocaleDateString()}</p>
                  )}
                </div>
              </div>
            )}

            {selectedItem.type === 'parent' && (
              <div>
                <div className="flex items-start space-x-6 mb-6">
                  <div className="w-32 h-32 bg-gradient-to-br from-green-100 to-green-200 rounded-lg flex items-center justify-center">
                    <span className="text-6xl text-green-400">👨‍👩‍👧‍👦</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-3xl font-bold mb-2">{selectedItem.name}</h3>
                    <div className="bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded inline-block mb-4">
                      {selectedItem.parentId || `PA-${selectedItem._id?.slice(-4).toUpperCase()}`}
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-semibold">Relationship:</p>
                        <p>{selectedItem.relationship}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Occupation:</p>
                        <p>{selectedItem.occupation}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Email:</p>
                        <p>{selectedItem.email}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Phone:</p>
                        <p>{selectedItem.phone}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="font-semibold">Address:</p>
                        <p>{selectedItem.address}</p>
                      </div>
                    </div>
                  </div>
                </div>
                {selectedItem.children && selectedItem.children.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-xl font-semibold mb-4">Children ({selectedItem.children.length})</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedItem.children.map((child, index) => (
                        <div key={index} className="bg-gray-50 p-4 rounded-lg">
                          <h5 className="font-semibold">{child.name}</h5>
                          <p className="text-sm text-gray-600">Class {child.class} - Section {child.section}</p>
                          <p className="text-sm text-gray-600">Roll: {child.rollNumber}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="text-sm text-gray-500 border-t pt-4">
                  <p>Joined: {new Date(selectedItem.createdAt || Date.now()).toLocaleDateString()}</p>
                </div>
              </div>
            )}

            {selectedItem.type === 'student' && (
              <div>
                <div className="flex items-start space-x-6 mb-6">
                  {selectedItem.profilePhoto ? (
                    <img
                      src={`http://localhost:5000/api/students/photo/${selectedItem.profilePhoto.filename}`}
                      alt={selectedItem.name}
                      className="w-32 h-32 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-32 h-32 bg-gradient-to-br from-green-100 to-green-200 rounded-lg flex items-center justify-center">
                      <span className="text-6xl text-green-400">👨‍🎓</span>
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="text-3xl font-bold mb-2">{selectedItem.name}</h3>
                    <div className="bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded inline-block mb-4">
                      {selectedItem.studentId}
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-semibold">Class:</p>
                        <p>Class {selectedItem.class} - Section {selectedItem.section}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Roll Number:</p>
                        <p>{selectedItem.rollNumber}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Email:</p>
                        <p>{selectedItem.email}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Contact:</p>
                        <p>{selectedItem.contactNumber}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Date of Birth:</p>
                        <p>{new Date(selectedItem.dateOfBirth).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Gender:</p>
                        <p>{selectedItem.gender}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="font-semibold">Address:</p>
                        <p>{selectedItem.address}</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="text-sm text-gray-500 border-t pt-4">
                  <p>Joined: {new Date(selectedItem.createdAt || Date.now()).toLocaleDateString()}</p>
                </div>
              </div>
            )}

            {selectedItem.type === 'teacher' && (
              <div>
                <div className="flex items-start space-x-6 mb-6">
                  {selectedItem.profilePhoto ? (
                    <img
                      src={`http://localhost:5000/api/teachers/photo/${selectedItem.profilePhoto.filename}`}
                      alt={selectedItem.name}
                      className="w-32 h-32 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center">
                      <span className="text-6xl text-blue-400">👨‍🏫</span>
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="text-3xl font-bold mb-2">{selectedItem.name}</h3>
                    <div className="bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded inline-block mb-2">
                      {selectedItem.teacherId || `TE-${selectedItem._id?.slice(-4).toUpperCase()}`}
                    </div>
                    {selectedItem.rank && (
                      <div className="bg-purple-100 text-purple-800 text-sm px-3 py-1 rounded inline-block mb-4 mx-2">
                        {selectedItem.rank}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                      <div>
                        <p className="font-semibold">Qualification:</p>
                        <p>{selectedItem.educationQualification}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Experience:</p>
                        <p>{selectedItem.experience} years</p>
                      </div>
                      <div>
                        <p className="font-semibold">Contact:</p>
                        <p>{selectedItem.contactNumber}</p>
                      </div>
                      <div>
                        <p className="font-semibold">Research Subject:</p>
                        <p>{selectedItem.researchSubject}</p>
                      </div>
                    </div>
                    {selectedItem.subjects && selectedItem.subjects.length > 0 && (
                      <div>
                        <p className="font-semibold mb-2">Subjects:</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedItem.subjects.map(subject => (
                            <span key={typeof subject === 'object' ? subject._id : subject} className="px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
                              {typeof subject === 'object' ? subject.name : subject}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-sm text-gray-500 border-t pt-4">
                  <p>Joined: {new Date(selectedItem.createdAt || Date.now()).toLocaleDateString()}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    switch (activeSection) {
      case 'dashboard': {
        // Calculate breakdowns (keeping for potential future use)
        const noticeBreakdown = notices.reduce((acc, notice) => {
          acc[notice.type] = (acc[notice.type] || 0) + 1;
          return acc;
        }, {});

        const newsBreakdown = news.reduce((acc, item) => {
          acc[item.type] = (acc[item.type] || 0) + 1;
          return acc;
        }, {});

        // Use the breakdowns to avoid linting errors
        console.log('Notice breakdown:', noticeBreakdown);
        console.log('News breakdown:', newsBreakdown);

        const teacherBreakdown = teachers.reduce((acc, teacher) => {
          acc[teacher.rank] = (acc[teacher.rank] || 0) + 1;
          return acc;
        }, {});

        const studentBreakdown = students.reduce((acc, student) => {
          const classLevel = student.class.toString();
          acc[classLevel] = (acc[classLevel] || 0) + 1;
          return acc;
        }, {});

        // Prepare data for charts
        const teacherChartData = Object.entries(teacherBreakdown).map(([rank, count]) => ({
          rank: rank.replace(' ', '\n'),
          count,
          color: rank === 'Principal' ? '#8B5CF6' :
                 rank === 'Vice Principal' ? '#A855F7' :
                 rank === 'Senior Teacher' ? '#C084FC' :
                 rank === 'Associate Teacher' ? '#DDD6FE' : '#a09bb6ff'
        }));

        const studentChartData = Object.entries(studentBreakdown).map(([classLevel, count]) => ({
          class: classLevel,
          students: count
        }));

        // Use studentChartData in the chart
        console.log('Student chart data:', studentChartData);

        const genderBreakdown = students.reduce((acc, student) => {
          acc[student.gender] = (acc[student.gender] || 0) + 1;
          return acc;
        }, {});

        const genderChartData = [
          {
            id: 'Male',
            label: 'Male',
            value: genderBreakdown['Male'] || 0,
            color: '#3B82F6'
          },
          {
            id: 'Female',
            label: 'Female',
            value: genderBreakdown['Female'] || 0,
            color: '#EC4899'
          }
        ];

        const chartOptions = {
          responsive: true,
          plugins: {
            legend: {
              position: 'top',
            },
            title: {
              display: true,
              text: 'Student Distribution by Class',
            },
          },
        };

        const studentBarData = {
          labels: Object.keys(studentBreakdown),
          datasets: [
            {
              label: 'Number of Students',
              data: Object.values(studentBreakdown),
              backgroundColor: 'rgba(59, 130, 246, 0.8)',
              borderColor: 'rgba(59, 130, 246, 1)',
              borderWidth: 1,
            },
          ],
        };

        return (
          <div className="space-y-8">
            <h2 className="text-3xl font-heading font-bold text-gray-800">Admin Dashboard</h2>

            {/* Welcome Section */}
            <div className="bg-gradient-to-r from-red-600 via-pink-600 to-purple-700 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden mb-8">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">👑</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">Welcome back, {user.name}!</h2>
                    <p className="text-red-100 text-lg">Manage your school administration with ease</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "The function of education is to teach one to think intensively and to think critically."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="admin-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">👨‍🏫</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Teachers</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">{teachers.length}</p>
                  </div>
                </div>
              </div>

              <div className="admin-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">👨‍🎓</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Students</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">{students.length}</p>
                  </div>
                </div>
              </div>

              <div className="admin-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">👨‍👩‍👧‍👦</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Parents</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">{parents.length}</p>
                  </div>
                </div>
              </div>

              <div className="admin-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📚</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Subjects</h3>
                    <p className="text-3xl font-bold text-orange-500 mt-1">{subjects.length}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Content Analytics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              {/* Notices */}
              <div className="admin-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📢</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Content Analytics</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-blue-500 rounded-full mr-3"></div>
                      <span className="font-medium">Total Notices</span>
                    </div>
                    <span className="text-2xl font-bold text-blue-600">{notices.length}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-green-500 rounded-full mr-3"></div>
                      <span className="font-medium">Total News</span>
                    </div>
                    <span className="text-2xl font-bold text-green-600">{news.length}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-purple-50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-purple-500 rounded-full mr-3"></div>
                      <span className="font-medium">Published Content</span>
                    </div>
                    <span className="text-2xl font-bold text-purple-600">
                      {notices.filter(n => n.published).length + news.filter(n => n.published).length}
                    </span>
                  </div>
                </div>
              </div>

              {/* System Health */}
              <div className="admin-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">⚡</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">System Health</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-green-500 rounded-full mr-3"></div>
                      <span className="font-medium">Active Classes</span>
                    </div>
                    <span className="text-2xl font-bold text-green-600">{classes.length}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-blue-500 rounded-full mr-3"></div>
                      <span className="font-medium">Class Routines</span>
                    </div>
                    <span className="text-2xl font-bold text-blue-600">{routines.length}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-orange-50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-orange-500 rounded-full mr-3"></div>
                      <span className="font-medium">Hero Sliders</span>
                    </div>
                    <span className="text-2xl font-bold text-orange-600">{heroSliders.length}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Analytics Charts */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Student Distribution Chart */}
              <div className="admin-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📊</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Student Distribution by Class</h3>
                </div>
                <div className="h-80">
                  <Bar data={studentBarData} options={chartOptions} />
                </div>
              </div>

              {/* Teacher Distribution Chart */}
              <div className="admin-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">👨‍🏫</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Teacher Distribution by Rank</h3>
                </div>
                <div className="h-80">
                  <ResponsiveBar
                    data={teacherChartData}
                    keys={['count']}
                    indexBy="rank"
                    margin={{ top: 20, right: 30, bottom: 50, left: 60 }}
                    padding={0.3}
                    colors={(d) => d.data.color}
                    axisBottom={{
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                      legend: 'Teacher Rank',
                      legendPosition: 'middle',
                      legendOffset: 40
                    }}
                    axisLeft={{
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                      legend: 'Count',
                      legendPosition: 'middle',
                      legendOffset: -50
                    }}
                    labelSkipWidth={12}
                    labelSkipHeight={12}
                    animate={true}
                    motionStiffness={90}
                    motionDamping={15}
                  />
                </div>
              </div>

              {/* Gender Distribution Pie Chart */}
              <div className="admin-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">👥</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Student Gender Distribution</h3>
                </div>
                <div className="h-80">
                  <ResponsivePie
                    data={genderChartData}
                    margin={{ top: 40, right: 80, bottom: 80, left: 80 }}
                    innerRadius={0.5}
                    padAngle={0.7}
                    cornerRadius={3}
                    activeOuterRadiusOffset={8}
                    colors={{ datum: 'data.color' }}
                    borderWidth={1}
                    borderColor={{ from: 'color', modifiers: [['darker', 0.2]] }}
                    arcLinkLabelsSkipAngle={10}
                    arcLinkLabelsTextColor="#333333"
                    arcLinkLabelsThickness={2}
                    arcLinkLabelsColor={{ from: 'color' }}
                    arcLabelsSkipAngle={10}
                    arcLabelsTextColor={{ from: 'color', modifiers: [['darker', 2]] }}
                    animate={true}
                    motionStiffness={90}
                    motionDamping={15}
                    legends={[
                      {
                        anchor: 'bottom',
                        direction: 'row',
                        justify: false,
                        translateX: 0,
                        translateY: 56,
                        itemsSpacing: 0,
                        itemWidth: 100,
                        itemHeight: 18,
                        itemTextColor: '#999',
                        itemDirection: 'left-to-right',
                        itemOpacity: 1,
                        symbolSize: 18,
                        symbolShape: 'circle',
                        effects: [
                          {
                            on: 'hover',
                            style: {
                              itemTextColor: '#000'
                            }
                          }
                        ]
                      }
                    ]}
                  />
                </div>
              </div>

              {/* Performance Trend Chart */}
              <div className="admin-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📈</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800">Performance Trend</h3>
                </div>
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
                        label: 'System Activity',
                        data: [65, 78, 82, 75, 88, 92, 85],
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
            </div>
          </div>
        );
      }
      case 'notices': {
        const filteredNotices = notices.filter(notice => {
          if (noticeTypeFilter && notice.type !== noticeTypeFilter) return false;
          return true;
        });

        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-between items-center mb-8">
              <motion.h2
                className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                Manage Notices
              </motion.h2>
              <motion.div
                className="flex space-x-3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
              >
                <motion.button
                  onClick={() => setActiveSection('add-notice')}
                  className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center space-x-2">
                    <span>+</span>
                    <span>Add Notice</span>
                  </span>
                </motion.button>
              </motion.div>
            </div>

            {/* Filters */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Type</label>
                  <select
                    value={noticeTypeFilter}
                    onChange={(e) => setNoticeTypeFilter(e.target.value)}
                    className="px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">All Types</option>
                    <option value="general">General</option>
                    <option value="administrative">Administrative</option>
                    <option value="academic">Academic</option>
                    <option value="teacher">Teacher</option>
                    <option value="parent">Parent</option>
                    <option value="student">Student</option>
                  </select>
                </div>
                <motion.button
                  onClick={() => setNoticeTypeFilter('')}
                  className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-600 hover:to-gray-700 shadow-lg transition-all duration-300"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Clear Filter
                </motion.button>
              </div>
            </motion.div>

            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {filteredNotices.map((notice, index) => (
                <motion.div
                  key={notice._id}
                  className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 group"
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                >
                  <div className="flex flex-col h-full">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-6">
                        <motion.div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xl ${
                            notice.type === 'general' ? 'bg-gradient-to-br from-gray-500 to-gray-600' :
                            notice.type === 'administrative' ? 'bg-gradient-to-br from-red-500 to-red-600' :
                            notice.type === 'academic' ? 'bg-gradient-to-br from-blue-500 to-blue-600' :
                            notice.type === 'teacher' ? 'bg-gradient-to-br from-green-500 to-green-600' :
                            notice.type === 'parent' ? 'bg-gradient-to-br from-yellow-500 to-yellow-600' :
                            'bg-gradient-to-br from-purple-500 to-purple-600'
                          }`}
                          whileHover={{ scale: 1.1, rotate: 5 }}
                        >
                          <span className="text-white text-xl">
                            {notice.type === 'general' ? '📢' :
                             notice.type === 'administrative' ? '⚖️' :
                             notice.type === 'academic' ? '🎓' :
                             notice.type === 'teacher' ? '👨‍🏫' :
                             notice.type === 'parent' ? '👨‍👩‍👧‍👦' : '📋'}
                          </span>
                        </motion.div>
                        <div className="flex-1">
                          <h3 className="font-bold text-xl text-gray-800 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">{notice.title}</h3>
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                            notice.type === 'general' ? 'bg-gray-100 text-gray-800' :
                            notice.type === 'administrative' ? 'bg-red-100 text-red-800' :
                            notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                            notice.type === 'teacher' ? 'bg-green-100 text-green-800' :
                            notice.type === 'parent' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-purple-100 text-purple-800'
                          }`}>
                            {notice.type}
                          </span>
                        </div>
                      </div>
                      <p className="text-gray-600 text-sm leading-relaxed mb-6 line-clamp-3">{notice.content}</p>
                      <div className="flex flex-wrap gap-3 mb-6">
                        {notice.pinned && (
                          <motion.span
                            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 shadow-sm"
                            whileHover={{ scale: 1.05 }}
                          >
                            📌 Pinned
                          </motion.span>
                        )}
                        {notice.published ? (
                          <motion.span
                            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800 shadow-sm"
                            whileHover={{ scale: 1.05 }}
                          >
                            ✅ Published
                          </motion.span>
                        ) : (
                          <motion.span
                            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800 shadow-sm"
                            whileHover={{ scale: 1.05 }}
                          >
                            📝 Draft
                          </motion.span>
                        )}
                      </div>
                      {notice.attachments && notice.attachments.length > 0 && (
                        <div className="mb-6">
                          <div className="flex items-center space-x-2 text-sm text-gray-500 bg-gray-50/50 p-3 rounded-xl">
                            <span className="text-blue-500 text-lg">📎</span>
                            <span className="font-medium">{notice.attachments.length} attachment{notice.attachments.length !== 1 ? 's' : ''}</span>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100/50">
                      <div className="text-xs text-gray-500 font-medium bg-gray-50/50 px-3 py-1 rounded-full">
                        {new Date(notice.createdAt || Date.now()).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="flex items-center space-x-3">
                        <motion.button
                          onClick={() => handleViewItem(notice, 'notice')}
                          className="p-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-2xl hover:from-green-600 hover:to-green-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="View Notice"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">👁️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => handleEditNotice(notice)}
                          className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="Edit Notice"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">✏️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => handleDeleteNotice(notice._id)}
                          className="p-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl hover:from-red-600 hover:to-red-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="Delete Notice"
                          whileHover={{ scale: 1.1, rotate: -5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">🗑️</span>
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        );
      }
      case 'edit-notice': {
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => {
                  setActiveSection('notices');
                  setEditingNoticeId(null);
                  setNoticeForm({
                    title: '',
                    content: '',
                    type: 'academic',
                    pinned: false,
                    published: true
                  });
                  setSelectedFiles([]);
                }}
                className="mr-4 text-blue-600 hover:text-blue-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Edit Notice</h2>
            </div>

            <form onSubmit={handleNoticeSubmit} className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({...noticeForm, title: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Content
                  </label>
                  <textarea
                    value={noticeForm.content}
                    onChange={(e) => setNoticeForm({...noticeForm, content: e.target.value})}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type
                  </label>
                  <select
                    value={noticeForm.type}
                    onChange={(e) => setNoticeForm({...noticeForm, type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="general">General</option>
                    <option value="administrative">Administrative</option>
                    <option value="academic">Academic</option>
                    <option value="teacher">Teacher</option>
                    <option value="parent">Parent</option>
                    <option value="student">Student</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Publishing Options
                  </label>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="edit-publish-now"
                        name="edit-publish-option"
                        checked={noticeForm.published && !noticeForm.scheduledDate}
                        onChange={() => setNoticeForm({...noticeForm, published: true, scheduledDate: ''})}
                        className="mr-2"
                      />
                      <label htmlFor="edit-publish-now" className="text-sm text-gray-700">
                        Publish immediately
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="edit-schedule-publish"
                        name="edit-publish-option"
                        checked={!noticeForm.published && noticeForm.scheduledDate !== undefined}
                        onChange={() => setNoticeForm({...noticeForm, published: false, scheduledDate: noticeForm.scheduledDate || ''})}
                        className="mr-2"
                      />
                      <label htmlFor="edit-schedule-publish" className="text-sm text-gray-700">
                        Schedule for later
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="edit-save-draft"
                        name="edit-publish-option"
                        checked={!noticeForm.published && !noticeForm.scheduledDate}
                        onChange={() => setNoticeForm({...noticeForm, published: false, scheduledDate: ''})}
                        className="mr-2"
                      />
                      <label htmlFor="edit-save-draft" className="text-sm text-gray-700">
                        Save as draft
                      </label>
                    </div>
                  </div>
                </div>

                {(!noticeForm.published && noticeForm.scheduledDate !== undefined) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Scheduled Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={noticeForm.scheduledDate || ''}
                      onChange={(e) => setNoticeForm({...noticeForm, scheduledDate: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min={new Date().toISOString().slice(0, 16)}
                      required={!noticeForm.published}
                    />
                  </div>
                )}

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="edit-pinned"
                    checked={noticeForm.pinned}
                    onChange={(e) => setNoticeForm({...noticeForm, pinned: e.target.checked})}
                    className="mr-2"
                  />
                  <label htmlFor="edit-pinned" className="text-sm font-medium text-gray-700">
                    Pin this notice
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition duration-200"
                >
                  Update Notice
                </button>
              </div>
            </form>
          </div>
        );
      }
      case 'add-notice': {
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => setActiveSection('notices')}
                className="mr-4 text-blue-600 hover:text-blue-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Add New Notice</h2>
            </div>

            <form onSubmit={handleNoticeSubmit} className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({...noticeForm, title: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Content
                  </label>
                  <textarea
                    value={noticeForm.content}
                    onChange={(e) => setNoticeForm({...noticeForm, content: e.target.value})}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type
                  </label>
                  <select
                    value={noticeForm.type}
                    onChange={(e) => setNoticeForm({...noticeForm, type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="general">General</option>
                    <option value="administrative">Administrative</option>
                    <option value="academic">Academic</option>
                    <option value="teacher">Teacher</option>
                    <option value="parent">Parent</option>
                    <option value="student">Student</option>
                  </select>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="pinned"
                    checked={noticeForm.pinned}
                    onChange={(e) => setNoticeForm({...noticeForm, pinned: e.target.checked})}
                    className="mr-2"
                  />
                  <label htmlFor="pinned" className="text-sm font-medium text-gray-700">
                    Pin this notice
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Publishing Options
                  </label>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="publish-now"
                        name="publish-option"
                        checked={noticeForm.published && !noticeForm.scheduledDate}
                        onChange={() => setNoticeForm({...noticeForm, published: true, scheduledDate: ''})}
                        className="mr-2"
                      />
                      <label htmlFor="publish-now" className="text-sm text-gray-700">
                        Publish immediately
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="schedule-publish"
                        name="publish-option"
                        checked={!noticeForm.published && noticeForm.scheduledDate !== undefined}
                        onChange={() => setNoticeForm({...noticeForm, published: false, scheduledDate: noticeForm.scheduledDate || ''})}
                        className="mr-2"
                      />
                      <label htmlFor="schedule-publish" className="text-sm text-gray-700">
                        Schedule for later
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="save-draft"
                        name="publish-option"
                        checked={!noticeForm.published && !noticeForm.scheduledDate}
                        onChange={() => setNoticeForm({...noticeForm, published: false, scheduledDate: ''})}
                        className="mr-2"
                      />
                      <label htmlFor="save-draft" className="text-sm text-gray-700">
                        Save as draft
                      </label>
                    </div>
                  </div>
                </div>

                {(!noticeForm.published && noticeForm.scheduledDate !== undefined) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Scheduled Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={noticeForm.scheduledDate || ''}
                      onChange={(e) => setNoticeForm({...noticeForm, scheduledDate: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min={new Date().toISOString().slice(0, 16)}
                      required={!noticeForm.published}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Attachments (Optional)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp"
                    onChange={handleFileSelect}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Supported: PDF, Word documents, Images (Max 10MB each)
                  </p>
                </div>

                {selectedFiles.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Selected Files:</h4>
                    <div className="space-y-2">
                      {selectedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-600">📎</span>
                            <span className="text-sm text-gray-800">{file.name}</span>
                            <span className="text-xs text-gray-500">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFile(index)}
                            className="text-red-500 hover:text-red-700 text-sm"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition duration-200"
                >
                  Create Notice
                </button>
              </div>
            </form>
          </div>
        );
      }
      case 'news': {
        const filteredNews = news.filter(item => {
          if (newsTypeFilter && item.type !== newsTypeFilter) return false;
          if (newsTagFilter && !item.tags?.some(tag => tag.toLowerCase().includes(newsTagFilter.toLowerCase()))) return false;
          return true;
        });

        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-between items-center mb-8">
              <motion.h2
                className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                Manage News
              </motion.h2>
              <motion.button
                onClick={() => setActiveSection('add-news')}
                className="bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="flex items-center space-x-2">
                  <span>+</span>
                  <span>Add News</span>
                </span>
              </motion.button>
            </div>

            {/* Filters */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Type</label>
                  <select
                    value={newsTypeFilter}
                    onChange={(e) => setNewsTypeFilter(e.target.value)}
                    className="px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">All Types</option>
                    <option value="general">General</option>
                    <option value="academic">Academic</option>
                    <option value="event">Event</option>
                    <option value="achievement">Achievement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Tag</label>
                  <input
                    type="text"
                    value={newsTagFilter}
                    onChange={(e) => setNewsTagFilter(e.target.value)}
                    placeholder="Enter tag..."
                    className="px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  />
                </div>
                <motion.button
                  onClick={() => { setNewsTypeFilter(''); setNewsTagFilter(''); }}
                  className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-600 hover:to-gray-700 shadow-lg transition-all duration-300"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Clear Filters
                </motion.button>
              </div>
            </motion.div>

            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {filteredNews.map((item, index) => (
                <motion.div
                  key={item._id}
                  className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 group"
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                >
                  <div className="flex flex-col h-full">
                    <div className="flex-1">
                      {item.featuredImage && (
                        <motion.div
                          className="w-full h-48 mb-6 rounded-2xl overflow-hidden shadow-lg"
                          whileHover={{ scale: 1.05 }}
                        >
                          <img
                            src={`http://localhost:5000/api/news/image/${item.featuredImage.filename}`}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                        </motion.div>
                      )}
                      <h3 className="font-bold text-xl text-gray-800 mb-3 line-clamp-2 group-hover:text-green-600 transition-colors">{item.title}</h3>
                      <p className="text-gray-600 text-sm leading-relaxed mb-4 line-clamp-3">{item.content}</p>
                      <div className="flex flex-wrap items-center gap-3 mb-4">
                        <motion.span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            item.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                            item.type === 'event' ? 'bg-green-100 text-green-800' :
                            item.type === 'achievement' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}
                          whileHover={{ scale: 1.05 }}
                        >
                          {item.type}
                        </motion.span>
                        {item.layout && (
                          <motion.span
                            className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800"
                            whileHover={{ scale: 1.05 }}
                          >
                            {item.layout}
                          </motion.span>
                        )}
                        {item.published ? (
                          <motion.span
                            className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800"
                            whileHover={{ scale: 1.05 }}
                          >
                            Published
                          </motion.span>
                        ) : (
                          <motion.span
                            className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800"
                            whileHover={{ scale: 1.05 }}
                          >
                            Draft
                          </motion.span>
                        )}
                      </div>
                      {item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {item.tags.slice(0, 3).map((tag, tagIndex) => (
                            <motion.span
                              key={tag}
                              className="px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 shadow-sm"
                              whileHover={{ scale: 1.1, rotate: 5 }}
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: tagIndex * 0.1 }}
                            >
                              #{tag}
                            </motion.span>
                          ))}
                          {item.tags.length > 3 && (
                            <span className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded-full">
                              +{item.tags.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100/50">
                      <div className="text-xs text-gray-500 font-medium bg-gray-50/50 px-3 py-1 rounded-full">
                        {new Date(item.createdAt || Date.now()).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="flex items-center space-x-3">
                        <motion.button
                          onClick={() => handleViewItem(item, 'news')}
                          className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="View News"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">👁️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => handleEditNews(item)}
                          className="p-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-2xl hover:from-green-600 hover:to-green-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="Edit News"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">✏️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => handleDeleteNews(item._id)}
                          className="p-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl hover:from-red-600 hover:to-red-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="Delete News"
                          whileHover={{ scale: 1.1, rotate: -5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">🗑️</span>
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        );
      }
      case 'add-news':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => setActiveSection('news')}
                className="mr-4 text-green-600 hover:text-green-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Add New News</h2>
            </div>

            <form onSubmit={handleNewsSubmit} className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={newsForm.title}
                    onChange={(e) => setNewsForm({...newsForm, title: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Featured Image (Optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setSelectedFeaturedImage(e.target.files[0])}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Recommended: 1200x600px, Max 5MB (JPG, PNG, GIF, WebP)
                  </p>
                  {selectedFeaturedImage && (
                    <div className="mt-2 flex items-center space-x-2">
                      <img
                        src={URL.createObjectURL(selectedFeaturedImage)}
                        alt="Preview"
                        className="w-20 h-12 object-cover rounded border"
                      />
                      <span className="text-sm text-gray-600">{selectedFeaturedImage.name}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedFeaturedImage(null)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Content
                  </label>
                  <RichTextEditor
                    value={newsForm.richContent}
                    onChange={(richContent) => setNewsForm({...newsForm, richContent, content: richContent.replace(/<[^>]*>/g, '')})}
                    placeholder="Write your news article here..."
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <select
                      value={newsForm.type}
                      onChange={(e) => setNewsForm({...newsForm, type: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="general">General</option>
                      <option value="academic">Academic</option>
                      <option value="event">Event</option>
                      <option value="achievement">Achievement</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Layout
                    </label>
                    <select
                      value={newsForm.layout}
                      onChange={(e) => setNewsForm({...newsForm, layout: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="single">Single Column</option>
                      <option value="two-column">Two Columns</option>
                      <option value="three-column">Three Columns</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tags (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={newsForm.tags}
                      onChange={(e) => setNewsForm({...newsForm, tags: e.target.value})}
                      placeholder="school, event, achievement"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Publishing Options
                  </label>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="news-publish-now"
                        name="news-publish-option"
                        checked={newsForm.published && !newsForm.scheduledDate}
                        onChange={() => setNewsForm({...newsForm, published: true, scheduledDate: ''})}
                        className="mr-2"
                      />
                      <label htmlFor="news-publish-now" className="text-sm text-gray-700">
                        Publish immediately
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="news-schedule-publish"
                        name="news-publish-option"
                        checked={!newsForm.published && newsForm.scheduledDate !== undefined}
                        onChange={() => setNewsForm({...newsForm, published: false, scheduledDate: newsForm.scheduledDate || ''})}
                        className="mr-2"
                      />
                      <label htmlFor="news-schedule-publish" className="text-sm text-gray-700">
                        Schedule for later
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="news-save-draft"
                        name="news-publish-option"
                        checked={!newsForm.published && !newsForm.scheduledDate}
                        onChange={() => setNewsForm({...newsForm, published: false, scheduledDate: ''})}
                        className="mr-2"
                      />
                      <label htmlFor="news-save-draft" className="text-sm text-gray-700">
                        Save as draft
                      </label>
                    </div>
                  </div>
                </div>

                {(!newsForm.published && newsForm.scheduledDate !== undefined) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Scheduled Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={newsForm.scheduledDate || ''}
                      onChange={(e) => setNewsForm({...newsForm, scheduledDate: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      min={new Date().toISOString().slice(0, 16)}
                      required={!newsForm.published}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition duration-200"
                >
                  Create News
                </button>
              </div>
            </form>
          </div>
        );
      case 'edit-news':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => {
                  setActiveSection('news');
                  setEditingNewsId(null);
                  setNewsForm({
                    title: '',
                    content: '',
                    richContent: '',
                    type: 'general',
                    tags: '',
                    published: false,
                    layout: 'single'
                  });
                  setSelectedFeaturedImage(null);
                }}
                className="mr-4 text-green-600 hover:text-green-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Edit News</h2>
            </div>

            <form onSubmit={handleNewsSubmit} className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={newsForm.title}
                    onChange={(e) => setNewsForm({...newsForm, title: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Featured Image (Optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setSelectedFeaturedImage(e.target.files[0])}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Recommended: 1200x600px, Max 5MB (JPG, PNG, GIF, WebP)
                  </p>
                  {selectedFeaturedImage && (
                    <div className="mt-2 flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setSelectedFeaturedImage(null)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Content
                  </label>
                  <RichTextEditor
                    value={newsForm.richContent}
                    onChange={(richContent) => setNewsForm({...newsForm, richContent, content: richContent.replace(/<[^>]*>/g, '')})}
                    placeholder="Write your news article here..."
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <select
                      value={newsForm.type}
                      onChange={(e) => setNewsForm({...newsForm, type: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="general">General</option>
                      <option value="academic">Academic</option>
                      <option value="event">Event</option>
                      <option value="achievement">Achievement</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Layout
                    </label>
                    <select
                      value={newsForm.layout}
                      onChange={(e) => setNewsForm({...newsForm, layout: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="single">Single Column</option>
                      <option value="two-column">Two Columns</option>
                      <option value="three-column">Three Columns</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tags (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={newsForm.tags}
                      onChange={(e) => setNewsForm({...newsForm, tags: e.target.value})}
                      placeholder="school, event, achievement"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Publishing Options
                  </label>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="edit-news-publish-now"
                        name="edit-news-publish-option"
                        checked={newsForm.published && !newsForm.scheduledDate}
                        onChange={() => setNewsForm({...newsForm, published: true, scheduledDate: ''})}
                        className="mr-2"
                      />
                      <label htmlFor="edit-news-publish-now" className="text-sm text-gray-700">
                        Publish immediately
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="edit-news-schedule-publish"
                        name="edit-news-publish-option"
                        checked={!newsForm.published && newsForm.scheduledDate !== undefined}
                        onChange={() => setNewsForm({...newsForm, published: false, scheduledDate: newsForm.scheduledDate || ''})}
                        className="mr-2"
                      />
                      <label htmlFor="edit-news-schedule-publish" className="text-sm text-gray-700">
                        Schedule for later
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="edit-news-save-draft"
                        name="edit-news-publish-option"
                        checked={!newsForm.published && !newsForm.scheduledDate}
                        onChange={() => setNewsForm({...newsForm, published: false, scheduledDate: ''})}
                        className="mr-2"
                      />
                      <label htmlFor="edit-news-save-draft" className="text-sm text-gray-700">
                        Save as draft
                      </label>
                    </div>
                  </div>
                </div>

                {(!newsForm.published && newsForm.scheduledDate !== undefined) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Scheduled Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={newsForm.scheduledDate || ''}
                      onChange={(e) => setNewsForm({...newsForm, scheduledDate: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      min={new Date().toISOString().slice(0, 16)}
                      required={!newsForm.published}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition duration-200"
                >
                  Update News
                </button>
              </div>
            </form>
          </div>
        );
      case 'teachers': {
        // Sort teachers by rank priority
        const sortedTeachers = [...filteredTeachers].sort((a, b) => {
          const rankOrder = {
            'Principal': 1,
            'Vice Principal': 2,
            'Senior Teacher': 3,
            'Associate Teacher': 4,
            'Assistant Teacher': 5
          };
          const rankA = rankOrder[a.rank] || 99;
          const rankB = rankOrder[b.rank] || 99;
          return rankA - rankB;
        });

        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-between items-center mb-8">
              <motion.h2
                className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                Manage Teachers
              </motion.h2>
              <div className="flex space-x-3">
                <motion.button
                  onClick={exportTeachers}
                  className="bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center space-x-2">
                    <span>📊</span>
                    <span>Export CSV</span>
                  </span>
                </motion.button>
                <motion.button
                  onClick={() => setIsTeacherModalOpen(true)}
                  className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center space-x-2">
                    <span>+</span>
                    <span>Add Teacher</span>
                  </span>
                </motion.button>
              </div>
            </div>

            {/* Advanced Filters */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Search Teachers</label>
                  <input
                    type="text"
                    value={teacherSearchTerm}
                    onChange={(e) => setTeacherSearchTerm(e.target.value)}
                    placeholder="Name, ID, or subject..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Rank</label>
                  <select
                    value={teacherRankFilter}
                    onChange={(e) => setTeacherRankFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">All Ranks</option>
                    <option value="Principal">Principal</option>
                    <option value="Vice Principal">Vice Principal</option>
                    <option value="Senior Teacher">Senior Teacher</option>
                    <option value="Associate Teacher">Associate Teacher</option>
                    <option value="Assistant Teacher">Assistant Teacher</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Status</label>
                  <select
                    value={teacherStatusFilter}
                    onChange={(e) => setTeacherStatusFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex space-x-2">
                  <motion.button
                    onClick={clearTeacherFilters}
                    className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-600 hover:to-gray-700 shadow-lg transition-all duration-300"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Clear All
                  </motion.button>
                </div>
              </div>
            </motion.div>

            {/* Bulk Actions */}
            {selectedTeachers.length > 0 && (
              <motion.div
                className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-3xl p-6 mb-8 shadow-xl"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-semibold text-blue-800">
                      {selectedTeachers.length} teacher{selectedTeachers.length !== 1 ? 's' : ''} selected
                    </span>
                    <motion.button
                      onClick={handleSelectAllTeachers}
                      className="text-sm text-blue-600 hover:text-blue-800 underline font-medium"
                      whileHover={{ scale: 1.05 }}
                    >
                      {selectedTeachers.length === filteredTeachers.length ? 'Deselect All' : 'Select All'}
                    </motion.button>
                  </div>
                  <div className="flex space-x-3">
                    <motion.button
                      onClick={() => handleBulkTeacherStatusChange(true)}
                      disabled={teacherBulkOperationLoading}
                      className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white text-sm rounded-xl hover:from-green-600 hover:to-green-700 disabled:opacity-50 shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {teacherBulkOperationLoading ? 'Activating...' : 'Activate Selected'}
                    </motion.button>
                    <motion.button
                      onClick={() => handleBulkTeacherStatusChange(false)}
                      disabled={teacherBulkOperationLoading}
                      className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white text-sm rounded-xl hover:from-red-600 hover:to-red-700 disabled:opacity-50 shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {teacherBulkOperationLoading ? 'Deactivating...' : 'Deactivate Selected'}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Teachers Grid */}
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {sortedTeachers.map((teacher, index) => (
                <motion.div
                  key={teacher._id}
                  className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 group"
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                >
                  <div className="flex flex-col h-full">
                    {/* Selection Checkbox */}
                    <div className="flex items-start mb-4">
                      <motion.input
                        type="checkbox"
                        checked={selectedTeachers.includes(teacher._id)}
                        onChange={() => handleSelectTeacher(teacher._id)}
                        className="mt-1 mr-4 w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                        whileHover={{ scale: 1.1 }}
                      />
                      <div className="flex-1">
                        {/* Profile Photo */}
                        <motion.div
                          className="h-32 bg-gradient-to-br from-blue-100 to-blue-200 rounded-2xl flex items-center justify-center mb-4 shadow-lg overflow-hidden"
                          whileHover={{ scale: 1.05 }}
                        >
                          {teacher.profilePhoto ? (
                            <img
                              src={`http://localhost:5000/api/teachers/photo/${teacher.profilePhoto.filename}`}
                              alt={teacher.name}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          ) : (
                            <div className="text-5xl text-blue-400">👨‍🏫</div>
                          )}
                        </motion.div>

                        <h3 className="font-bold text-xl text-gray-800 mb-2 group-hover:text-blue-600 transition-colors">{teacher.name}</h3>
                        {teacher.rank && (
                          <motion.span
                            className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-purple-100 text-purple-800 mb-3"
                            whileHover={{ scale: 1.05 }}
                          >
                            {teacher.rank}
                          </motion.span>
                        )}
                        <div className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full inline-block mb-3 font-medium">
                          {teacher.teacherId || `TE-${teacher._id?.slice(-4).toUpperCase()}`}
                        </div>

                        <div className="text-sm text-gray-600 mb-4 space-y-1">
                          <p className="flex items-center space-x-2">
                            <span className="text-blue-500">🎓</span>
                            <span>{teacher.educationQualification}</span>
                          </p>
                          <p className="flex items-center space-x-2">
                            <span className="text-green-500">🔬</span>
                            <span>{teacher.researchSubject}</span>
                          </p>
                          <p className="flex items-center space-x-2">
                            <span className="text-purple-500">📞</span>
                            <span>{teacher.contactNumber}</span>
                          </p>
                          <p className="flex items-center space-x-2">
                            <span className="text-orange-500">⭐</span>
                            <span>{teacher.experience} years experience</span>
                          </p>
                        </div>

                        {teacher.subjects && teacher.subjects.length > 0 && (
                          <div className="mb-4">
                            <p className="font-semibold text-gray-700 mb-2 flex items-center space-x-2">
                              <span className="text-indigo-500">📚</span>
                              <span>Subjects:</span>
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {teacher.subjects.slice(0, 3).map((subject, idx) => (
                                <motion.span
                                  key={typeof subject === 'object' ? subject._id : subject}
                                  className="px-3 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
                                  whileHover={{ scale: 1.1, rotate: 5 }}
                                  initial={{ opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ delay: idx * 0.1 }}
                                >
                                  {typeof subject === 'object' ? subject.name : subject}
                                </motion.span>
                              ))}
                              {teacher.subjects.length > 3 && (
                                <span className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded-full">
                                  +{teacher.subjects.length - 3} more
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100/50">
                      <div className="text-xs text-gray-500 font-medium bg-gray-50/50 px-3 py-1 rounded-full">
                        Joined: {new Date(teacher.createdAt || Date.now()).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="flex items-center space-x-3">
                        <motion.button
                          onClick={() => handleViewItem(teacher, 'teacher')}
                          className="p-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-2xl hover:from-purple-600 hover:to-purple-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="View Teacher"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">👁️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => {
                            setSelectedTeacher(teacher);
                            setIsEditTeacherModalOpen(true);
                          }}
                          className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="Edit Teacher"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">✏️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => {
                            const confirmDeactivate = window.confirm(
                              `Are you sure you want to ${teacher.isActive ? 'deactivate' : 'activate'} ${teacher.name}?`
                            );
                            if (confirmDeactivate) {
                              handleTeacherStatusChange(teacher._id, !teacher.isActive);
                            }
                          }}
                          className={`p-3 text-white rounded-2xl transition-all duration-300 transform shadow-lg hover:shadow-xl ${
                            teacher.isActive
                              ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700'
                              : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700'
                          }`}
                          title={teacher.isActive ? 'Deactivate Teacher' : 'Activate Teacher'}
                          whileHover={{ scale: 1.1, rotate: teacher.isActive ? -5 : 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">{teacher.isActive ? '🚫' : '✅'}</span>
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {filteredTeachers.length === 0 && teachers.length > 0 && (
              <motion.div
                className="text-center py-16 bg-gradient-to-r from-gray-50 to-gray-100 rounded-3xl shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="text-5xl mb-6"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  🔍
                </motion.div>
                <h3 className="text-xl font-bold text-gray-600 mb-3">No teachers match your filters</h3>
                <p className="text-gray-500 text-sm mb-6">
                  Try adjusting your search criteria or clear all filters.
                </p>
                <motion.button
                  onClick={clearTeacherFilters}
                  className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Clear All Filters
                </motion.button>
              </motion.div>
            )}

            {teachers.length === 0 && (
              <motion.div
                className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300 shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="text-6xl mb-6"
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  👨‍🏫
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Teachers Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-6">
                  Add your first teacher to get started with faculty management.
                </p>
                <motion.button
                  onClick={() => setIsTeacherModalOpen(true)}
                  className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Add First Teacher
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        );
      }
      case 'parents':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-between items-center mb-8">
              <motion.h2
                className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                Manage Parents
              </motion.h2>
              <div className="flex space-x-3">
                <motion.button
                  onClick={exportParents}
                  className="bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center space-x-2">
                    <span>📊</span>
                    <span>Export CSV</span>
                  </span>
                </motion.button>
                <motion.button
                  onClick={() => setIsParentModalOpen(true)}
                  className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-6 py-3 rounded-2xl hover:from-purple-700 hover:to-purple-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center space-x-2">
                    <span>+</span>
                    <span>Add Parent</span>
                  </span>
                </motion.button>
              </div>
            </div>

            {/* Advanced Filters */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Search Parents</label>
                  <input
                    type="text"
                    value={parentSearchTerm}
                    onChange={(e) => setParentSearchTerm(e.target.value)}
                    placeholder="Name, ID, or email..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Relationship</label>
                  <select
                    value={parentRelationshipFilter}
                    onChange={(e) => setParentRelationshipFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">All Relationships</option>
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Guardian">Guardian</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="flex space-x-2">
                  <motion.button
                    onClick={clearParentFilters}
                    className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-600 hover:to-gray-700 shadow-lg transition-all duration-300"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Clear All
                  </motion.button>
                </div>
              </div>
            </motion.div>

            {/* Bulk Actions */}
            {selectedParents.length > 0 && (
              <motion.div
                className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-3xl p-6 mb-8 shadow-xl"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-semibold text-purple-800">
                      {selectedParents.length} parent{selectedParents.length !== 1 ? 's' : ''} selected
                    </span>
                    <motion.button
                      onClick={handleSelectAllParents}
                      className="text-sm text-purple-600 hover:text-purple-800 underline font-medium"
                      whileHover={{ scale: 1.05 }}
                    >
                      {selectedParents.length === filteredParents.length ? 'Deselect All' : 'Select All'}
                    </motion.button>
                  </div>
                  <div className="flex space-x-3">
                    <motion.button
                      onClick={handleBulkParentDelete}
                      disabled={parentBulkOperationLoading}
                      className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white text-sm rounded-xl hover:from-red-600 hover:to-red-700 disabled:opacity-50 shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {parentBulkOperationLoading ? 'Deleting...' : 'Delete Selected'}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Parents Grid */}
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {filteredParents.map((parent, index) => (
                <motion.div
                  key={parent._id}
                  className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 group overflow-hidden"
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                >
                  <div className="flex flex-col h-full">
                    {/* Selection Checkbox */}
                    <div className="flex items-start mb-4">
                      <motion.input
                        type="checkbox"
                        checked={selectedParents.includes(parent._id)}
                        onChange={() => handleSelectParent(parent._id)}
                        className="mt-1 mr-4 w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
                        whileHover={{ scale: 1.1 }}
                      />
                      <div className="flex-1">
                        {/* Profile Photo */}
                        <motion.div
                          className="h-32 bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl flex items-center justify-center mb-4 shadow-lg overflow-hidden"
                          whileHover={{ scale: 1.05 }}
                        >
                          <div className="text-5xl text-purple-400">👨‍👩‍👧‍👦</div>
                        </motion.div>

                        <h3 className="font-bold text-xl text-gray-800 mb-2 group-hover:text-purple-600 transition-colors">{parent.name}</h3>
                        <div className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full inline-block mb-3 font-medium">
                          {parent.parentId || `PA-${parent._id?.slice(-4).toUpperCase()}`}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 mb-4">
                          <motion.span
                            className="px-3 py-1 rounded-full text-sm font-semibold bg-purple-100 text-purple-800"
                            whileHover={{ scale: 1.05 }}
                          >
                            {parent.relationship}
                          </motion.span>
                          <motion.span
                            className="px-3 py-1 rounded-full text-sm font-semibold bg-pink-100 text-pink-800"
                            whileHover={{ scale: 1.05 }}
                          >
                            {parent.occupation}
                          </motion.span>
                          <motion.span
                            className="px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-800"
                            whileHover={{ scale: 1.05 }}
                          >
                            👶 {parent.children?.length || 0} children
                          </motion.span>
                        </div>

                        <div className="text-sm text-gray-600 mb-4 space-y-1">
                           <p className="flex items-center space-x-2">
                             <span className="text-blue-500">📧</span>
                             <span className="break-words">{parent.email}</span>
                           </p>
                           <p className="flex items-center space-x-2">
                             <span className="text-green-500">📞</span>
                             <span>{parent.phone}</span>
                           </p>
                           <p className="flex items-center space-x-2">
                             <span className="text-orange-500">🏠</span>
                             <span className="break-words">{parent.address}</span>
                           </p>
                         </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100/50">
                      <div className="text-xs text-gray-500 font-medium bg-gray-50/50 px-3 py-1 rounded-full">
                        Joined: {new Date(parent.createdAt || Date.now()).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="flex items-center space-x-3">
                        <motion.button
                          onClick={() => handleViewItem(parent, 'parent')}
                          className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="View Parent"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">👁️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => {
                            setSelectedParent(parent);
                            setIsEditParentModalOpen(true);
                          }}
                          className="p-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-2xl hover:from-purple-600 hover:to-purple-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="Edit Parent"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">✏️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => {
                            const confirmDelete = window.confirm(
                              `Are you sure you want to delete ${parent.name}?`
                            );
                            if (confirmDelete) {
                              handleParentDelete(parent._id);
                            }
                          }}
                          className="p-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl hover:from-red-600 hover:to-red-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="Delete Parent"
                          whileHover={{ scale: 1.1, rotate: -5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">🗑️</span>
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {filteredParents.length === 0 && parents.length > 0 && (
              <motion.div
                className="text-center py-16 bg-gradient-to-r from-gray-50 to-gray-100 rounded-3xl shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="text-5xl mb-6"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  🔍
                </motion.div>
                <h3 className="text-xl font-bold text-gray-600 mb-3">No parents match your filters</h3>
                <p className="text-gray-500 text-sm mb-6">
                  Try adjusting your search criteria or clear all filters.
                </p>
                <motion.button
                  onClick={clearParentFilters}
                  className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl hover:from-purple-700 hover:to-purple-800 shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Clear All Filters
                </motion.button>
              </motion.div>
            )}

            {parents.length === 0 && (
              <motion.div
                className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300 shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="text-6xl mb-6"
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  👨‍👩‍👧‍👦
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Parents Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-6">
                  Add your first parent to get started with parent management.
                </p>
                <motion.button
                  onClick={() => setIsParentModalOpen(true)}
                  className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl hover:from-purple-700 hover:to-purple-800 shadow-lg hover:shadow-xl transition-all duration-300 transform"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Add First Parent
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        );
      case 'students': {
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-between items-center mb-8">
              <motion.h2
                className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                Manage Students
              </motion.h2>
              <div className="flex space-x-3">
                <motion.button
                  onClick={exportStudents}
                  className="bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center space-x-2">
                    <span>📊</span>
                    <span>Export CSV</span>
                  </span>
                </motion.button>
                <motion.button
                  onClick={() => setIsStudentModalOpen(true)}
                  className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center space-x-2">
                    <span>+</span>
                    <span>Add Student</span>
                  </span>
                </motion.button>
              </div>
            </div>

            {/* Advanced Filters */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Search Students</label>
                  <input
                    type="text"
                    value={studentSearchTerm}
                    onChange={(e) => setStudentSearchTerm(e.target.value)}
                    placeholder="Name, ID, or email..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Class</label>
                  <select
                    value={studentClassFilter}
                    onChange={(e) => setStudentClassFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">All Classes</option>
                    {classes.map(cls => (
                      <option key={cls._id} value={cls.level}>Class {cls.level}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Section</label>
                  <select
                    value={studentSectionFilter}
                    onChange={(e) => setStudentSectionFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">All Sections</option>
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                    <option value="D">Section D</option>
                  </select>
                </div>
                <div className="flex space-x-2">
                  <motion.button
                    onClick={clearStudentFilters}
                    className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-600 hover:to-gray-700 shadow-lg transition-all duration-300"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Clear All
                  </motion.button>
                </div>
              </div>
            </motion.div>

            {/* Bulk Actions */}
            {selectedStudents.length > 0 && (
              <motion.div
                className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-3xl p-6 mb-8 shadow-xl"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-semibold text-green-800">
                      {selectedStudents.length} student{selectedStudents.length !== 1 ? 's' : ''} selected
                    </span>
                    <motion.button
                      onClick={handleSelectAllStudents}
                      className="text-sm text-green-600 hover:text-green-800 underline font-medium"
                      whileHover={{ scale: 1.05 }}
                    >
                      {selectedStudents.length === filteredStudents.length ? 'Deselect All' : 'Select All'}
                    </motion.button>
                  </div>
                  <div className="flex space-x-3">
                    <motion.button
                      onClick={() => handleBulkStudentStatusChange(true)}
                      disabled={studentBulkOperationLoading}
                      className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white text-sm rounded-xl hover:from-green-600 hover:to-green-700 disabled:opacity-50 shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {studentBulkOperationLoading ? 'Activating...' : 'Activate Selected'}
                    </motion.button>
                    <motion.button
                      onClick={() => handleBulkStudentStatusChange(false)}
                      disabled={studentBulkOperationLoading}
                      className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white text-sm rounded-xl hover:from-red-600 hover:to-red-700 disabled:opacity-50 shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {studentBulkOperationLoading ? 'Deactivating...' : 'Deactivate Selected'}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Students Grid */}
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {filteredStudents.map((student, index) => (
                <motion.div
                  key={student._id}
                  className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 group"
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                >
                  <div className="flex flex-col h-full">
                    {/* Selection Checkbox */}
                    <div className="flex items-start mb-4">
                      <motion.input
                        type="checkbox"
                        checked={selectedStudents.includes(student._id)}
                        onChange={() => handleSelectStudent(student._id)}
                        className="mt-1 mr-4 w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 focus:ring-2"
                        whileHover={{ scale: 1.1 }}
                      />
                      <div className="flex-1">
                        {/* Profile Photo */}
                        <motion.div
                          className="h-32 bg-gradient-to-br from-green-100 to-green-200 rounded-2xl flex items-center justify-center mb-4 shadow-lg overflow-hidden"
                          whileHover={{ scale: 1.05 }}
                        >
                          {student.profilePhoto ? (
                            <img
                              src={`http://localhost:5000/api/students/photo/${student.profilePhoto.filename}`}
                              alt={student.name}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          ) : (
                            <div className="text-5xl text-green-400">👨‍🎓</div>
                          )}
                        </motion.div>

                        <h3 className="font-bold text-xl text-gray-800 mb-2 group-hover:text-green-600 transition-colors">{student.name}</h3>
                        <div className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full inline-block mb-3 font-medium">
                          {student.studentId}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 mb-4">
                          <motion.span
                            className="px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-800"
                            whileHover={{ scale: 1.05 }}
                          >
                            Class {student.class}
                          </motion.span>
                          <motion.span
                            className="px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800"
                            whileHover={{ scale: 1.05 }}
                          >
                            Section {student.section}
                          </motion.span>
                          <motion.span
                            className="px-3 py-1 rounded-full text-sm font-semibold bg-purple-100 text-purple-800"
                            whileHover={{ scale: 1.05 }}
                          >
                            Roll {student.rollNumber}
                          </motion.span>
                        </div>

                        <div className="text-sm text-gray-600 mb-4 space-y-1">
                          <p className="flex items-center space-x-2">
                            <span className="text-blue-500">📧</span>
                            <span>{student.email}</span>
                          </p>
                          <p className="flex items-center space-x-2">
                            <span className="text-green-500">📞</span>
                            <span>{student.contactNumber}</span>
                          </p>
                          <p className="flex items-center space-x-2">
                            <span className="text-orange-500">🎂</span>
                            <span>{new Date(student.dateOfBirth).toLocaleDateString()}</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100/50">
                      <div className="text-xs text-gray-500 font-medium bg-gray-50/50 px-3 py-1 rounded-full">
                        Joined: {new Date(student.createdAt || Date.now()).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="flex items-center space-x-3">
                        <motion.button
                          onClick={() => handleViewItem(student, 'student')}
                          className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="View Student"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">👁️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => {
                            setSelectedStudent(student);
                            setIsEditStudentModalOpen(true);
                          }}
                          className="p-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-2xl hover:from-green-600 hover:to-green-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          title="Edit Student"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">✏️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => {
                            const confirmDeactivate = window.confirm(
                              `Are you sure you want to ${student.isActive ? 'deactivate' : 'activate'} ${student.name}?`
                            );
                            if (confirmDeactivate) {
                              handleStudentStatusChange(student._id, !student.isActive);
                            }
                          }}
                          className={`p-3 text-white rounded-2xl transition-all duration-300 transform shadow-lg hover:shadow-xl ${
                            student.isActive
                              ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700'
                              : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700'
                          }`}
                          title={student.isActive ? 'Deactivate Student' : 'Activate Student'}
                          whileHover={{ scale: 1.1, rotate: student.isActive ? -5 : 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">{student.isActive ? '🚫' : '✅'}</span>
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {filteredStudents.length === 0 && students.length > 0 && (
              <motion.div
                className="text-center py-16 bg-gradient-to-r from-gray-50 to-gray-100 rounded-3xl shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="text-5xl mb-6"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  🔍
                </motion.div>
                <h3 className="text-xl font-bold text-gray-600 mb-3">No students match your filters</h3>
                <p className="text-gray-500 text-sm mb-6">
                  Try adjusting your search criteria or clear all filters.
                </p>
                <motion.button
                  onClick={clearStudentFilters}
                  className="px-8 py-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Clear All Filters
                </motion.button>
              </motion.div>
            )}

            {students.length === 0 && (
              <motion.div
                className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300 shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="text-6xl mb-6"
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  👨‍🎓
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Students Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-6">
                  Add your first student to get started with student management.
                </p>
                <motion.button
                  onClick={() => setIsStudentModalOpen(true)}
                  className="px-8 py-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Add First Student
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        );
      }
      case 'subjects': {
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-between items-center mb-8">
              <motion.h2
                className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                Manage Subjects
              </motion.h2>
              <motion.div
                className="flex flex-wrap gap-3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
              >
                <motion.button
                  onClick={() => setActiveSection('add-subject')}
                  className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-4 py-2 rounded-xl hover:from-purple-700 hover:to-purple-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center space-x-2">
                    <span>+</span>
                    <span>Add Subject</span>
                  </span>
                </motion.button>
                <motion.button
                  onClick={async () => {
                    if (seedingSubjects) return; // Prevent multiple clicks
                    setSeedingSubjects(true);
                    try {
                      await axios.post('http://localhost:5000/api/subjects/seed', {}, {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`
                        }
                      });
                      alert('Subjects seeded successfully!');
                      // Refresh subjects
                      const subjectsResponse = await axios.get('http://localhost:5000/api/subjects', {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`
                        }
                      });
                      setSubjects(subjectsResponse.data);

                      // Refresh classes to include the new subject
                      const classesResponse = await axios.get('http://localhost:5000/api/classes', {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`
                        }
                      });
                      setClasses(classesResponse.data);
                    } catch {
                      alert('Failed to seed subjects. They may already be seeded.');
                    } finally {
                      setSeedingSubjects(false);
                    }
                  }}
                  disabled={seedingSubjects}
                  className="bg-gradient-to-r from-green-600 to-green-700 text-white px-4 py-2 rounded-xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {seedingSubjects ? '🌱 Seeding...' : '🌱 Seed Subjects'}
                </motion.button>
                <motion.button
                  onClick={async () => {
                    if (window.confirm('This will remove any subjects with invalid data. Continue?')) {
                      try {
                        await axios.delete('http://localhost:5000/api/subjects/clear-invalid', {
                          headers: {
                            'Authorization': `Bearer ${localStorage.getItem('token')}`
                          }
                        });
                        alert('Invalid subjects cleared successfully!');
                        // Refresh subjects
                        const subjectsResponse = await axios.get('http://localhost:5000/api/subjects', {
                          headers: {
                            'Authorization': `Bearer ${localStorage.getItem('token')}`
                          }
                        });
                        setSubjects(subjectsResponse.data);
                      } catch {
                        alert('Failed to clear invalid subjects.');
                      }
                    }
                  }}
                  className="bg-gradient-to-r from-red-600 to-red-700 text-white px-4 py-2 rounded-xl hover:from-red-700 hover:to-red-800 shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  🧹 Clear Invalid
                </motion.button>
                <motion.button
                  onClick={handleClearDuplicates}
                  disabled={clearingDuplicates}
                  className="bg-gradient-to-r from-orange-600 to-orange-700 text-white px-4 py-2 rounded-xl hover:from-orange-700 hover:to-orange-800 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {clearingDuplicates ? '🧹 Clearing...' : '🧹 Clear Duplicates'}
                </motion.button>
              </motion.div>
            </div>

            {/* Enhanced Filters */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Search Subjects</label>
                  <input
                    type="text"
                    value={subjectSearchTerm}
                    onChange={(e) => setSubjectSearchTerm(e.target.value)}
                    placeholder="Search by name..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Class</label>
                  <select
                    value={subjectClassFilter}
                    onChange={(e) => setSubjectClassFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">All Classes</option>
                    <option value="Reception">Reception</option>
                    <option value="Year 1">Year 1</option>
                    <option value="Year 2">Year 2</option>
                    <option value="Year 3">Year 3</option>
                    <option value="Year 4">Year 4</option>
                    <option value="Year 5">Year 5</option>
                    <option value="Year 6">Year 6</option>
                    <option value="Year 7">Year 7</option>
                    <option value="Year 8">Year 8</option>
                    <option value="Year 9">Year 9</option>
                    <option value="Year 10">Year 10</option>
                    <option value="Year 11">Year 11</option>
                    <option value="Year 12">Year 12</option>
                    <option value="Year 13">Year 13</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Type</label>
                  <select
                    value={subjectTypeFilter}
                    onChange={(e) => setSubjectTypeFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  >
                    <option value="">All Types</option>
                    <option value="main">Main Subject</option>
                    <option value="optional">Optional Subject</option>
                  </select>
                </div>
                <div className="flex space-x-2">
                  <motion.button
                    onClick={clearAllFilters}
                    className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-600 hover:to-gray-700 shadow-lg transition-all duration-300"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Clear All
                  </motion.button>
                </div>
              </div>
            </motion.div>

            {/* Bulk Actions */}
            {selectedSubjects.length > 0 && (
              <motion.div
                className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-3xl p-6 mb-8 shadow-xl"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-semibold text-blue-800">
                      {selectedSubjects.length} subject{selectedSubjects.length !== 1 ? 's' : ''} selected
                    </span>
                    <motion.button
                      onClick={handleSelectAllSubjects}
                      className="text-sm text-blue-600 hover:text-blue-800 underline font-medium"
                      whileHover={{ scale: 1.05 }}
                    >
                      {selectedSubjects.length === filteredSubjectsForManagement.length ? 'Deselect All' : 'Select All'}
                    </motion.button>
                  </div>
                  <div className="flex space-x-3">
                    <motion.button
                      onClick={() => handleBulkEdit({ type: 'optional' })}
                      disabled={bulkOperationLoading}
                      className="px-4 py-2 bg-gradient-to-r from-yellow-500 to-yellow-600 text-white text-sm rounded-xl hover:from-yellow-600 hover:to-yellow-700 disabled:opacity-50 shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Mark as Optional
                    </motion.button>
                    <motion.button
                      onClick={() => handleBulkEdit({ type: 'main' })}
                      disabled={bulkOperationLoading}
                      className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white text-sm rounded-xl hover:from-green-600 hover:to-green-700 disabled:opacity-50 shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Mark as Main
                    </motion.button>
                    <motion.button
                      onClick={handleBulkDelete}
                      disabled={bulkOperationLoading}
                      className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white text-sm rounded-xl hover:from-red-600 hover:to-red-700 disabled:opacity-50 shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {bulkOperationLoading ? 'Deleting...' : 'Delete Selected'}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            )}

            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {filteredSubjectsForManagement.map((subject, index) => {
                // Find teacher assignments for this subject
                const teacherAssignments = [];
                classes.forEach(cls => {
                  const assignment = cls.teacherAssignments?.find(ta => ta.subject.toString() === subject._id.toString());
                  if (assignment) {
                    const teacher = teachers.find(t => t.user.toString() === assignment.teacher.toString());
                    if (teacher) {
                      teacherAssignments.push({
                        class: cls.level,
                        teacher: teacher.name
                      });
                    }
                  }
                });

                return (
                  <motion.div
                    key={subject._id}
                    className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 group"
                    initial={{ opacity: 0, y: 30, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: index * 0.1, duration: 0.5 }}
                    whileHover={{ y: -8, scale: 1.02 }}
                  >
                    <div className="flex flex-col h-full">
                      {/* Selection Checkbox */}
                      <div className="flex items-start mb-4">
                        <motion.input
                          type="checkbox"
                          checked={selectedSubjects.includes(subject._id)}
                          onChange={() => handleSelectSubject(subject._id)}
                          className="mt-1 mr-4 w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
                          whileHover={{ scale: 1.1 }}
                        />
                        <div className="flex-1">
                          <h3 className="font-bold text-xl text-gray-800 mb-3 group-hover:text-purple-600 transition-colors">{subject.name}</h3>
                          <div className="flex items-center gap-3 mb-4">
                            <motion.span
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                subject.type === 'main' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                              }`}
                              whileHover={{ scale: 1.05 }}
                            >
                              {subject.type}
                            </motion.span>
                            {subject.papers && (subject.applicableClassLevels.includes('Year 12') || subject.applicableClassLevels.includes('Year 13')) && (
                              <motion.span
                                className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800"
                                whileHover={{ scale: 1.05 }}
                              >
                                {subject.papers} Paper{subject.papers !== '1st' && subject.papers !== '2nd' ? 's' : ''}
                              </motion.span>
                            )}
                          </div>
                          <div className="text-sm text-gray-600 mb-4">
                            <p className="flex items-center space-x-2 mb-2">
                              <span className="text-blue-500">📚</span>
                              <span>Classes: {subject.applicableClassLevels.join(', ')}</span>
                            </p>
                            {teacherAssignments.length > 0 && (
                              <div className="mt-3 bg-gray-50/50 p-3 rounded-xl">
                                <p className="font-semibold text-gray-700 mb-2 flex items-center space-x-2">
                                  <span className="text-green-500">👨‍🏫</span>
                                  <span>Teachers:</span>
                                </p>
                                {teacherAssignments.slice(0, 2).map((assignment, idx) => (
                                  <p key={idx} className="text-xs text-gray-600 ml-6">
                                    {assignment.class}: {assignment.teacher}
                                  </p>
                                ))}
                                {teacherAssignments.length > 2 && (
                                  <p className="text-xs text-gray-500 ml-6">+{teacherAssignments.length - 2} more</p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100/50">
                        <div className="text-xs text-gray-500 font-medium bg-gray-50/50 px-3 py-1 rounded-full">
                          Created: {new Date(subject.createdAt || Date.now()).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </div>
                        <div className="flex items-center space-x-3">
                          <motion.button
                            onClick={() => handleEditSubject(subject)}
                            className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                            title="Edit Subject"
                            whileHover={{ scale: 1.1, rotate: 5 }}
                            whileTap={{ scale: 0.9 }}
                          >
                            <span className="text-sm">✏️</span>
                          </motion.button>
                          <motion.button
                            onClick={() => handleDeleteSubject(subject._id)}
                            className="p-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl hover:from-red-600 hover:to-red-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                            title="Delete Subject"
                            whileHover={{ scale: 1.1, rotate: -5 }}
                            whileTap={{ scale: 0.9 }}
                          >
                            <span className="text-sm">🗑️</span>
                          </motion.button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {subjects.length === 0 && (
              <motion.div
                className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300 shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="text-6xl mb-6"
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  📚
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Subjects Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-6">
                  Add subjects first, then assign them to students.
                </p>
                <div className="flex justify-center space-x-4">
                  <motion.button
                    onClick={() => setActiveSection('add-subject')}
                    className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl hover:from-purple-700 hover:to-purple-800 shadow-lg hover:shadow-xl transition-all duration-300 transform"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Add First Subject
                  </motion.button>
                  <motion.button
                    onClick={async () => {
                      if (seedingSubjects) return; // Prevent multiple clicks
                      setSeedingSubjects(true);
                      try {
                        await axios.post('http://localhost:5000/api/subjects/seed', {}, {
                          headers: {
                            'Authorization': `Bearer ${localStorage.getItem('token')}`
                          }
                        });
                        alert('Subjects seeded successfully!');
                        // Refresh subjects
                        const subjectsResponse = await axios.get('http://localhost:5000/api/subjects', {
                          headers: {
                            'Authorization': `Bearer ${localStorage.getItem('token')}`
                          }
                        });
                        setSubjects(subjectsResponse.data);
                      } catch {
                        alert('Failed to seed subjects. They may already be seeded.');
                      } finally {
                        setSeedingSubjects(false);
                      }
                    }}
                    disabled={seedingSubjects}
                    className="px-8 py-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {seedingSubjects ? '🌱 Seeding...' : '🌱 Seed Default Subjects'}
                  </motion.button>
                </div>
              </motion.div>
            )}

            {filteredSubjectsForManagement.length === 0 && subjects.length > 0 && (
              <motion.div
                className="text-center py-16 bg-gradient-to-r from-gray-50 to-gray-100 rounded-3xl shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 }}
              >
                <motion.div
                  className="text-5xl mb-6"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  🔍
                </motion.div>
                <h3 className="text-xl font-bold text-gray-600 mb-3">No subjects match your filters</h3>
                <p className="text-gray-500 text-sm mb-6">
                  Try adjusting your search criteria or clear all filters.
                </p>
                <motion.button
                  onClick={clearAllFilters}
                  className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl hover:from-purple-700 hover:to-purple-800 shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Clear All Filters
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        );
      }
      case 'add-subject':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => setActiveSection('subjects')}
                className="mr-4 text-purple-600 hover:text-purple-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Add New Subject</h2>
            </div>

            <form onSubmit={handleSubjectSubmit} className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject Name *
                  </label>
                  <input
                    type="text"
                    value={subjectForm.name}
                    onChange={(e) => setSubjectForm({...subjectForm, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                    placeholder="e.g., Mathematics, Physics, Chemistry"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type *
                  </label>
                  <select
                    value={subjectForm.type}
                    onChange={(e) => setSubjectForm({...subjectForm, type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="main">Main Subject</option>
                    <option value="optional">Optional Subject</option>
                  </select>
                </div>

                {subjectForm.applicableClassLevels.includes('HSC') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Papers (Required for H.S.C)
                    </label>
                    <input
                      type="text"
                      value={subjectForm.papers}
                      onChange={(e) => setSubjectForm({...subjectForm, papers: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="e.g., 1st, 2nd"
                      required={subjectForm.applicableClassLevels.includes('HSC')}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Applicable Class Levels *
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {['Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'].map(level => (
                      <label key={level} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={subjectForm.applicableClassLevels.includes(level)}
                          onChange={() => handleClassLevelToggle(level)}
                          className="mr-2"
                        />
                        <span className="text-sm">{level}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700 transition duration-200"
                >
                  Create Subject
                </button>
              </div>
            </form>
          </div>
        );
      case 'edit-subject':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => {
                  setActiveSection('subjects');
                  setEditingSubjectId(null);
                  setSubjectForm({
                    name: '',
                    type: 'main',
                    papers: '',
                    applicableClassLevels: []
                  });
                }}
                className="mr-4 text-purple-600 hover:text-purple-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Edit Subject</h2>
            </div>

            <form onSubmit={handleSubjectSubmit} className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject Name *
                  </label>
                  <input
                    type="text"
                    value={subjectForm.name}
                    onChange={(e) => setSubjectForm({...subjectForm, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type *
                  </label>
                  <select
                    value={subjectForm.type}
                    onChange={(e) => setSubjectForm({...subjectForm, type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="main">Main Subject</option>
                    <option value="optional">Optional Subject</option>
                  </select>
                </div>

                {(subjectForm.applicableClassLevels.includes('Year 12') || subjectForm.applicableClassLevels.includes('Year 13')) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Papers (Required for Year 12/13)
                    </label>
                    <input
                      type="text"
                      value={subjectForm.papers}
                      onChange={(e) => setSubjectForm({...subjectForm, papers: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required={subjectForm.applicableClassLevels.includes('Year 12') || subjectForm.applicableClassLevels.includes('Year 13')}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Applicable Class Levels *
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {['Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'].map(level => (
                      <label key={level} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={subjectForm.applicableClassLevels.includes(level)}
                          onChange={() => handleClassLevelToggle(level)}
                          className="mr-2"
                        />
                        <span className="text-sm">{level}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700 transition duration-200"
                >
                  Update Subject
                </button>
              </div>
            </form>
          </div>
        );
      case 'add-routine':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => setActiveSection('routines')}
                className="mr-4 text-blue-600 hover:text-blue-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Add New Routine</h2>
            </div>

            <form onSubmit={handleRoutineSubmit} className="bg-white p-6 rounded-lg shadow max-w-2xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Class *
                  </label>
                  <select
                    value={routineForm.class}
                    onChange={(e) => setRoutineForm({...routineForm, class: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls._id} value={cls.level}>Class {cls.level}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Section *
                  </label>
                  <select
                    value={routineForm.section}
                    onChange={(e) => setRoutineForm({...routineForm, section: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                    <option value="D">Section D</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Day of Week *
                  </label>
                  <select
                    value={routineForm.dayOfWeek}
                    onChange={(e) => setRoutineForm({...routineForm, dayOfWeek: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Period *
                  </label>
                  <select
                    value={routineForm.period}
                    onChange={(e) => {
                      const period = parseInt(e.target.value);
                      setRoutineForm({...routineForm, period});
                      updateTimesForPeriod(period);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    {[1,2,3,4,5,6].map(period => (
                      <option key={period} value={period}>Period {period}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject *
                  </label>
                  <select
                    value={routineForm.subject}
                    onChange={(e) => setRoutineForm({...routineForm, subject: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">
                      {routineForm.class ? 'Select Subject' : 'Select a class first'}
                    </option>
                    {filteredSubjects.map(subject => (
                      <option key={subject._id} value={subject._id}>{subject.name}</option>
                    ))}
                  </select>
                  {routineForm.class && filteredSubjects.length === 0 && (
                    <p className="text-sm text-gray-500 mt-1">
                      No subjects available for this class. Please seed subjects first.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Teacher *
                  </label>
                  <select
                    value={routineForm.teacher}
                    onChange={(e) => setRoutineForm({...routineForm, teacher: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    disabled={!routineForm.class || !routineForm.subject}
                  >
                    <option value="">
                      {routineForm.class && routineForm.subject ? 'Select Teacher' : 'Select class and subject first'}
                    </option>
                    {availableTeachers.map(teacher => (
                      <option key={teacher._id} value={teacher._id}>{teacher.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Room *
                  </label>
                  <input
                    type="text"
                    value={routineForm.room}
                    onChange={(e) => setRoutineForm({...routineForm, room: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Room 101"
                    required
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setActiveSection('routines')}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Create Routine
                </button>
              </div>
            </form>
          </div>
        );
      case 'routines':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <ClassSchedules
              routines={routines}
              setRoutines={setRoutines}
              classes={classes}
              subjects={subjects}
              teachers={teachers}
              onRoutineUpdated={handleRoutineUpdated}
            />
          </motion.div>
        );
      case 'appoint-teachers':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => setActiveSection('dashboard')}
                className="mr-4 text-blue-600 hover:text-blue-800"
              >
                ← Back to Dashboard
              </button>
            </div>
            <TeacherAppointments />
          </div>
        );
      case 'hero-sliders':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-between items-center mb-8">
              <motion.h2
                className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                Manage Hero Sliders
              </motion.h2>
              <motion.button
                onClick={() => setActiveSection('add-hero-slider')}
                className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="flex items-center space-x-2">
                  <span>+</span>
                  <span>Add Hero Slider</span>
                </span>
              </motion.button>
            </div>

            <motion.div
              className="grid grid-cols-1 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              {heroSliders.map((slider, index) => (
                <motion.div
                  key={slider._id}
                  className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2"
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                >
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex-1">
                      <h3 className="font-bold text-xl text-gray-800 mb-3">{slider.title}</h3>
                      <p className="text-gray-600 text-sm leading-relaxed mb-4">{slider.text}</p>
                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-medium">
                          Order: {slider.order}
                        </div>
                        <div className={`px-3 py-1 rounded-full font-medium ${
                          slider.active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                        }`}>
                          {slider.active ? '✅ Active' : '🚫 Inactive'}
                        </div>
                        {slider.buttons && slider.buttons.length > 0 && (
                          <div className="bg-purple-50 text-purple-700 px-3 py-1 rounded-full font-medium">
                            🎯 {slider.buttons.length} Button{slider.buttons.length !== 1 ? 's' : ''}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex space-x-3 ml-6">
                      <motion.button
                        onClick={() => {
                          setEditingHeroSlider(slider);
                          setActiveSection('edit-hero-slider');
                        }}
                        className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                        title="Edit Slider"
                        whileHover={{ scale: 1.1, rotate: 5 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <span className="text-sm">✏️</span>
                      </motion.button>
                      <motion.button
                        onClick={() => {
                          if (window.confirm('Are you sure you want to delete this hero slider?')) {
                            // Delete functionality
                            axios.delete(`http://localhost:5000/api/hero-sliders/${slider._id}`, {
                              headers: {
                                'Authorization': `Bearer ${localStorage.getItem('token')}`
                              }
                            }).then(() => {
                              setHeroSliders(prev => prev.filter(s => s._id !== slider._id));
                              alert('Hero slider deleted successfully!');
                            }).catch(() => {
                              alert('Failed to delete hero slider');
                            });
                          }
                        }}
                        className="p-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl hover:from-red-600 hover:to-red-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                        title="Delete Slider"
                        whileHover={{ scale: 1.1, rotate: -5 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <span className="text-sm">🗑️</span>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {heroSliders.length === 0 && (
              <motion.div
                className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300 shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
              >
                <motion.div
                  className="text-6xl mb-6"
                  animate={{ rotate: [0, 5, -5, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  🎠
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Hero Sliders Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-6">
                  Create hero sliders to customize your homepage banner.
                </p>
                <motion.button
                  onClick={() => setActiveSection('add-hero-slider')}
                  className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Add First Hero Slider
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        );
      case 'carousels':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-between items-center mb-8">
              <motion.h2
                className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                Manage Carousels
              </motion.h2>
              <motion.button
                onClick={() => setActiveSection('add-carousel')}
                className="bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="flex items-center space-x-2">
                  <span>+</span>
                  <span>Add Carousel</span>
                </span>
              </motion.button>
            </div>

            <motion.div
              className="grid grid-cols-1 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              {carousels.map((carousel, index) => (
                <motion.div
                  key={carousel._id}
                  className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2"
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                >
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex-1">
                      <h3 className="font-bold text-xl text-gray-800 mb-3">{carousel.title}</h3>
                      <p className="text-gray-600 text-sm leading-relaxed mb-4">{carousel.text}</p>
                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <div className="bg-green-50 text-green-700 px-3 py-1 rounded-full font-medium">
                          Order: {carousel.order}
                        </div>
                        <div className={`px-3 py-1 rounded-full font-medium ${
                          carousel.active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                        }`}>
                          {carousel.active ? '✅ Active' : '🚫 Inactive'}
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-3 ml-6">
                      <motion.button
                        onClick={() => {
                          setEditingCarousel(carousel);
                          setActiveSection('edit-carousel');
                        }}
                        className="p-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-2xl hover:from-green-600 hover:to-green-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                        title="Edit Carousel"
                        whileHover={{ scale: 1.1, rotate: 5 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <span className="text-sm">✏️</span>
                      </motion.button>
                      <motion.button
                        onClick={() => {
                          if (window.confirm('Are you sure you want to delete this carousel?')) {
                            // Delete functionality
                            axios.delete(`http://localhost:5000/api/carousels/${carousel._id}`, {
                              headers: {
                                'Authorization': `Bearer ${localStorage.getItem('token')}`
                              }
                            }).then(() => {
                              setCarousels(prev => prev.filter(c => c._id !== carousel._id));
                              alert('Carousel deleted successfully!');
                            }).catch(() => {
                              alert('Failed to delete carousel');
                            });
                          }
                        }}
                        className="p-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl hover:from-red-600 hover:to-red-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                        title="Delete Carousel"
                        whileHover={{ scale: 1.1, rotate: -5 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <span className="text-sm">🗑️</span>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {carousels.length === 0 && (
              <motion.div
                className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300 shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
              >
                <motion.div
                  className="text-6xl mb-6"
                  animate={{ rotate: [0, -5, 5, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  🎡
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Carousels Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-6">
                  Create carousels to showcase events and activities.
                </p>
                <motion.button
                  onClick={() => setActiveSection('add-carousel')}
                  className="px-8 py-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Add First Carousel
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        );
      case 'add-hero-slider':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => setActiveSection('hero-sliders')}
                className="mr-4 text-blue-600 hover:text-blue-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Add New Hero Slider</h2>
            </div>

            <form className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter slider title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Text *
                  </label>
                  <textarea
                    rows={3}
                    name="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter slider text"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Image (Optional)
                  </label>
                  <input
                    type="file"
                    name="image"
                    accept="image/*"
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>

                {/* Buttons Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Buttons (Optional)
                  </label>
                  <div id="buttons-container" className="space-y-3">
                    {/* Dynamic buttons will be added here */}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const container = document.getElementById('buttons-container');
                      const buttonDiv = document.createElement('div');
                      buttonDiv.className = 'flex items-center space-x-2 p-3 bg-gray-50 rounded-md';
                      buttonDiv.innerHTML = `
                        <input type="text" placeholder="Button Text" class="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        <input type="text" placeholder="Button Link" class="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        <input type="text" placeholder="CSS Class (optional)" class="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        <button type="button" onclick="this.parentElement.remove()" class="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 text-sm">Remove</button>
                      `;
                      container.appendChild(buttonDiv);
                    }}
                    className="mt-3 px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 text-sm"
                  >
                    + Add Button
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    name="order"
                    defaultValue={0}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    defaultChecked={true}
                    className="mr-2"
                  />
                  <label className="text-sm font-medium text-gray-700">
                    Active
                  </label>
                </div>

                <button
                  type="button"
                  onClick={async (e) => {
                    e.preventDefault();

                    const form = e.target.closest('form');
                    const formData = new FormData();

                    // Collect button data
                    const buttons = [];
                    const buttonElements = form.querySelectorAll('#buttons-container > div');
                    buttonElements.forEach(buttonDiv => {
                      const inputs = buttonDiv.querySelectorAll('input');
                      const text = inputs[0]?.value?.trim();
                      const link = inputs[1]?.value?.trim();
                      const cssClass = inputs[2]?.value?.trim();

                      if (text && link) {
                        buttons.push({ text, link, cssClass: cssClass || '' });
                      }
                    });

                    // Add form fields
                    const title = form.querySelector('input[name="title"]')?.value?.trim();
                    const text = form.querySelector('textarea[name="text"]')?.value?.trim();
                    const order = form.querySelector('input[name="order"]')?.value || '0';
                    const active = form.querySelector('input[type="checkbox"]').checked;

                    // Validate required fields
                    if (!title || !text) {
                      alert('Title and text are required');
                      return;
                    }

                    formData.append('title', title);
                    formData.append('text', text);
                    formData.append('buttons', JSON.stringify(buttons));
                    formData.append('order', order);
                    formData.append('active', active.toString());

                    // Add image if selected
                    const imageFile = form.querySelector('input[name="image"]').files[0];
                    if (imageFile) {
                      formData.append('image', imageFile);
                    }

                    try {
                      await axios.post('http://localhost:5000/api/hero-sliders', formData, {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`,
                          'Content-Type': 'multipart/form-data'
                        }
                      });

                      // Refresh hero sliders
                      const slidersResponse = await axios.get('http://localhost:5000/api/hero-sliders/admin', {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`
                        }
                      });
                      setHeroSliders(slidersResponse.data);

                      alert('Hero slider created successfully!');
                      setActiveSection('hero-sliders');
                    } catch (error) {
                      console.error('Error creating hero slider:', error);
                      alert(`Failed to create hero slider: ${error.response?.data?.error || error.message}`);
                    }
                  }}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition duration-200"
                >
                  Create Hero Slider
                </button>
              </div>
            </form>
          </div>
        );
      case 'add-carousel':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => setActiveSection('carousels')}
                className="mr-4 text-green-600 hover:text-green-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Add New Carousel</h2>
            </div>

            <form className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Enter carousel title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Text *
                  </label>
                  <textarea
                    rows={3}
                    name="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Enter carousel description text"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Image (Optional)
                  </label>
                  <input
                    type="file"
                    name="image"
                    accept="image/*"
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    name="order"
                    defaultValue={0}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    defaultChecked={true}
                    className="mr-2"
                  />
                  <label className="text-sm font-medium text-gray-700">
                    Active
                  </label>
                </div>

                <button
                  type="button"
                  onClick={async (e) => {
                    e.preventDefault();

                    const form = e.target.closest('form');
                    const formData = new FormData();

                    // Add form fields
                    const title = form.querySelector('input[name="title"]')?.value?.trim();
                    const text = form.querySelector('textarea[name="text"]')?.value?.trim();
                    const order = form.querySelector('input[name="order"]')?.value || '0';
                    const active = form.querySelector('input[type="checkbox"]').checked;

                    // Validate required fields
                    if (!title || !text) {
                      alert('Title and text are required');
                      return;
                    }

                    formData.append('title', title);
                    formData.append('text', text);
                    formData.append('order', order);
                    formData.append('active', active.toString());

                    // Add image if selected
                    const imageFile = form.querySelector('input[name="image"]').files[0];
                    if (imageFile) {
                      formData.append('image', imageFile);
                    }

                    try {
                      await axios.post('http://localhost:5000/api/carousels', formData, {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`,
                          'Content-Type': 'multipart/form-data'
                        }
                      });

                      // Refresh carousels
                      const carouselsResponse = await axios.get('http://localhost:5000/api/carousels/admin', {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`
                        }
                      });
                      setCarousels(carouselsResponse.data);

                      alert('Carousel created successfully!');
                      setActiveSection('carousels');
                    } catch (error) {
                      console.error('Error creating carousel:', error);
                      alert(`Failed to create carousel: ${error.response?.data?.error || error.message}`);
                    }
                  }}
                  className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition duration-200"
                >
                  Create Carousel
                </button>
              </div>
            </form>
          </div>
        );
      case 'edit-hero-slider':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => {
                  setEditingHeroSlider(null);
                  setActiveSection('hero-sliders');
                }}
                className="mr-4 text-blue-600 hover:text-blue-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Edit Hero Slider</h2>
            </div>

            <form className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    defaultValue={editingHeroSlider?.title || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter slider title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Text *
                  </label>
                  <textarea
                    rows={3}
                    name="text"
                    defaultValue={editingHeroSlider?.text || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter slider text"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Image (Optional - leave empty to keep current)
                  </label>
                  <input
                    type="file"
                    name="image"
                    accept="image/*"
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {editingHeroSlider?.image && (
                    <p className="text-sm text-gray-500 mt-1">Current image will be kept if no new image is selected</p>
                  )}
                </div>

                {/* Buttons Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Buttons (Optional)
                  </label>
                  <div id="edit-buttons-container" className="space-y-3">
                    {/* Load existing buttons */}
                    {editingHeroSlider?.buttons?.map((button, index) => (
                      <div key={index} className="flex items-center space-x-2 p-3 bg-gray-50 rounded-md">
                        <input type="text" defaultValue={button.text} placeholder="Button Text" className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        <input type="text" defaultValue={button.link} placeholder="Button Link" className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        <input type="text" defaultValue={button.cssClass || ''} placeholder="CSS Class (optional)" className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        <button type="button" onclick="this.parentElement.remove()" class="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 text-sm">Remove</button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const container = document.getElementById('edit-buttons-container');
                      const buttonDiv = document.createElement('div');
                      buttonDiv.className = 'flex items-center space-x-2 p-3 bg-gray-50 rounded-md';
                      buttonDiv.innerHTML = `
                        <input type="text" placeholder="Button Text" class="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        <input type="text" placeholder="Button Link" class="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        <input type="text" placeholder="CSS Class (optional)" class="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                        <button type="button" onclick="this.parentElement.remove()" class="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 text-sm">Remove</button>
                      `;
                      container.appendChild(buttonDiv);
                    }}
                    className="mt-3 px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 text-sm"
                  >
                    + Add Button
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    name="order"
                    defaultValue={editingHeroSlider?.order || 0}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    defaultChecked={editingHeroSlider?.active ?? true}
                    className="mr-2"
                  />
                  <label className="text-sm font-medium text-gray-700">
                    Active
                  </label>
                </div>

                <button
                  type="button"
                  onClick={async (e) => {
                    e.preventDefault();

                    const form = e.target.closest('form');
                    const formData = new FormData();

                    // Collect button data
                    const buttons = [];
                    const buttonElements = form.querySelectorAll('#edit-buttons-container > div');
                    buttonElements.forEach(buttonDiv => {
                      const inputs = buttonDiv.querySelectorAll('input');
                      const text = inputs[0]?.value?.trim();
                      const link = inputs[1]?.value?.trim();
                      const cssClass = inputs[2]?.value?.trim();

                      if (text && link) {
                        buttons.push({ text, link, cssClass: cssClass || '' });
                      }
                    });

                    // Add form fields
                    const title = form.querySelector('input[name="title"]')?.value?.trim();
                    const text = form.querySelector('textarea[name="text"]')?.value?.trim();
                    const order = form.querySelector('input[name="order"]')?.value || '0';
                    const active = form.querySelector('input[type="checkbox"]').checked;

                    // Validate required fields
                    if (!title || !text) {
                      alert('Title and text are required');
                      return;
                    }

                    formData.append('title', title);
                    formData.append('text', text);
                    formData.append('buttons', JSON.stringify(buttons));
                    formData.append('order', order);
                    formData.append('active', active.toString());

                    // Add image if selected
                    const imageFile = form.querySelector('input[name="image"]').files[0];
                    if (imageFile) {
                      formData.append('image', imageFile);
                    }

                    try {
                      await axios.put(`http://localhost:5000/api/hero-sliders/${editingHeroSlider._id}`, formData, {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`,
                          'Content-Type': 'multipart/form-data'
                        }
                      });

                      // Refresh hero sliders
                      const slidersResponse = await axios.get('http://localhost:5000/api/hero-sliders/admin', {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`
                        }
                      });
                      setHeroSliders(slidersResponse.data);

                      alert('Hero slider updated successfully!');
                      setEditingHeroSlider(null);
                      setActiveSection('hero-sliders');
                    } catch (error) {
                      console.error('Error updating hero slider:', error);
                      alert(`Failed to update hero slider: ${error.response?.data?.error || error.message}`);
                    }
                  }}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition duration-200"
                >
                  Update Hero Slider
                </button>
              </div>
            </form>
          </div>
        );
      case 'edit-carousel':
        return (
          <div>
            <div className="flex items-center mb-6">
              <button
                onClick={() => {
                  setEditingCarousel(null);
                  setActiveSection('carousels');
                }}
                className="mr-4 text-green-600 hover:text-green-800"
              >
                ← Back
              </button>
              <h2 className="text-2xl font-bold">Edit Carousel</h2>
            </div>

            <form className="bg-white p-6 rounded-lg shadow">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    defaultValue={editingCarousel?.title || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Enter carousel title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Text *
                  </label>
                  <textarea
                    rows={3}
                    name="text"
                    defaultValue={editingCarousel?.text || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Enter carousel description text"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Image (Optional - leave empty to keep current)
                  </label>
                  <input
                    type="file"
                    name="image"
                    accept="image/*"
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {editingCarousel?.image && (
                    <p className="text-sm text-gray-500 mt-1">Current image will be kept if no new image is selected</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    name="order"
                    defaultValue={editingCarousel?.order || 0}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    defaultChecked={editingCarousel?.active ?? true}
                    className="mr-2"
                  />
                  <label className="text-sm font-medium text-gray-700">
                    Active
                  </label>
                </div>

                <button
                  type="button"
                  onClick={async (e) => {
                    e.preventDefault();

                    const form = e.target.closest('form');
                    const formData = new FormData();

                    // Add form fields
                    const title = form.querySelector('input[name="title"]')?.value?.trim();
                    const text = form.querySelector('textarea[name="text"]')?.value?.trim();
                    const order = form.querySelector('input[name="order"]')?.value || '0';
                    const active = form.querySelector('input[type="checkbox"]').checked;

                    // Validate required fields
                    if (!title || !text) {
                      alert('Title and text are required');
                      return;
                    }

                    formData.append('title', title);
                    formData.append('text', text);
                    formData.append('order', order);
                    formData.append('active', active.toString());

                    // Add image if selected
                    const imageFile = form.querySelector('input[name="image"]').files[0];
                    if (imageFile) {
                      formData.append('image', imageFile);
                    }

                    try {
                      await axios.put(`http://localhost:5000/api/carousels/${editingCarousel._id}`, formData, {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`,
                          'Content-Type': 'multipart/form-data'
                        }
                      });

                      // Refresh carousels
                      const carouselsResponse = await axios.get('http://localhost:5000/api/carousels/admin', {
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`
                        }
                      });
                      setCarousels(carouselsResponse.data);

                      alert('Carousel updated successfully!');
                      setEditingCarousel(null);
                      setActiveSection('carousels');
                    } catch (error) {
                      console.error('Error updating carousel:', error);
                      alert(`Failed to update carousel: ${error.response?.data?.error || error.message}`);
                    }
                  }}
                  className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition duration-200"
                >
                  Update Carousel
                </button>
              </div>
            </form>
          </div>
        );
      case 'fees':
        return <FeeManagement />;
      case 'exam-schedules':
        return <ExamSchedules />;
      case 'analytics':
        return <AnalyticsDashboard />;
      case 'settings':
        return <SettingsManagement />;
      case 'holidays':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-between items-center mb-8">
              <motion.h2
                className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                Holiday Management
              </motion.h2>
              <motion.button
                onClick={() => {
                  setEditingHoliday(null);
                  setIsHolidayModalOpen(true);
                }}
                className="bg-gradient-to-r from-red-600 to-red-700 text-white px-6 py-3 rounded-2xl hover:from-red-700 hover:to-red-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="flex items-center space-x-2">
                  <span>+</span>
                  <span>Add Holiday</span>
                </span>
              </motion.button>
            </div>

            {holidays.length > 0 ? (
              <motion.div
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                {holidays.map((holiday, index) => (
                  <motion.div
                    key={holiday._id}
                    className="bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 group"
                    initial={{ opacity: 0, y: 30, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: index * 0.1, duration: 0.5 }}
                    whileHover={{ y: -8, scale: 1.02 }}
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-800 mb-3 group-hover:text-red-600 transition-colors">{holiday.title}</h3>
                        <div className="mb-4">
                          <p className="text-gray-600 text-sm mb-2 flex items-center space-x-2">
                            <span className="text-blue-500">📅</span>
                            <span>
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
                            </span>
                          </p>
                          {holiday.description && (
                            <p className="text-gray-500 text-sm leading-relaxed bg-gray-50/50 p-3 rounded-xl">{holiday.description}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <motion.span
                            className={`inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full ${
                              holiday.type === 'government' ? 'bg-blue-100 text-blue-800' :
                              holiday.type === 'school' ? 'bg-green-100 text-green-800' :
                              holiday.type === 'religious' ? 'bg-purple-100 text-purple-800' :
                              'bg-gray-100 text-gray-800'
                            }`}
                            whileHover={{ scale: 1.05 }}
                          >
                            {holiday.type}
                          </motion.span>
                          {holiday.isRecurring && (
                            <motion.span
                              className="inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800"
                              whileHover={{ scale: 1.05 }}
                            >
                              🔄 Recurring
                            </motion.span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col space-y-3 ml-6">
                        <motion.button
                          onClick={() => handleEditHoliday(holiday)}
                          className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">✏️</span>
                        </motion.button>
                        <motion.button
                          onClick={() => handleDeleteHoliday(holiday._id)}
                          className="p-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl hover:from-red-600 hover:to-red-700 transition-all duration-300 transform shadow-lg hover:shadow-xl"
                          whileHover={{ scale: 1.1, rotate: -5 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <span className="text-sm">🗑️</span>
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.div
                className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300 shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
              >
                <motion.div
                  className="text-6xl mb-6"
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  🎉
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-600 mb-3">No Holidays Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-6">
                  Add holidays to mark special days on the school calendar.
                </p>
                <motion.button
                  onClick={() => {
                    setEditingHoliday(null);
                    setIsHolidayModalOpen(true);
                  }}
                  className="px-8 py-4 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl hover:from-red-700 hover:to-red-800 shadow-lg hover:shadow-xl transition-all duration-300 transform"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Add First Holiday
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        );
      case 'events':
        return <EventManagement />;
      case 'support':
        return <SupportSystem />;
      case 'role-management':
        return <RoleManagement />;
      default:
        return <div>Section not found</div>;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="floating-bg-1 absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-red-400/20 to-pink-400/20 rounded-full blur-3xl"></div>
        <div className="floating-bg-2 absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-3xl"></div>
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
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center shadow-xl overflow-hidden ring-4 ring-white/50">
                <span className="text-3xl text-white">👑</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-lg"></div>
            </div>
            <h3 className="font-bold text-xl text-gray-800 mb-1">{user.name}</h3>
            <p className="text-red-600 font-medium mb-2">Administrator</p>
            <div className="bg-gray-50/80 rounded-xl p-3">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-800">Role:</span> Super Admin
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-6">
          <nav className="space-y-2">
            {(() => {
              const menuItems = [
                { id: 'dashboard', label: 'Dashboard', icon: '📊', color: 'red' },
                { id: 'teachers', label: 'Teachers', icon: '👨‍🏫', color: 'red', section: 'User Management' },
                { id: 'students', label: 'Students', icon: '👨‍🎓', color: 'red', section: 'User Management' },
                { id: 'parents', label: 'Parents', icon: '👨‍👩‍👧‍👦', color: 'red', section: 'User Management' },
                { id: 'subjects', label: 'Subjects', icon: '📚', color: 'blue', section: 'Academic Management' },
                { id: 'appoint-teachers', label: 'Teacher Appointments', icon: '👨‍🏫', color: 'blue', section: 'Academic Management' },
                { id: 'routines', label: 'Class Schedules', icon: '📅', color: 'blue', section: 'Academic Management' },
                { id: 'exam-schedules', label: 'Exam Schedules', icon: '📝', color: 'blue', section: 'Academic Management' },
                { id: 'fees', label: 'Fee Collection', icon: '💰', color: 'green', section: 'Academic Management' },
                { id: 'notices', label: 'Notices', icon: '📢', color: 'red', section: 'Content Management' },
                { id: 'news', label: 'News', icon: '📰', color: 'red', section: 'Content Management' },
                { id: 'hero-sliders', label: 'Hero Sliders', icon: '🎠', color: 'red', section: 'Content Management' },
                { id: 'carousels', label: 'Carousels', icon: '🎡', color: 'red', section: 'Content Management' },
                { id: 'holidays', label: 'Holidays', icon: '🎉', color: 'red', section: 'Content Management' },
                { id: 'events', label: 'Events', icon: '📅', color: 'red', section: 'Content Management' },
                { id: 'support', label: 'Support & Helpdesk', icon: '🆘', color: 'red', section: 'Content Management' },
                { id: 'role-management', label: 'Role Management', icon: '👥', color: 'purple', section: 'System Management' },
                { id: 'analytics', label: 'Analytics Dashboard', icon: '📊', color: 'purple', section: 'System Management' },
                { id: 'settings', label: 'Settings & Configuration', icon: '⚙️', color: 'indigo', section: 'System Management' }
              ];

              // Filter menu items based on user permissions
              const filteredMenuItems = menuItems.filter(item => userPermissions.includes(item.id));

              // Sort items by section to group them in specific order
              const sectionOrder = {
                '': 1, // Dashboard (no section)
                'User Management': 2,
                'Academic Management': 3,
                'Content Management': 4,
                'System Management': 5
              };

              const sortedMenuItems = [...filteredMenuItems].sort((a, b) => {
                const aSection = a.section || '';
                const bSection = b.section || '';
                const aOrder = sectionOrder[aSection] || 999;
                const bOrder = sectionOrder[bSection] || 999;

                if (aOrder !== bOrder) return aOrder - bOrder;
                return 0;
              });

              let currentSection = null;
              return sortedMenuItems.map((item, index) => {
                const showSection = item.section && item.section !== currentSection;
                if (showSection) currentSection = item.section;

                return (
                  <div key={item.id}>
                    {showSection && (
                      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 mb-2 mt-6">
                        {item.section}
                      </div>
                    )}
                    <button
                      onClick={() => setActiveSection(item.id)}
                      className={`admin-menu-item w-full text-left px-5 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] group ${
                        activeSection === item.id
                          ? `bg-${item.color}-500 text-white shadow-xl shadow-${item.color}-500/25`
                          : 'hover:bg-white/80 hover:shadow-lg text-gray-700'
                      }`}
                      style={{ animationDelay: `${index * 50}ms` }}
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
                  </div>
                );
              });
            })()}
            <div className="pt-4 border-t border-gray-100/50">
              <button
                onClick={handleLogout}
                className="admin-menu-item w-full text-left px-5 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] hover:bg-red-50 hover:shadow-lg text-red-600 font-medium"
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
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                <img
                  src={schoolLogo}
                  alt="School Logo"
                  className="w-6 h-6 object-contain"
                />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-800">Admin Portal</h1>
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
          <div className={activeSection === 'routines' ? 'w-full' : 'max-w-7xl mx-auto'}>
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Add Teacher Modal */}
      <AddTeacherModal
        isOpen={isTeacherModalOpen}
        onClose={() => setIsTeacherModalOpen(false)}
        onTeacherAdded={(newTeacher) => {
          setTeachers(prev => [...prev, newTeacher]);
        }}
      />

      {/* Add Student Modal */}
      <AddStudentModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onStudentAdded={async (newStudent) => {
          setStudents(prev => [...prev, newStudent]);
          // Refresh the students list to ensure it's up to date
          try {
            const response = await axios.get('http://localhost:5000/api/students', {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
              }
            });
            setStudents(response.data);
          } catch (err) {
            console.error('Error refreshing students list:', err);
          }
        }}
      />

      {/* Edit Teacher Modal */}
      <EditTeacherModal
        isOpen={isEditTeacherModalOpen}
        onClose={() => setIsEditTeacherModalOpen(false)}
        teacher={selectedTeacher}
        onTeacherUpdated={handleTeacherUpdated}
      />

      {/* Edit Student Modal */}
      <EditStudentModal
        isOpen={isEditStudentModalOpen}
        onClose={() => setIsEditStudentModalOpen(false)}
        student={selectedStudent}
        onStudentUpdated={handleStudentUpdated}
      />

      {/* Add Parent Modal */}
      <AddParentModal
        isOpen={isParentModalOpen}
        onClose={() => setIsParentModalOpen(false)}
        onParentAdded={(newParent) => {
          setParents(prev => [...prev, newParent]);
        }}
      />

      {/* Edit Parent Modal */}
      <EditParentModal
        isOpen={isEditParentModalOpen}
        onClose={() => setIsEditParentModalOpen(false)}
        parent={selectedParent}
        onParentUpdated={(updatedParent) => {
          setParents(prev => prev.map(parent =>
            parent._id === updatedParent._id ? updatedParent : parent
          ));
        }}
      />


      {/* Add Holiday Modal */}
      <AddHolidayModal
        isOpen={isHolidayModalOpen}
        onClose={() => {
          setIsHolidayModalOpen(false);
          setEditingHoliday(null);
        }}
        onHolidayAdded={handleHolidayAdded}
        onHolidayUpdated={handleHolidayUpdated}
        editingHoliday={editingHoliday}
      />

    </div>
  );
};

export default AdminPortal;