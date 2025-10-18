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
import EventManagement from './EventManagement';
import SupportSystem from './SupportSystem';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import schoolLogo from '../assets/school-logo.png';
import { Bar, Pie } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import { ResponsiveBar } from '@nivo/bar';
import { ResponsivePie } from '@nivo/pie';

gsap.registerPlugin(ScrollTrigger);

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

const AdminPortal = () => {
  const { user, logout, authChecked } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('dashboard');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'detail'
  const [selectedItem, setSelectedItem] = useState(null);
  const [academicManagementExpanded, setAcademicManagementExpanded] = useState(false);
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
    gsap.from('.admin-card', {
      opacity: 0,
      y: 50,
      duration: 0.8,
      stagger: 0.2,
      ease: 'power2.out'
    });

    gsap.from('.admin-menu-item', {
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
        const response = await axios.get('http://localhost:5000/api/notices');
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

  if (!user || (user.role !== 'admin' && user.role !== 'Super Admin')) {
    return (
      <div className="text-center mt-10 p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
          <h2 className="text-xl font-bold text-red-800 mb-4">Access Denied</h2>
          <p className="text-red-600 mb-4">
            You need to be logged in as an administrator to access this page.
          </p>
          <div className="text-left bg-gray-50 p-4 rounded mb-4">
            <h3 className="font-semibold text-gray-800 mb-2">Admin Login Credentials:</h3>
            <p className="text-sm text-gray-600"><strong>Email:</strong> admin@school.com</p>
            <p className="text-sm text-gray-600"><strong>Password:</strong> admin123</p>
          </div>
          <p className="text-sm text-gray-500">
            Current user: {user ? `${user.name} (${user.role})` : 'Not logged in'}
          </p>
        </div>
      </div>
    );
  }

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
                      <div className="bg-purple-100 text-purple-800 text-sm px-3 py-1 rounded inline-block mb-4">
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
                            <span key={subject} className="px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
                              {subject}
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
        // Calculate breakdowns
        const noticeBreakdown = notices.reduce((acc, notice) => {
          acc[notice.type] = (acc[notice.type] || 0) + 1;
          return acc;
        }, {});

        const newsBreakdown = news.reduce((acc, item) => {
          acc[item.type] = (acc[item.type] || 0) + 1;
          return acc;
        }, {});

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
                 rank === 'Associate Teacher' ? '#DDD6FE' : '#EDE9FE'
        }));

        const studentChartData = Object.entries(studentBreakdown).map(([classLevel, count]) => ({
          class: classLevel,
          students: count
        }));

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

            {/* Combined Statistics and Breakdowns */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Notices */}
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center admin-card">
                <div className="text-6xl font-heading font-bold text-blue-600 mb-2">{notices.length}</div>
                <h3 className="text-xl font-heading font-semibold text-blue-800 mb-4">Total Notices</h3>
                <div className="text-left">
                  <h4 className="text-sm font-medium text-blue-700 mb-2 font-sans">Notices by Type:</h4>
                  <div className="space-y-1">
                    {['academic', 'teacher', 'student'].map(type => (
                      <div key={type} className="flex justify-between items-center text-sm font-sans">
                        <span className="capitalize text-blue-600">{type}</span>
                        <span className="font-semibold text-blue-800">{noticeBreakdown[type] || 0}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* News */}
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center admin-card">
                <div className="text-6xl font-heading font-bold text-green-600 mb-2">{news.length}</div>
                <h3 className="text-xl font-heading font-semibold text-green-800 mb-4">Total News</h3>
                <div className="text-left">
                  <h4 className="text-sm font-medium text-green-700 mb-2 font-sans">News by Type:</h4>
                  <div className="space-y-1">
                    {['general', 'academic', 'event', 'achievement'].map(type => (
                      <div key={type} className="flex justify-between items-center text-sm font-sans">
                        <span className="capitalize text-green-600">{type}</span>
                        <span className="font-semibold text-green-800">{newsBreakdown[type] || 0}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Teachers */}
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center admin-card">
                <div className="text-6xl font-heading font-bold text-purple-600 mb-2">{teachers.length}</div>
                <h3 className="text-xl font-heading font-semibold text-purple-800 mb-4">Total Teachers</h3>
                <div className="text-left">
                  <h4 className="text-sm font-medium text-purple-700 mb-2 font-sans">Teachers by Rank:</h4>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {['Principal', 'Vice Principal', 'Senior Teacher', 'Associate Teacher', 'Assistant Teacher' ].map(rank => (
                      <div key={rank} className="flex justify-between items-center text-sm font-sans">
                        <span className="text-purple-600">{rank}</span>
                        <span className="font-semibold text-purple-800">{teacherBreakdown[rank] || 0}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Students */}
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 text-center admin-card">
                <div className="text-6xl font-heading font-bold text-orange-600 mb-2">{students.length}</div>
                <h3 className="text-xl font-heading font-semibold text-orange-800 mb-4">Total Students</h3>
                <div className="text-left">
                  <h4 className="text-sm font-medium text-orange-700 mb-2 font-sans">Students by Class:</h4>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {['Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'].map(classLevel => (
                      <div key={classLevel} className="flex justify-between items-center text-sm font-sans">
                        <span className="text-orange-600">{classLevel}</span>
                        <span className="font-semibold text-orange-800">{studentBreakdown[classLevel] || 0}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Advanced Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Student Distribution Chart */}
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 admin-card">
                <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6 text-center">Student Distribution by Class</h3>
                <div className="h-80">
                  <Bar data={studentBarData} options={chartOptions} />
                </div>
              </div>

              {/* Teacher Distribution Chart */}
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 admin-card">
                <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6 text-center">Teacher Distribution by Rank</h3>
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
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 admin-card">
                <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6 text-center">Student Gender Distribution</h3>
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

              {/* Content Analytics Chart */}
              <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/30 admin-card">
                <h3 className="text-2xl font-heading font-bold text-gray-800 mb-6 text-center">Content Analytics</h3>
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
                  <div className="flex justify-between items-center p-4 bg-orange-50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-orange-500 rounded-full mr-3"></div>
                      <span className="font-medium">Draft Content</span>
                    </div>
                    <span className="text-2xl font-bold text-orange-600">
                      {notices.filter(n => !n.published).length + news.filter(n => !n.published).length}
                    </span>
                  </div>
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
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Manage Notices</h2>
              <div className="flex space-x-2">
                <button
                  onClick={() => setActiveSection('add-notice')}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  + Add Notice
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-lg shadow mb-6">
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Type</label>
                  <select
                    value={noticeTypeFilter}
                    onChange={(e) => setNoticeTypeFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                <button
                  onClick={() => setNoticeTypeFilter('')}
                  className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
                >
                  Clear Filter
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredNotices.map(notice => (
                <div key={notice._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition duration-200">
                  <div className="flex flex-col h-full">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-2 line-clamp-2">{notice.title}</h3>
                      <p className="text-gray-600 text-sm mb-3 line-clamp-3">{notice.content}</p>
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          notice.type === 'general' ? 'bg-gray-100 text-gray-800' :
                          notice.type === 'administrative' ? 'bg-red-100 text-red-800' :
                          notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                          notice.type === 'teacher' ? 'bg-green-100 text-green-800' :
                          notice.type === 'parent' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-purple-100 text-purple-800'
                        }`}>
                          {notice.type}
                        </span>
                        {notice.pinned && (
                          <span className="px-2 py-1 rounded text-xs bg-red-100 text-red-800">
                            📌 Pinned
                          </span>
                        )}
                      </div>
                      {notice.attachments && notice.attachments.length > 0 && (
                        <div className="mb-3">
                          <p className="text-xs text-gray-500">
                            📎 {notice.attachments.length} attachment{notice.attachments.length !== 1 ? 's' : ''}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                      <div className="text-xs text-gray-500">
                        {new Date(notice.createdAt || Date.now()).toLocaleDateString()}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleViewItem(notice, 'notice')}
                          className="px-2 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition duration-200"
                          title="View Notice"
                        >
                          👁️ View
                        </button>
                        <button
                          onClick={() => handleEditNotice(notice)}
                          className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition duration-200"
                          title="Edit Notice"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDeleteNotice(notice._id)}
                          className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 transition duration-200"
                          title="Delete Notice"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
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
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Manage News</h2>
              <button
                onClick={() => setActiveSection('add-news')}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                + Add News
              </button>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-lg shadow mb-6">
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Type</label>
                  <select
                    value={newsTypeFilter}
                    onChange={(e) => setNewsTypeFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">All Types</option>
                    <option value="general">General</option>
                    <option value="academic">Academic</option>
                    <option value="event">Event</option>
                    <option value="achievement">Achievement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Tag</label>
                  <input
                    type="text"
                    value={newsTagFilter}
                    onChange={(e) => setNewsTagFilter(e.target.value)}
                    placeholder="Enter tag..."
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <button
                  onClick={() => { setNewsTypeFilter(''); setNewsTagFilter(''); }}
                  className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredNews.map(item => (
                <div key={item._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition duration-200">
                  <div className="flex flex-col h-full">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-2 line-clamp-2">{item.title}</h3>
                      <p className="text-gray-600 text-sm mb-3 line-clamp-3">{item.content}</p>
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          item.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                          item.type === 'event' ? 'bg-green-100 text-green-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {item.type}
                        </span>
                        {item.layout && (
                          <span className="px-2 py-1 rounded text-xs bg-purple-100 text-purple-800">
                            {item.layout}
                          </span>
                        )}
                        {item.published ? (
                          <span className="px-2 py-1 rounded text-xs bg-green-100 text-green-800">
                            Published
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded text-xs bg-yellow-100 text-yellow-800">
                            Draft
                          </span>
                        )}
                      </div>
                      {item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {item.tags.slice(0, 3).map(tag => (
                            <span key={tag} className="px-2 py-1 rounded text-xs bg-yellow-100 text-yellow-800">
                              #{tag}
                            </span>
                          ))}
                          {item.tags.length > 3 && (
                            <span className="text-xs text-gray-500">+{item.tags.length - 3} more</span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                      <div className="text-xs text-gray-500">
                        {new Date(item.createdAt || Date.now()).toLocaleDateString()}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleViewItem(item, 'news')}
                          className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition duration-200"
                          title="View News"
                        >
                          👁️ View
                        </button>
                        <button
                          onClick={() => handleEditNews(item)}
                          className="px-2 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition duration-200"
                          title="Edit News"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDeleteNews(item._id)}
                          className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 transition duration-200"
                          title="Delete News"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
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
        const sortedTeachers = [...teachers].sort((a, b) => {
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
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Manage Teachers</h2>
              <button
                onClick={() => setIsTeacherModalOpen(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                + Add Teacher
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedTeachers.map((teacher) => (
                <div key={teacher._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition duration-200">
                  <div className="flex flex-col h-full">
                    <div className="flex-1">
                      {/* Profile Photo */}
                      <div className="h-32 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center mb-4">
                        {teacher.profilePhoto ? (
                          <img
                            src={`http://localhost:5000/api/teachers/photo/${teacher.profilePhoto.filename}`}
                            alt={teacher.name}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <div className="text-4xl text-blue-400">👨‍🏫</div>
                        )}
                      </div>

                      <h3 className="font-bold text-lg mb-1">{teacher.name}</h3>
                      {teacher.rank && (
                        <p className="text-purple-600 font-medium text-sm mb-2">({teacher.rank})</p>
                      )}
                      <div className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded inline-block mb-2">
                        {teacher.teacherId || `TE-${teacher._id?.slice(-4).toUpperCase()}`}
                      </div>
                      
                      <p className="text-blue-600 text-sm mb-2">{teacher.educationQualification}</p>
                      <p className="text-gray-600 text-sm mb-3">{teacher.researchSubject}</p>

                      <div className="text-sm text-gray-600">
                        <p>📞 {teacher.contactNumber}</p>
                        <p>📚 {teacher.subjects?.join(', ')}</p>
                        <p>⭐ {teacher.experience} years experience</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                      <div className="text-xs text-gray-500">
                        Joined: {new Date(teacher.createdAt || Date.now()).toLocaleDateString()}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleViewItem(teacher, 'teacher')}
                          className="px-2 py-1 bg-purple-500 text-white text-xs rounded hover:bg-purple-600 transition duration-200"
                          title="View Teacher"
                        >
                          👁️ View
                        </button>
                        <button
                          onClick={() => {
                            setSelectedTeacher(teacher);
                            setIsEditTeacherModalOpen(true);
                          }}
                          className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition duration-200"
                          title="Edit Teacher"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => {
                            const confirmDeactivate = window.confirm(
                              `Are you sure you want to ${teacher.isActive ? 'deactivate' : 'activate'} ${teacher.name}?`
                            );
                            if (confirmDeactivate) {
                              handleTeacherStatusChange(teacher._id, !teacher.isActive);
                            }
                          }}
                          className={`px-2 py-1 text-white text-xs rounded transition duration-200 ${
                            teacher.isActive
                              ? 'bg-yellow-500 hover:bg-yellow-600'
                              : 'bg-green-500 hover:bg-green-600'
                          }`}
                          title={teacher.isActive ? 'Deactivate Teacher' : 'Activate Teacher'}
                        >
                          {teacher.isActive ? '🚫 Deactivate' : '✅ Activate'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {teachers.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <div className="text-5xl mb-4">👨‍🏫</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Teachers Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                  Add your first teacher to get started with faculty management.
                </p>
                <button
                  onClick={() => setIsTeacherModalOpen(true)}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200"
                >
                  Add First Teacher
                </button>
              </div>
            )}
          </div>
        );
      }
      case 'parents':
        return (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Manage Parents</h2>
              <button
                onClick={() => setIsParentModalOpen(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                + Add Parent
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {parents.map((parent) => (
                <div key={parent._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition duration-200">
                  <div className="flex flex-col h-full">
                    <div className="flex-1">
                      {/* Profile Photo */}
                      <div className="h-32 bg-gradient-to-br from-green-100 to-green-200 rounded-lg flex items-center justify-center mb-4">
                        <div className="text-4xl text-green-400">👨‍👩‍👧‍👦</div>
                      </div>

                      <h3 className="font-bold text-lg mb-2">{parent.name}</h3>
                      <div className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mb-2 inline-block">
                        {parent.parentId || `PA-${parent._id?.slice(-4).toUpperCase()}`}
                      </div>
                      <p className="text-gray-600 text-sm mb-2">
                        {parent.relationship} • {parent.occupation}
                      </p>

                      <div className="text-sm text-gray-600">
                        <p>📧 {parent.email}</p>
                        <p>📞 {parent.phone}</p>
                        <p>🏠 {parent.address}</p>
                        <p>👶 {parent.children?.length || 0} children</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                      <div className="text-xs text-gray-500">
                        Joined: {new Date(parent.createdAt || Date.now()).toLocaleDateString()}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleViewItem(parent, 'parent')}
                          className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition duration-200"
                          title="View Parent"
                        >
                          👁️ View
                        </button>
                        <button
                          onClick={() => {
                            setSelectedParent(parent);
                            setIsEditParentModalOpen(true);
                          }}
                          className="px-2 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition duration-200"
                          title="Edit Parent"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => {
                            const confirmDeactivate = window.confirm(
                              `Are you sure you want to delete ${parent.name}?`
                            );
                            if (confirmDeactivate) {
                              handleParentDelete(parent._id);
                            }
                          }}
                          className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 transition duration-200"
                          title="Delete Parent"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {parents.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <div className="text-5xl mb-4">👨‍👩‍👧‍👦</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Parents Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                  Add your first parent to get started with parent management.
                </p>
                <button
                  onClick={() => setIsParentModalOpen(true)}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200"
                >
                  Add First Parent
                </button>
              </div>
            )}
          </div>
        );
      case 'students': {
        const filteredStudents = students.filter(student => {
          if (studentClassFilter && mapClassLevel(student.class.toString()) !== studentClassFilter) return false;
          if (studentSectionFilter && student.section !== studentSectionFilter) return false;
          return true;
        });

        return (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Manage Students</h2>
              <button
                onClick={() => setIsStudentModalOpen(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                + Add Student
              </button>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-lg shadow mb-6">
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Class</label>
                  <select
                    value={studentClassFilter}
                    onChange={(e) => setStudentClassFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">All Classes</option>
                    {classes.map(cls => (
                      <option key={cls._id} value={cls.level}>Class {cls.level}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Section</label>
                  <select
                    value={studentSectionFilter}
                    onChange={(e) => setStudentSectionFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">All Sections</option>
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                    <option value="D">Section D</option>
                  </select>
                </div>
                <button
                  onClick={() => { setStudentClassFilter(''); setStudentSectionFilter(''); }}
                  className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredStudents.map((student) => (
                <div key={student._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition duration-200">
                  <div className="flex flex-col h-full">
                    <div className="flex-1">
                      {/* Profile Photo */}
                      <div className="h-32 bg-gradient-to-br from-green-100 to-green-200 rounded-lg flex items-center justify-center mb-4">
                        {student.profilePhoto ? (
                          <img
                            src={`http://localhost:5000/api/students/photo/${student.profilePhoto.filename}`}
                            alt={student.name}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <div className="text-4xl text-green-400">👨‍🎓</div>
                        )}
                      </div>

                      <h3 className="font-bold text-lg mb-2">{student.name}</h3>
                      <div className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mb-2 inline-block">
                        {student.studentId}
                      </div>
                      <p className="text-gray-600 text-sm mb-2">
                        Class {student.class} - Section {student.section} - Roll {student.rollNumber}
                      </p>

                      <div className="text-sm text-gray-600">
                        <p>📧 {student.email}</p>
                        <p>📞 {student.contactNumber}</p>
                        <p>🎂 {new Date(student.dateOfBirth).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                      <div className="text-xs text-gray-500">
                        Joined: {new Date(student.createdAt || Date.now()).toLocaleDateString()}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleViewItem(student, 'student')}
                          className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition duration-200"
                          title="View Student"
                        >
                          👁️ View
                        </button>
                        <button
                          onClick={() => {
                            setSelectedStudent(student);
                            setIsEditStudentModalOpen(true);
                          }}
                          className="px-2 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition duration-200"
                          title="Edit Student"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => {
                            const confirmDeactivate = window.confirm(
                              `Are you sure you want to ${student.isActive ? 'deactivate' : 'activate'} ${student.name}?`
                            );
                            if (confirmDeactivate) {
                              handleStudentStatusChange(student._id, !student.isActive);
                            }
                          }}
                          className={`px-2 py-1 text-white text-xs rounded transition duration-200 ${
                            student.isActive
                              ? 'bg-yellow-500 hover:bg-yellow-600'
                              : 'bg-green-500 hover:bg-green-600'
                          }`}
                          title={student.isActive ? 'Deactivate Student' : 'Activate Student'}
                        >
                          {student.isActive ? '🚫 Deactivate' : '✅ Activate'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {students.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <div className="text-5xl mb-4">👨‍🎓</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Students Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                  Add your first student to get started with student management.
                </p>
                <button
                  onClick={() => setIsStudentModalOpen(true)}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200"
                >
                  Add First Student
                </button>
              </div>
            )}
          </div>
        );
      }
      case 'subjects': {
        return (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Manage Subjects</h2>
              <div className="flex space-x-2">
                <button
                  onClick={() => setActiveSection('add-subject')}
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
                >
                  + Add Subject
                </button>
                <button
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
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {seedingSubjects ? '🌱 Seeding...' : '🌱 Seed Subjects'}
                </button>
                <button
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
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
                >
                  🧹 Clear Invalid
                </button>
                <button
                  onClick={handleClearDuplicates}
                  disabled={clearingDuplicates}
                  className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50"
                >
                  {clearingDuplicates ? '🧹 Clearing...' : '🧹 Clear Duplicates'}
                </button>
              </div>
            </div>

            {/* Enhanced Filters */}
            <div className="bg-white p-4 rounded-lg shadow mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Search Subjects</label>
                  <input
                    type="text"
                    value={subjectSearchTerm}
                    onChange={(e) => setSubjectSearchTerm(e.target.value)}
                    placeholder="Search by name..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Class</label>
                  <select
                    value={subjectClassFilter}
                    onChange={(e) => setSubjectClassFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Type</label>
                  <select
                    value={subjectTypeFilter}
                    onChange={(e) => setSubjectTypeFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">All Types</option>
                    <option value="main">Main Subject</option>
                    <option value="optional">Optional Subject</option>
                  </select>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={clearAllFilters}
                    className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            </div>

            {/* Bulk Actions */}
            {selectedSubjects.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-medium text-blue-800">
                      {selectedSubjects.length} subject{selectedSubjects.length !== 1 ? 's' : ''} selected
                    </span>
                    <button
                      onClick={handleSelectAllSubjects}
                      className="text-sm text-blue-600 hover:text-blue-800 underline"
                    >
                      {selectedSubjects.length === filteredSubjectsForManagement.length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleBulkEdit({ type: 'optional' })}
                      disabled={bulkOperationLoading}
                      className="px-3 py-1 bg-yellow-500 text-white text-sm rounded hover:bg-yellow-600 disabled:opacity-50"
                    >
                      Mark as Optional
                    </button>
                    <button
                      onClick={() => handleBulkEdit({ type: 'main' })}
                      disabled={bulkOperationLoading}
                      className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 disabled:opacity-50"
                    >
                      Mark as Main
                    </button>
                    <button
                      onClick={handleBulkDelete}
                      disabled={bulkOperationLoading}
                      className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 disabled:opacity-50"
                    >
                      {bulkOperationLoading ? 'Deleting...' : 'Delete Selected'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSubjectsForManagement.map((subject) => {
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
                  <div key={subject._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition duration-200">
                    <div className="flex flex-col h-full">
                      {/* Selection Checkbox */}
                      <div className="flex items-start mb-3">
                        <input
                          type="checkbox"
                          checked={selectedSubjects.includes(subject._id)}
                          onChange={() => handleSelectSubject(subject._id)}
                          className="mt-1 mr-3"
                        />
                        <div className="flex-1">
                          <h3 className="font-bold text-lg mb-2">{subject.name}</h3>
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              subject.type === 'main' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                            }`}>
                              {subject.type}
                            </span>
                            {subject.papers && (subject.applicableClassLevels.includes('Year 12') || subject.applicableClassLevels.includes('Year 13')) && (
                              <span className="px-2 py-1 rounded text-xs bg-purple-100 text-purple-800">
                                {subject.papers} Paper{subject.papers !== '1st' && subject.papers !== '2nd' ? 's' : ''}
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-gray-600 mb-3">
                            <p>📚 Classes: {subject.applicableClassLevels.join(', ')}</p>
                            {teacherAssignments.length > 0 && (
                              <div className="mt-2">
                                <p className="font-medium text-gray-700">👨‍🏫 Teachers:</p>
                                {teacherAssignments.slice(0, 2).map((assignment, idx) => (
                                  <p key={idx} className="text-xs text-gray-600">
                                    {assignment.class}: {assignment.teacher}
                                  </p>
                                ))}
                                {teacherAssignments.length > 2 && (
                                  <p className="text-xs text-gray-500">+{teacherAssignments.length - 2} more</p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-auto pt-3 border-t border-gray-100">
                        <div className="text-xs text-gray-500">
                          Created: {new Date(subject.createdAt || Date.now()).toLocaleDateString()}
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEditSubject(subject)}
                            className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition duration-200"
                            title="Edit Subject"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDeleteSubject(subject._id)}
                            className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 transition duration-200"
                            title="Delete Subject"
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {subjects.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <div className="text-5xl mb-4">📚</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Subjects Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                  Add subjects first, then assign them to students.
                </p>
                <div className="flex justify-center space-x-4">
                  <button
                    onClick={() => setActiveSection('add-subject')}
                    className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition duration-200"
                  >
                    Add First Subject
                  </button>
                  <button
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
                    className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200 disabled:opacity-50"
                  >
                    {seedingSubjects ? '🌱 Seeding...' : '🌱 Seed Default Subjects'}
                  </button>
                </div>
              </div>
            )}

            {filteredSubjectsForManagement.length === 0 && subjects.length > 0 && (
              <div className="text-center py-12 bg-gray-50 rounded-xl">
                <div className="text-4xl mb-4">🔍</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No subjects match your filters</h3>
                <p className="text-gray-500 text-sm mb-4">
                  Try adjusting your search criteria or clear all filters.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition duration-200"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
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
          <ClassSchedules
            routines={routines}
            setRoutines={setRoutines}
            classes={classes}
            subjects={subjects}
            teachers={teachers}
            onRoutineUpdated={handleRoutineUpdated}
          />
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
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Manage Hero Sliders</h2>
              <button
                onClick={() => setActiveSection('add-hero-slider')}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                + Add Hero Slider
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {heroSliders.map((slider) => (
                <div key={slider._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition duration-200">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-2">{slider.title}</h3>
                      <p className="text-gray-600 text-sm mb-2">{slider.text}</p>
                      <div className="text-sm text-gray-500">
                        <p>Order: {slider.order}</p>
                        <p>Status: {slider.active ? 'Active' : 'Inactive'}</p>
                        {slider.buttons && slider.buttons.length > 0 && (
                          <p>Buttons: {slider.buttons.length}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => {
                          setEditingHeroSlider(slider);
                          setActiveSection('edit-hero-slider');
                        }}
                        className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition duration-200"
                        title="Edit Slider"
                      >
                        ✏️ Edit
                      </button>
                      <button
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
                        className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 transition duration-200"
                        title="Delete Slider"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {heroSliders.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <div className="text-5xl mb-4">🎠</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Hero Sliders Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                  Create hero sliders to customize your homepage banner.
                </p>
                <button
                  onClick={() => setActiveSection('add-hero-slider')}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200"
                >
                  Add First Hero Slider
                </button>
              </div>
            )}
          </div>
        );
      case 'carousels':
        return (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Manage Carousels</h2>
              <button
                onClick={() => setActiveSection('add-carousel')}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                + Add Carousel
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {carousels.map((carousel) => (
                <div key={carousel._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition duration-200">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-2">{carousel.title}</h3>
                      <p className="text-gray-600 text-sm mb-2">{carousel.text}</p>
                      <div className="text-sm text-gray-500">
                        <p>Order: {carousel.order}</p>
                        <p>Status: {carousel.active ? 'Active' : 'Inactive'}</p>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => {
                          setEditingCarousel(carousel);
                          setActiveSection('edit-carousel');
                        }}
                        className="px-2 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition duration-200"
                        title="Edit Carousel"
                      >
                        ✏️ Edit
                      </button>
                      <button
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
                        className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 transition duration-200"
                        title="Delete Carousel"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {carousels.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <div className="text-5xl mb-4">🎡</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Carousels Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                  Create carousels to showcase events and activities.
                </p>
                <button
                  onClick={() => setActiveSection('add-carousel')}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200"
                >
                  Add First Carousel
                </button>
              </div>
            )}
          </div>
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
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Holiday Management</h2>
              <button
                onClick={() => {
                  setEditingHoliday(null);
                  setIsHolidayModalOpen(true);
                }}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
              >
                + Add Holiday
              </button>
            </div>

            {holidays.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {holidays.map(holiday => (
                  <div key={holiday._id} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-800 mb-2">{holiday.title}</h3>
                        <p className="text-gray-600 mb-2">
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
                          <p className="text-gray-500 text-sm mb-2">{holiday.description}</p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <span className={`inline-block px-2 py-1 text-xs rounded ${
                            holiday.type === 'government' ? 'bg-blue-100 text-blue-800' :
                            holiday.type === 'school' ? 'bg-green-100 text-green-800' :
                            holiday.type === 'religious' ? 'bg-purple-100 text-purple-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {holiday.type}
                          </span>
                          {holiday.isRecurring && (
                            <span className="inline-block px-2 py-1 text-xs rounded bg-orange-100 text-orange-800">
                              Recurring
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col space-y-2 ml-4">
                        <button
                          onClick={() => handleEditHoliday(holiday)}
                          className="text-blue-600 hover:text-blue-800 text-sm px-3 py-1 rounded hover:bg-blue-50 transition-colors"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDeleteHoliday(holiday._id)}
                          className="text-red-600 hover:text-red-800 text-sm px-3 py-1 rounded hover:bg-red-50 transition-colors"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <div className="text-5xl mb-4">🎉</div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Holidays Yet</h3>
                <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
                  Add holidays to mark special days on the school calendar.
                </p>
                <button
                  onClick={() => {
                    setEditingHoliday(null);
                    setIsHolidayModalOpen(true);
                  }}
                  className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition duration-200"
                >
                  Add First Holiday
                </button>
              </div>
            )}
          </div>
        );
      case 'events':
        return <EventManagement />;
      case 'support':
        return <SupportSystem />;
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
            <div className="w-20 h-20 rounded-full bg-red-500 flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-white">👑</span>
            </div>
            <h3 className="font-bold text-lg">{user.name}</h3>
            <p className="text-gray-600">Administrator</p>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-4">
          <nav className="space-y-2">
            <button
              onClick={() => setActiveSection('dashboard')}
              className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                activeSection === 'dashboard' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
              }`}
            >
              📊 Dashboard
            </button>

            {/* Academic Management Section */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <button
                onClick={() => setAcademicManagementExpanded(!academicManagementExpanded)}
                className="menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center justify-between"
              >
                <span>🎓 Academic Management</span>
                <span className={`transform transition-transform ${academicManagementExpanded ? 'rotate-90' : ''}`}>▶</span>
              </button>

              {academicManagementExpanded && (
                <div className="ml-4 mt-2 space-y-1">
                  <button
                    onClick={() => setActiveSection('subjects')}
                    className={`menu-item w-full text-left px-4 py-2 rounded-lg transition-all duration-300 transform hover:scale-105 text-sm ${
                      activeSection === 'subjects' || activeSection === 'add-subject' || activeSection === 'edit-subject' ? 'bg-blue-100 text-blue-800' : 'hover:bg-gray-100'
                    }`}
                  >
                    📚 Subjects
                  </button>
                  <button
                    onClick={() => setActiveSection('appoint-teachers')}
                    className={`menu-item w-full text-left px-4 py-2 rounded-lg transition-all duration-300 transform hover:scale-105 text-sm ${
                      activeSection === 'appoint-teachers' ? 'bg-blue-100 text-blue-800' : 'hover:bg-gray-100'
                    }`}
                  >
                    👨‍🏫 Teacher Appointments
                  </button>
                  <button
                    onClick={() => setActiveSection('routines')}
                    className={`menu-item w-full text-left px-4 py-2 rounded-lg transition-all duration-300 transform hover:scale-105 text-sm ${
                      activeSection === 'routines' || activeSection === 'add-routine' ? 'bg-blue-100 text-blue-800' : 'hover:bg-gray-100'
                    }`}
                  >
                    📅 Class Schedules
                  </button>
                  <button
                    onClick={() => setActiveSection('exam-schedules')}
                    className={`menu-item w-full text-left px-4 py-2 rounded-lg transition-all duration-300 transform hover:scale-105 text-sm ${
                      activeSection === 'exam-schedules' ? 'bg-blue-100 text-blue-800' : 'hover:bg-gray-100'
                    }`}
                  >
                    📝 Exam Schedules
                  </button>
                </div>
              )}
            </div>

            {/* Fee Collection Section */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <button
                onClick={() => setActiveSection('fees')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'fees' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'
                }`}
              >
                💰 Fee Collection
              </button>
            </div>

            {/* User Management Section */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 mb-2">User Management</div>
              <button
                onClick={() => setActiveSection('teachers')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'teachers' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                👨‍🏫 Teachers
              </button>
              <button
                onClick={() => setActiveSection('students')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'students' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                👨‍🎓 Students
              </button>
              <button
                onClick={() => setActiveSection('parents')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'parents' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                👨‍👩‍👧‍👦 Parents
              </button>
            </div>

            {/* Analytics and Reports Section */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 mb-2">Analytics & Reports</div>
              <button
                onClick={() => setActiveSection('analytics')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'analytics' ? 'bg-purple-100 text-purple-700' : 'hover:bg-gray-100'
                }`}
              >
                📊 Analytics Dashboard
              </button>
            </div>

            {/* System Settings Section */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 mb-2">System Settings</div>
              <button
                onClick={() => setActiveSection('settings')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'settings' ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-gray-100'
                }`}
              >
                ⚙️ Settings & Configuration
              </button>
            </div>

            {/* Content Management Section */}
            <div className="border-t border-gray-200 pt-4 mt-4">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 mb-2">Content Management</div>
              <button
                onClick={() => setActiveSection('notices')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'notices' || activeSection === 'add-notice' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                📢 Notices
              </button>
              <button
                onClick={() => setActiveSection('news')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'news' || activeSection === 'add-news' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                📰 News
              </button>
              <button
                onClick={() => setActiveSection('hero-sliders')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'hero-sliders' || activeSection === 'add-hero-slider' || activeSection === 'edit-hero-slider' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                🎠 Hero Sliders
              </button>
              <button
                onClick={() => setActiveSection('carousels')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'carousels' || activeSection === 'add-carousel' || activeSection === 'edit-carousel' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                🎡 Carousels
              </button>
              <button
                onClick={() => setActiveSection('holidays')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'holidays' || activeSection === 'add-holiday' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                🎉 Holidays
              </button>
              <button
                onClick={() => setActiveSection('events')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'events' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                📅 Events
              </button>
              <button
                onClick={() => setActiveSection('support')}
                className={`menu-item w-full text-left px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
                  activeSection === 'support' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100'
                }`}
              >
                🆘 Support & Helpdesk
              </button>
            </div>

            <button
              onClick={handleLogout}
              className="menu-item w-full text-left px-4 py-3 bg-gray-100 text-red-700 hover:bg-red-100 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg"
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
          <img src={schoolLogo} alt="School Logo" className="h-10" />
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