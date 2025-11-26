import { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import schoolLogo from '../assets/school-logo.png';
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

const TransportPortal = () => {
  const { user, logout, authChecked } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('dashboard');
  const [transports, setTransports] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [transportAdmins, setTransportAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [isTransportModalOpen, setIsTransportModalOpen] = useState(false);
  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isEditTransportModalOpen, setIsEditTransportModalOpen] = useState(false);
  const [isEditDriverModalOpen, setIsEditDriverModalOpen] = useState(false);
  const [isEditAssignmentModalOpen, setIsEditAssignmentModalOpen] = useState(false);
  const [isDeleteTransportModalOpen, setIsDeleteTransportModalOpen] = useState(false);
  const [isDeleteDriverModalOpen, setIsDeleteDriverModalOpen] = useState(false);
  const [isDeleteAssignmentModalOpen, setIsDeleteAssignmentModalOpen] = useState(false);
  const [isDeleteAdminModalOpen, setIsDeleteAdminModalOpen] = useState(false);
  const [selectedTransport, setSelectedTransport] = useState(null);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedAdmin, setSelectedAdmin] = useState(null);

  // Form states
  const [transportForm, setTransportForm] = useState({
    type: '',
    registrationNumber: '',
    model: '',
    capacity: 1,
    color: '',
    status: 'active',
    description: ''
  });

  const [editTransportForm, setEditTransportForm] = useState({
    type: '',
    registrationNumber: '',
    model: '',
    capacity: 1,
    color: '',
    status: 'active',
    description: ''
  });

  const [driverForm, setDriverForm] = useState({
    name: '',
    licenseNumber: '',
    licenseExpiry: '',
    phone: '',
    address: '',
    experience: 0,
    status: 'active'
  });

  const [editDriverForm, setEditDriverForm] = useState({
    name: '',
    licenseNumber: '',
    licenseExpiry: '',
    phone: '',
    address: '',
    experience: 0,
    status: 'active'
  });

  const [assignmentForm, setAssignmentForm] = useState({
    transport: '',
    driver: '',
    startDate: '',
    endDate: '',
    startTime: '',
    endTime: '',
    routes: [],
    purpose: 'other',
    status: 'scheduled',
    notes: ''
  });

  const [editAssignmentForm, setEditAssignmentForm] = useState({
    transport: '',
    driver: '',
    startDate: '',
    endDate: '',
    startTime: '',
    endTime: '',
    routes: [],
    purpose: 'other',
    status: 'scheduled',
    notes: ''
  });

  // Predefined routes
  const predefinedRoutes = [
    'School to Airport',
    'Airport to School',
    'School to Hospital',
    'Hospital to School',
    'School to Mall',
    'Mall to School',
    'School to Stadium',
    'Stadium to School',
    'School to Park',
    'Park to School',
    'School to Library',
    'Library to School'
  ];

  const [adminForm, setAdminForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: ''
  });

  // Statistics states
  const [statistics, setStatistics] = useState({
    monthlyAssignments: [],
    weeklyActivity: [],
    transportUtilization: [],
    driverPerformance: [],
    assignmentStats: {
      total: 0,
      thisWeek: 0,
      thisMonth: 0
    }
  });

  // Filter states
  const [transportSearchTerm, setTransportSearchTerm] = useState('');
  const [transportTypeFilter, setTransportTypeFilter] = useState('');
  const [transportStatusFilter, setTransportStatusFilter] = useState('');

  const [driverSearchTerm, setDriverSearchTerm] = useState('');
  const [driverStatusFilter, setDriverStatusFilter] = useState('');

  const [assignmentSearchTerm, setAssignmentSearchTerm] = useState('');
  const [assignmentStatusFilter, setAssignmentStatusFilter] = useState('');
  const [assignmentDateFilter, setAssignmentDateFilter] = useState('');
  const [assignmentPurposeFilter, setAssignmentPurposeFilter] = useState('');

  // Calendar state
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const handleLogout = () => {
    logout();
    navigate('/transport-login', { replace: true });
  };

  useEffect(() => {
    console.log('TransportPortal - Current user:', user);
    console.log('TransportPortal - User role:', user?.role);

    if (!authChecked) {
      return;
    }

    const fetchData = async () => {
      const token = localStorage.getItem('token');

      if (!user || !token) {
        setError('Please log in to access transport portal');
        setLoading(false);
        return;
      }

      try {
        const [transportsRes, driversRes, assignmentsRes, adminsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/transports', {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('http://localhost:5000/api/transports/drivers', {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('http://localhost:5000/api/transports/assignments', {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('http://localhost:5000/api/transports/admins', {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        setTransports(transportsRes.data);
        setDrivers(driversRes.data);
        setAssignments(assignmentsRes.data);
        setTransportAdmins(adminsRes.data);

        // Fetch statistics after main data is loaded
        await fetchStatistics();
      } catch (err) {
        console.error('TransportPortal fetch error:', err);
        if (err.response?.status === 401) {
          setError('Session expired. Please log in again.');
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
  }, [user, logout, authChecked, navigate]);

  // GSAP animations
  useEffect(() => {
    if (user && !loading && !error) {
      gsap.fromTo('.transport-card',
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

      gsap.fromTo('.transport-menu-item',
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
    }
  }, [user, loading, error]);

  const fetchStatistics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/analytics/transport-stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStatistics(response.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
      // Set default statistics if API fails
      setStatistics({
        monthlyAssignments: [
          { month: 'Jan', count: 25 },
          { month: 'Feb', count: 32 },
          { month: 'Mar', count: 28 },
          { month: 'Apr', count: 41 },
          { month: 'May', count: 39 },
          { month: 'Jun', count: 45 }
        ],
        weeklyActivity: [
          { day: 'Mon', assignments: 8, completed: 6 },
          { day: 'Tue', assignments: 12, completed: 10 },
          { day: 'Wed', assignments: 6, completed: 5 },
          { day: 'Thu', assignments: 14, completed: 12 },
          { day: 'Fri', assignments: 16, completed: 14 },
          { day: 'Sat', assignments: 3, completed: 2 },
          { day: 'Sun', assignments: 1, completed: 1 }
        ],
        transportUtilization: [
          { type: 'Bus', utilization: 85 },
          { type: 'Van', utilization: 72 },
          { type: 'Car', utilization: 68 }
        ],
        driverPerformance: drivers.slice(0, 5).map(driver => ({
          name: driver.name,
          assignments: Math.floor(Math.random() * 20) + 1,
          rating: Math.floor(Math.random() * 2) + 4
        })),
        assignmentStats: {
          total: assignments.length,
          thisWeek: Math.floor(Math.random() * 10),
          thisMonth: Math.floor(Math.random() * 30)
        }
      });
    }
  };

  const handleAddTransport = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/transports', transportForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh transports
      const response = await axios.get('http://localhost:5000/api/transports', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTransports(response.data);

      setIsTransportModalOpen(false);
      setTransportForm({
        type: '',
        registrationNumber: '',
        model: '',
        capacity: 1,
        color: '',
        status: 'active',
        description: ''
      });
    } catch (error) {
      console.error('Error adding transport:', error);
      alert('Failed to add transport: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleEditTransport = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/transports/${selectedTransport._id}`, editTransportForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh transports
      const response = await axios.get('http://localhost:5000/api/transports', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTransports(response.data);

      setIsEditTransportModalOpen(false);
      setSelectedTransport(null);
      setEditTransportForm({
        type: '',
        registrationNumber: '',
        model: '',
        capacity: 1,
        color: '',
        status: 'active',
        description: ''
      });
    } catch (error) {
      console.error('Error editing transport:', error);
      alert('Failed to edit transport: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteTransport = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/transports/${selectedTransport._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh transports
      const response = await axios.get('http://localhost:5000/api/transports', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTransports(response.data);

      setIsDeleteTransportModalOpen(false);
      setSelectedTransport(null);
    } catch (error) {
      console.error('Error deleting transport:', error);
      alert('Failed to delete transport: ' + (error.response?.data?.error || error.message));
    }
  };

  const openEditTransportModal = (transport) => {
    setSelectedTransport(transport);
    setEditTransportForm({
      type: transport.type,
      registrationNumber: transport.registrationNumber,
      model: transport.model,
      capacity: transport.capacity,
      color: transport.color || '',
      status: transport.status,
      description: transport.description || ''
    });
    setIsEditTransportModalOpen(true);
  };

  const openDeleteTransportModal = (transport) => {
    setSelectedTransport(transport);
    setIsDeleteTransportModalOpen(true);
  };


  const handleAddDriver = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/transports/drivers', driverForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh drivers
      const response = await axios.get('http://localhost:5000/api/transports/drivers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDrivers(response.data);

      setIsDriverModalOpen(false);
      setDriverForm({
        name: '',
        licenseNumber: '',
        licenseExpiry: '',
        phone: '',
        address: '',
        experience: 0,
        status: 'active'
      });
    } catch (error) {
      console.error('Error adding driver:', error);
      alert('Failed to add driver: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleEditDriver = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/transports/drivers/${selectedDriver._id}`, editDriverForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh drivers
      const response = await axios.get('http://localhost:5000/api/transports/drivers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDrivers(response.data);

      setIsEditDriverModalOpen(false);
      setSelectedDriver(null);
      setEditDriverForm({
        name: '',
        licenseNumber: '',
        licenseExpiry: '',
        phone: '',
        address: '',
        experience: 0,
        status: 'active'
      });
    } catch (error) {
      console.error('Error editing driver:', error);
      alert('Failed to edit driver: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteDriver = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/transports/drivers/${selectedDriver._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh drivers
      const response = await axios.get('http://localhost:5000/api/transports/drivers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDrivers(response.data);

      setIsDeleteDriverModalOpen(false);
      setSelectedDriver(null);
    } catch (error) {
      console.error('Error deleting driver:', error);
      alert('Failed to delete driver: ' + (error.response?.data?.error || error.message));
    }
  };

  const openEditDriverModal = (driver) => {
    setSelectedDriver(driver);
    setEditDriverForm({
      name: driver.name,
      licenseNumber: driver.licenseNumber,
      licenseExpiry: driver.licenseExpiry ? driver.licenseExpiry.split('T')[0] : '',
      phone: driver.phone,
      address: driver.address || '',
      experience: driver.experience || 0,
      status: driver.status
    });
    setIsEditDriverModalOpen(true);
  };

  const openDeleteDriverModal = (driver) => {
    setSelectedDriver(driver);
    setIsDeleteDriverModalOpen(true);
  };

  const checkAssignmentConflict = (assignmentData, excludeId = null) => {
    const newStartDate = new Date(assignmentData.startDate);
    const newEndDate = new Date(assignmentData.endDate);
    const newStartTime = assignmentData.startTime;
    const newEndTime = assignmentData.endTime;

    return assignments.some(assignment => {
      if (excludeId && assignment._id === excludeId) return false;

      const existingStartDate = new Date(assignment.startDate || assignment.date);
      const existingEndDate = new Date(assignment.endDate || assignment.date);
      const existingStartTime = assignment.startTime;
      const existingEndTime = assignment.endTime;

      // Check if transport conflicts
      const transportConflict = assignmentData.transport === assignment.transport?._id;

      // Check if driver conflicts
      const driverConflict = assignmentData.driver === assignment.driver?._id;

      // Only check for conflicts if transport or driver conflicts
      if (!transportConflict && !driverConflict) return false;

      // Check if date ranges overlap
      const dateOverlap = newStartDate <= existingEndDate && newEndDate >= existingStartDate;

      // If dates overlap, check time overlap
      if (dateOverlap) {
        const timeOverlap = newStartTime < existingEndTime && newEndTime > existingStartTime;
        return timeOverlap;
      }

      return false;
    });
  };

  const handleAddAssignment = async (e) => {
    e.preventDefault();

    // Validate that at least one route is selected
    if (!assignmentForm.routes || assignmentForm.routes.length === 0) {
      alert('Please select at least one route for the assignment.');
      return;
    }

    // Check for conflicts
    if (checkAssignmentConflict(assignmentForm)) {
      alert('Conflict detected! The selected transport or driver is already assigned during this time period.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/transports/assignments', assignmentForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh assignments
      const response = await axios.get('http://localhost:5000/api/transports/assignments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAssignments(response.data);

      setIsAssignmentModalOpen(false);
      setAssignmentForm({
        transport: '',
        driver: '',
        startDate: '',
        endDate: '',
        startTime: '',
        endTime: '',
        routes: [],
        purpose: 'other',
        status: 'scheduled',
        notes: ''
      });
    } catch (error) {
      console.error('Error adding assignment:', error);
      alert('Failed to add assignment: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleEditAssignment = async (e) => {
    e.preventDefault();

    // Check for conflicts (excluding current assignment)
    if (checkAssignmentConflict(editAssignmentForm, selectedAssignment._id)) {
      alert('Conflict detected! The selected transport or driver is already assigned during this time period.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/transports/assignments/${selectedAssignment._id}`, editAssignmentForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh assignments
      const response = await axios.get('http://localhost:5000/api/transports/assignments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAssignments(response.data);

      setIsEditAssignmentModalOpen(false);
      setSelectedAssignment(null);
      setEditAssignmentForm({
        transport: '',
        driver: '',
        startDate: '',
        endDate: '',
        startTime: '',
        endTime: '',
        routes: [],
        purpose: 'other',
        status: 'scheduled',
        notes: ''
      });
    } catch (error) {
      console.error('Error editing assignment:', error);
      alert('Failed to edit assignment: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteAssignment = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/transports/assignments/${selectedAssignment._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh assignments
      const response = await axios.get('http://localhost:5000/api/transports/assignments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAssignments(response.data);

      setIsDeleteAssignmentModalOpen(false);
      setSelectedAssignment(null);
    } catch (error) {
      console.error('Error deleting assignment:', error);
      alert('Failed to delete assignment: ' + (error.response?.data?.error || error.message));
    }
  };

  const openEditAssignmentModal = (assignment) => {
    setSelectedAssignment(assignment);
    setEditAssignmentForm({
      transport: assignment.transport?._id || '',
      driver: assignment.driver?._id || '',
      startDate: assignment.startDate ? assignment.startDate.split('T')[0] : (assignment.date ? assignment.date.split('T')[0] : ''),
      endDate: assignment.endDate ? assignment.endDate.split('T')[0] : (assignment.date ? assignment.date.split('T')[0] : ''),
      startTime: assignment.startTime || '',
      endTime: assignment.endTime || '',
      routes: assignment.routes || [assignment.route].filter(Boolean),
      purpose: assignment.purpose || 'other',
      status: assignment.status || 'scheduled',
      notes: assignment.notes || ''
    });
    setIsEditAssignmentModalOpen(true);
  };

  const openDeleteAssignmentModal = (assignment) => {
    setSelectedAssignment(assignment);
    setIsDeleteAssignmentModalOpen(true);
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/transports/admins', adminForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh admins
      const response = await axios.get('http://localhost:5000/api/transports/admins', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTransportAdmins(response.data);

      setIsAdminModalOpen(false);
      setAdminForm({
        name: '',
        email: '',
        password: '',
        phone: '',
        address: ''
      });
    } catch (error) {
      console.error('Error adding admin:', error);
      alert('Failed to add admin: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteAdmin = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/transports/admins/${selectedAdmin._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh admins
      const response = await axios.get('http://localhost:5000/api/transports/admins', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTransportAdmins(response.data);

      setIsDeleteAdminModalOpen(false);
      setSelectedAdmin(null);
    } catch (error) {
      console.error('Error deleting admin:', error);
      alert('Failed to delete admin: ' + (error.response?.data?.error || error.message));
    }
  };

  const openDeleteAdminModal = (admin) => {
    setSelectedAdmin(admin);
    setIsDeleteAdminModalOpen(true);
  };

  // Calendar functions
  const navigateMonth = (direction) => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      newMonth.setMonth(newMonth.getMonth() + direction);
      return newMonth;
    });
  };

  const selectDate = (date) => {
    setSelectedDate(date);
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const getSelectedDateAssignments = () => {
    return assignments.filter(assignment => {
      const assignmentStartDate = new Date(assignment.startDate || assignment.date);
      const assignmentEndDate = new Date(assignment.endDate || assignment.date);
      const selected = new Date(selectedDate);

      // Check if selected date falls within the assignment date range
      return selected >= assignmentStartDate && selected <= assignmentEndDate;
    });
  };


  // Chart data preparation
  const monthlyAssignmentsData = {
    labels: statistics.monthlyAssignments.map(item => item.month),
    datasets: [{
      label: 'Monthly Assignments',
      data: statistics.monthlyAssignments.map(item => item.count),
      backgroundColor: 'rgba(59, 130, 246, 0.6)',
      borderColor: 'rgba(59, 130, 246, 1)',
      borderWidth: 2,
      borderRadius: 8,
      borderSkipped: false,
    }]
  };

  const weeklyActivityData = {
    labels: statistics.weeklyActivity.map(item => item.day),
    datasets: [
      {
        label: 'Assignments',
        data: statistics.weeklyActivity.map(item => item.assignments),
        backgroundColor: 'rgba(34, 197, 94, 0.6)',
        borderColor: 'rgba(34, 197, 94, 1)',
        borderWidth: 2,
        borderRadius: 4,
      },
      {
        label: 'Completed',
        data: statistics.weeklyActivity.map(item => item.completed),
        backgroundColor: 'rgba(239, 68, 68, 0.6)',
        borderColor: 'rgba(239, 68, 68, 1)',
        borderWidth: 2,
        borderRadius: 4,
      }
    ]
  };

  const transportUtilizationData = {
    labels: statistics.transportUtilization.map(item => item.type),
    datasets: [{
      data: statistics.transportUtilization.map(item => item.utilization),
      backgroundColor: [
        'rgba(59, 130, 246, 0.8)',
        'rgba(34, 197, 94, 0.8)',
        'rgba(239, 68, 68, 0.8)',
        'rgba(251, 191, 36, 0.8)',
        'rgba(147, 51, 234, 0.8)',
      ],
      borderWidth: 2,
      borderColor: '#ffffff',
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12,
            weight: '500'
          }
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
        ticks: {
          font: {
            size: 12
          }
        }
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          font: {
            size: 12
          }
        }
      }
    },
    elements: {
      bar: {
        borderRadius: 4,
      }
    }
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12,
            weight: '500'
          }
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderWidth: 1,
        cornerRadius: 8,
      }
    }
  };

  // Filtered data
  const filteredTransports = transports.filter(transport => {
    // Search filter
    if (transportSearchTerm) {
      const searchLower = transportSearchTerm.toLowerCase();
      const matchesType = transport.type?.toLowerCase().includes(searchLower);
      const matchesModel = transport.model?.toLowerCase().includes(searchLower);
      const matchesReg = transport.registrationNumber?.toLowerCase().includes(searchLower);
      if (!matchesType && !matchesModel && !matchesReg) {
        return false;
      }
    }
    // Type filter
    if (transportTypeFilter && transport.type !== transportTypeFilter) return false;
    // Status filter
    if (transportStatusFilter && transport.status !== transportStatusFilter) return false;
    return true;
  });

  const filteredDrivers = drivers.filter(driver => {
    // Search filter
    if (driverSearchTerm) {
      const searchLower = driverSearchTerm.toLowerCase();
      const matchesName = driver.name?.toLowerCase().includes(searchLower);
      const matchesCode = driver.driverCode?.toLowerCase().includes(searchLower);
      const matchesLicense = driver.licenseNumber?.toLowerCase().includes(searchLower);
      if (!matchesName && !matchesCode && !matchesLicense) {
        return false;
      }
    }
    // Status filter
    if (driverStatusFilter && driver.status !== driverStatusFilter) return false;
    return true;
  });

  const filteredAssignments = assignments.filter(assignment => {
    // Search filter
    if (assignmentSearchTerm) {
      const searchLower = assignmentSearchTerm.toLowerCase();
      const matchesRoute = assignment.route?.toLowerCase().includes(searchLower);
      const matchesTransport = assignment.transport?.registrationNumber?.toLowerCase().includes(searchLower);
      const matchesDriver = assignment.driver?.name?.toLowerCase().includes(searchLower);
      if (!matchesRoute && !matchesTransport && !matchesDriver) {
        return false;
      }
    }
    // Status filter
    if (assignmentStatusFilter && assignment.status !== assignmentStatusFilter) return false;
    // Date filter
    if (assignmentDateFilter) {
      const filterDate = new Date(assignmentDateFilter);
      const assignmentStartDate = new Date(assignment.startDate || assignment.date);
      const assignmentEndDate = new Date(assignment.endDate || assignment.date);
      if (filterDate < assignmentStartDate || filterDate > assignmentEndDate) return false;
    }
    // Purpose filter
    if (assignmentPurposeFilter && assignment.purpose !== assignmentPurposeFilter) return false;
    return true;
  });

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div className="space-y-8">
            {/* Welcome Section */}
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">🚐</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">Hello, {user.name}!</h2>
                    <p className="text-blue-100 text-lg">Welcome to your transport dashboard</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "Safe journeys begin with proper planning."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">⚡</span>
                </div>
                <h2 className="text-xl font-bold text-gray-800">Quick Actions</h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <button
                  onClick={() => setIsTransportModalOpen(true)}
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white p-4 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                >
                  <div className="text-center">
                    <span className="text-2xl block mb-2">🚐</span>
                    <span className="text-sm font-medium">Add Transport</span>
                  </div>
                </button>
                <button
                  onClick={() => setIsDriverModalOpen(true)}
                  className="bg-gradient-to-r from-green-500 to-emerald-500 text-white p-4 rounded-2xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                >
                  <div className="text-center">
                    <span className="text-2xl block mb-2">👨‍🚗</span>
                    <span className="text-sm font-medium">Add Driver</span>
                  </div>
                </button>
                <button
                  onClick={() => setIsAssignmentModalOpen(true)}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white p-4 rounded-2xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                >
                  <div className="text-center">
                    <span className="text-2xl block mb-2">📅</span>
                    <span className="text-sm font-medium">New Assignment</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveSection('transports')}
                  className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-4 rounded-2xl hover:from-orange-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                >
                  <div className="text-center">
                    <span className="text-2xl block mb-2">🔍</span>
                    <span className="text-sm font-medium">Manage Fleet</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Transport Health Indicators */}
            <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">🏥</span>
                </div>
                <h2 className="text-xl font-bold text-gray-800">Fleet Health</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-green-700 font-medium text-sm">Active Vehicles</span>
                    <span className="text-green-600 text-lg">✅</span>
                  </div>
                  <p className="text-green-800 text-sm">Well-maintained fleet</p>
                  <div className="w-full bg-green-200 rounded-full h-2 mt-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{width: '85%'}}></div>
                  </div>
                </div>
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-blue-700 font-medium text-sm">Driver Availability</span>
                    <span className="text-blue-600 text-lg">👨‍🚗</span>
                  </div>
                  <p className="text-blue-800 text-sm">Drivers on duty</p>
                  <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{width: '72%'}}></div>
                  </div>
                </div>
                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-4 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-yellow-700 font-medium text-sm">Assignment Rate</span>
                    <span className="text-yellow-600 text-lg">📈</span>
                  </div>
                  <p className="text-yellow-800 text-sm">Monitor utilization</p>
                  <div className="w-full bg-yellow-200 rounded-full h-2 mt-2">
                    <div className="bg-yellow-500 h-2 rounded-full" style={{width: '68%'}}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Upcoming Assignments */}
            <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📅</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Upcoming Assignments</h2>
                  <p className="text-gray-600 text-sm">Scheduled transport activities</p>
                </div>
              </div>
              <div className="space-y-3">
                {assignments
                   .filter(a => a.status === 'scheduled' && new Date(a.startDate || a.date) >= new Date())
                   .slice(0, 5)
                  .map(assignment => (
                    <div key={assignment._id} className="bg-gradient-to-r from-red-50 to-pink-50 p-4 rounded-2xl border border-red-100">
                      <div className="flex justify-between items-center">
                        <div className="flex-1">
                          <h4 className="font-bold text-gray-800 text-sm">{assignment.route}</h4>
                          <p className="text-gray-600 text-xs">{assignment.transport?.registrationNumber} • {new Date(assignment.date).toLocaleDateString()}</p>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800`}>
                          Scheduled
                        </div>
                      </div>
                    </div>
                  ))}
                {assignments.filter(a => a.status === 'scheduled' && new Date(a.date) >= new Date()).length === 0 && (
                  <div className="text-center py-8">
                    <span className="text-4xl">✅</span>
                    <p className="text-gray-600 mt-2">No upcoming assignments</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🚐</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Transports</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">{transports.length}</p>
                  </div>
                </div>
              </div>

              <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">👨‍🚗</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Active Drivers</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {drivers.filter(d => d.status === 'active').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📋</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Active Assignments</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">
                      {assignments.filter(a => a.status === 'in_progress').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">⏰</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Completed Today</h3>
                    <p className="text-3xl font-bold text-orange-500 mt-1">
                      {assignments.filter(a => a.status === 'completed' && new Date(a.startDate || a.date) <= new Date() && new Date(a.endDate || a.date) >= new Date()).length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Transport Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Monthly Assignments Chart */}
              <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📊</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Monthly Assignments</h2>
                    <p className="text-gray-600 text-sm">Assignment trends over the last 6 months</p>
                  </div>
                </div>
                <div className="h-64">
                  <Bar data={monthlyAssignmentsData} options={chartOptions} />
                </div>
              </div>

              {/* Weekly Activity Chart */}
              <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📈</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Weekly Activity</h2>
                    <p className="text-gray-600 text-sm">Assignments vs Completions this week</p>
                  </div>
                </div>
                <div className="h-64">
                  <Bar data={weeklyActivityData} options={chartOptions} />
                </div>
              </div>

              {/* Transport Utilization */}
              <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">🥧</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Transport Utilization</h2>
                    <p className="text-gray-600 text-sm">Usage by transport type</p>
                  </div>
                </div>
                <div className="h-64 flex items-center justify-center">
                  <div className="w-64 h-64">
                    <Pie data={transportUtilizationData} options={pieOptions} />
                  </div>
                </div>
              </div>

              {/* Assignment Statistics */}
              <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">⏰</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Assignment Statistics</h2>
                    <p className="text-gray-600 text-sm">Assignment tracking</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="bg-gradient-to-r from-red-50 to-pink-50 p-4 rounded-2xl">
                    <div className="flex justify-between items-center">
                      <span className="text-red-700 font-medium">Total Assignments</span>
                      <span className="text-2xl font-bold text-red-600">{statistics.assignmentStats.total}</span>
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-orange-50 to-yellow-50 p-4 rounded-2xl">
                    <div className="flex justify-between items-center">
                      <span className="text-orange-700 font-medium">This Week</span>
                      <span className="text-2xl font-bold text-orange-600">{statistics.assignmentStats.thisWeek}</span>
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-yellow-50 to-red-50 p-4 rounded-2xl">
                    <div className="flex justify-between items-center">
                      <span className="text-yellow-700 font-medium">This Month</span>
                      <span className="text-2xl font-bold text-yellow-600">{statistics.assignmentStats.thisMonth}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Top Drivers */}
            <div className="transport-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">⭐</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Top Drivers</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {statistics.driverPerformance.map((driver, index) => (
                  <div key={index} className="bg-gradient-to-r from-indigo-50 to-purple-50 p-4 rounded-2xl border border-indigo-100">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-sm font-bold">{index + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-gray-800 text-sm truncate">{driver.name}</h4>
                        <div className="flex items-center space-x-2 mt-2">
                          <span className="text-indigo-600 text-xs">🚐</span>
                          <span className="text-indigo-700 font-medium text-sm">{driver.assignments} assignments</span>
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="text-purple-600 text-xs">⭐</span>
                          <span className="text-purple-700 font-medium text-sm">{driver.rating}/5 rating</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Assignments */}
            <div className="transport-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">🔔</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Recent Assignments</h2>
              </div>
              <div className="space-y-4">
                {assignments.slice(0, 5).map((assignment, index) => (
                  <div key={assignment._id} className="bg-gradient-to-r from-white to-gray-50/50 p-6 rounded-2xl border border-gray-100/50 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1" style={{ animationDelay: `${index * 100}ms` }}>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-lg ${
                            assignment.status === 'completed' ? 'bg-gradient-to-br from-green-500 to-emerald-500' :
                            assignment.status === 'in_progress' ? 'bg-gradient-to-br from-blue-500 to-indigo-500' :
                            'bg-gradient-to-br from-yellow-500 to-orange-500'
                          }`}>
                            <span className="text-white text-lg">
                              {assignment.status === 'completed' ? '✅' : assignment.status === 'in_progress' ? '🚐' : '⏰'}
                            </span>
                          </div>
                          <h4 className="font-bold text-gray-800 text-lg">{assignment.routes?.length > 0 ? assignment.routes.join(', ') : assignment.route}</h4>
                        </div>
                        <p className="text-gray-600 text-sm leading-relaxed mb-4">
                          {assignment.transport?.registrationNumber} • Driver: {assignment.driver?.name}
                        </p>
                        <div className="flex gap-2">
                          <span className={`inline-flex items-center px-3 py-1 text-xs rounded-full font-semibold ${
                            assignment.status === 'completed' ? 'bg-green-100 text-green-800' :
                            assignment.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                            assignment.status === 'scheduled' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {assignment.status === 'completed' ? '✅ Completed' :
                             assignment.status === 'in_progress' ? '🚐 In Progress' :
                             assignment.status === 'scheduled' ? '⏰ Scheduled' : '❌ Cancelled'}
                          </span>
                          <span className="inline-flex items-center px-3 py-1 text-xs rounded-full bg-gray-100 text-gray-800 font-semibold">
                            📅 {new Date(assignment.startDate || assignment.date).toLocaleDateString()} - {new Date(assignment.endDate || assignment.date).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="text-right ml-4">
                        <span className="text-xs text-gray-500 font-medium">
                          {new Date(assignment.createdAt).toLocaleDateString('en-US', {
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
      case 'calendar':
        return (
          <div className="space-y-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                      <span className="text-3xl">📆</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">Transport Calendar</h2>
                      <p className="text-cyan-100 text-lg">Schedule and manage transport assignments</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-2">
                      <span className="text-white font-medium">
                        {assignments.filter(a => new Date(a.date) >= new Date()).length} Upcoming
                      </span>
                    </div>
                    <button
                      onClick={() => setIsAssignmentModalOpen(true)}
                      className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                      <span className="flex items-center space-x-2">
                        <span>📅</span>
                        <span className="font-medium">New Assignment</span>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Calendar View */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Calendar Grid */}
              <div className="lg:col-span-2 transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                {/* Calendar Header */}
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-800">
                    {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </h3>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => navigateMonth(-1)}
                      className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center transition-all duration-200"
                    >
                      ‹
                    </button>
                    <button
                      onClick={() => navigateMonth(1)}
                      className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center transition-all duration-200"
                    >
                      ›
                    </button>
                  </div>
                </div>

                {/* Day Headers */}
                <div className="grid grid-cols-7 gap-2 mb-4">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="text-center font-semibold text-gray-600 py-2 text-sm">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="grid grid-cols-7 gap-2">
                  {getDaysInMonth(currentMonth).map((date, i) => {
                    if (!date) {
                      return <div key={i} className="min-h-[80px] p-2"></div>;
                    }

                    const dayAssignments = assignments.filter(a => {
                      const assignmentStartDate = new Date(a.startDate || a.date);
                      const assignmentEndDate = new Date(a.endDate || a.date);
                      return date >= assignmentStartDate && date <= assignmentEndDate;
                    });
                    const isToday = date.toDateString() === new Date().toDateString();
                    const isSelected = date.toDateString() === selectedDate.toDateString();
                    const isPast = date < new Date() && !isToday;
                    const isCurrentMonth = date.getMonth() === currentMonth.getMonth();

                    return (
                      <div
                        key={i}
                        onClick={() => selectDate(date)}
                        className={`min-h-[80px] p-2 rounded-xl border transition-all duration-200 cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-100 border-indigo-400 ring-2 ring-indigo-200'
                            : isToday
                            ? 'bg-blue-100 border-blue-300'
                            : isPast
                            ? 'bg-gray-50 border-gray-200'
                            : isCurrentMonth
                            ? 'bg-white border-gray-200 hover:shadow-md hover:border-gray-300'
                            : 'bg-gray-25 border-gray-100'
                        } ${!isCurrentMonth ? 'opacity-50' : ''}`}
                      >
                        <div className={`text-sm font-medium mb-1 ${
                          isSelected ? 'text-indigo-700' :
                          isToday ? 'text-blue-600' :
                          isPast ? 'text-gray-400' :
                          isCurrentMonth ? 'text-gray-700' : 'text-gray-400'
                        }`}>
                          {date.getDate()}
                        </div>
                        <div className="space-y-1">
                          {dayAssignments.slice(0, 2).map((assignment) => (
                            <div
                              key={assignment._id}
                              className={`text-xs p-1 rounded truncate ${
                                assignment.status === 'completed'
                                  ? 'bg-green-100 text-green-800'
                                  : assignment.status === 'in_progress'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                              title={`${assignment.routes?.[0] || assignment.route} - ${assignment.driver?.name}`}
                            >
                              {(assignment.routes?.[0] || assignment.route)?.length > 8
                                ? `${(assignment.routes?.[0] || assignment.route).substring(0, 8)}...`
                                : (assignment.routes?.[0] || assignment.route)}
                            </div>
                          ))}
                          {dayAssignments.length > 2 && (
                            <div className="text-xs text-gray-500 font-medium">
                              +{dayAssignments.length - 2}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selected Date Details */}
              <div className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📅</span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">Selected Date</h3>
                    <p className="text-gray-600 text-sm">
                      {selectedDate.toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {getSelectedDateAssignments().length > 0 ? (
                    getSelectedDateAssignments().map(assignment => (
                      <div key={assignment._id} className="bg-gradient-to-r from-indigo-50 to-purple-50 p-4 rounded-2xl border border-indigo-100">
                        <div className="flex items-start space-x-3">
                          <div className={`w-3 h-3 rounded-full mt-2 flex-shrink-0 ${
                            assignment.status === 'completed' ? 'bg-green-500' :
                            assignment.status === 'in_progress' ? 'bg-blue-500' :
                            'bg-yellow-500'
                          }`}></div>
                          <div className="flex-1 min-w-0">
                            <h5 className="font-bold text-gray-800 text-sm mb-1">
                              {assignment.routes?.length > 0 ? assignment.routes.join(', ') : assignment.route}
                            </h5>
                            <div className="space-y-1 text-xs text-gray-600">
                              <p>🚐 <strong>{assignment.transport?.registrationNumber}</strong> ({assignment.transport?.type})</p>
                              <p>👨‍🚗 <strong>{assignment.driver?.name}</strong> ({assignment.driver?.driverCode})</p>
                              <p>📅 <strong>{new Date(assignment.startDate || assignment.date).toLocaleDateString()} - {new Date(assignment.endDate || assignment.date).toLocaleDateString()}</strong></p>
                              <p>⏰ <strong>{assignment.startTime} - {assignment.endTime}</strong></p>
                              <p>🎯 <strong>{assignment.purpose}</strong></p>
                              {assignment.notes && <p>📝 {assignment.notes}</p>}
                            </div>
                            <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-bold mt-2 ${
                              assignment.status === 'completed' ? 'bg-green-100 text-green-800' :
                              assignment.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {assignment.status === 'completed' ? '✅ Completed' :
                               assignment.status === 'in_progress' ? '🚐 In Progress' :
                               '⏰ Scheduled'}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-gradient-to-br from-gray-200 to-gray-300 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <span className="text-2xl">📅</span>
                      </div>
                      <h4 className="font-semibold text-gray-600 mb-2">No Assignments</h4>
                      <p className="text-gray-500 text-sm">No assignments scheduled for this date</p>
                    </div>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => setIsAssignmentModalOpen(true)}
                    className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-4 py-3 rounded-xl hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold text-sm"
                  >
                    + Schedule Assignment
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      case 'transports':
        return (
          <div className="space-y-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                      <span className="text-3xl">🚐</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">Transport Management</h2>
                      <p className="text-blue-100 text-lg">Manage your transport fleet</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-2">
                      <span className="text-white font-medium">
                        {filteredTransports.length} Transports
                      </span>
                    </div>
                    <button
                      onClick={() => setIsTransportModalOpen(true)}
                      className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                      <span className="flex items-center space-x-2">
                        <span>➕</span>
                        <span className="font-medium">Add Transport</span>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-sm">🔍</span>
                </div>
                <h3 className="text-lg font-bold text-gray-800">Filter Transports</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Search */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Search by Type, Model, or Registration</label>
                  <input
                    type="text"
                    value={transportSearchTerm}
                    onChange={(e) => setTransportSearchTerm(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    placeholder="Enter transport details..."
                  />
                </div>

                {/* Type Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Type</label>
                  <select
                    value={transportTypeFilter}
                    onChange={(e) => setTransportTypeFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Types</option>
                    <option value="bus">Bus</option>
                    <option value="car">Car</option>
                    <option value="van">Van</option>
                    <option value="truck">Truck</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {/* Status Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Status</label>
                  <select
                    value={transportStatusFilter}
                    onChange={(e) => setTransportStatusFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Clear Filters */}
              {(transportSearchTerm || transportTypeFilter || transportStatusFilter) && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => {
                      setTransportSearchTerm('');
                      setTransportTypeFilter('');
                      setTransportStatusFilter('');
                    }}
                    className="px-4 py-2 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium text-sm"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            {/* Transports Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTransports.map(transport => (
                <div key={transport._id} className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                  <div className="text-center mb-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                      <span className="text-white text-2xl">🚐</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">{transport.type.toUpperCase()}</h3>
                    <p className="text-gray-600 text-sm mb-4">{transport.registrationNumber}</p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-2xl">
                        <div className="text-blue-600 font-medium">Capacity</div>
                        <div className="text-blue-800">{transport.capacity} seats</div>
                      </div>
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-2xl">
                        <div className="text-green-600 font-medium">Model</div>
                        <div className="text-green-800">{transport.model}</div>
                      </div>
                      <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-3 rounded-2xl">
                        <div className="text-purple-600 font-medium">Status</div>
                        <div className="text-purple-800">{transport.status}</div>
                      </div>
                    </div>

                    <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold w-full justify-center mb-4 ${
                      transport.status === 'active' ? 'bg-green-100 text-green-800' :
                      transport.status === 'maintenance' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {transport.status === 'active' ? '✅ Active' :
                       transport.status === 'maintenance' ? '🔧 Maintenance' : '❌ Inactive'}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-center space-x-3">
                      <button
                        onClick={() => openEditTransportModal(transport)}
                        className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => openDeleteTransportModal(transport)}
                        className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-4 py-2 rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* No Results */}
            {transports.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-6">
                  <span className="text-white text-3xl">🚐</span>
                </div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Transports Found</h3>
                <p className="text-gray-500">Add your first transport to get started</p>
              </div>
            )}
          </div>
        );
      case 'drivers':
        return (
          <div className="space-y-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-green-600 via-teal-600 to-cyan-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                      <span className="text-3xl">👨‍🚗</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">Driver Management</h2>
                      <p className="text-green-100 text-lg">Manage your drivers</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-2">
                      <span className="text-white font-medium">
                        {filteredDrivers.length} Drivers
                      </span>
                    </div>
                    <button
                      onClick={() => setIsDriverModalOpen(true)}
                      className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                      <span className="flex items-center space-x-2">
                        <span>➕</span>
                        <span className="font-medium">Add Driver</span>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-teal-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-sm">🔍</span>
                </div>
                <h3 className="text-lg font-bold text-gray-800">Filter Drivers</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Search */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Search by Name, Code, or License</label>
                  <input
                    type="text"
                    value={driverSearchTerm}
                    onChange={(e) => setDriverSearchTerm(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    placeholder="Enter driver details..."
                  />
                </div>

                {/* Status Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Status</label>
                  <select
                    value={driverStatusFilter}
                    onChange={(e) => setDriverStatusFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              {/* Clear Filters */}
              {(driverSearchTerm || driverStatusFilter) && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => {
                      setDriverSearchTerm('');
                      setDriverStatusFilter('');
                    }}
                    className="px-4 py-2 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium text-sm"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            {/* Drivers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDrivers.map(driver => (
                <div key={driver._id} className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                  <div className="text-center mb-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-teal-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                      <span className="text-white text-2xl">👨‍🚗</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">{driver.name}</h3>
                    <p className="text-gray-600 text-sm mb-4">ID: {driver.driverCode}</p>

                    <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-2xl">
                        <div className="text-blue-600 font-medium">License</div>
                        <div className="text-blue-800">{driver.licenseNumber}</div>
                      </div>
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-2xl">
                        <div className="text-green-600 font-medium">Phone</div>
                        <div className="text-green-800">{driver.phone}</div>
                      </div>
                    </div>

                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 mb-3`}>
                      Experience: {driver.experience || 0} years
                    </div>

                    <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold w-full justify-center mb-4 ${
                      driver.status === 'active' ? 'bg-green-100 text-green-800' :
                      driver.status === 'inactive' ? 'bg-gray-100 text-gray-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {driver.status === 'active' ? '✅ Active' :
                       driver.status === 'inactive' ? '⏸️ Inactive' : '🚫 Suspended'}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-center space-x-3">
                      <button
                        onClick={() => openEditDriverModal(driver)}
                        className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => openDeleteDriverModal(driver)}
                        className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-4 py-2 rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* No Results */}
            {drivers.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-6">
                  <span className="text-white text-3xl">👨‍🚗</span>
                </div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Drivers Found</h3>
                <p className="text-gray-500">Add your first driver to get started</p>
              </div>
            )}
          </div>
        );
      case 'assignments':
        return (
          <div className="space-y-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-red-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                      <span className="text-3xl">📅</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">Assignment Management</h2>
                      <p className="text-purple-100 text-lg">Track transport assignments</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-2">
                      <span className="text-white font-medium">
                        {filteredAssignments.length} Assignments
                      </span>
                    </div>
                    <button
                      onClick={() => setIsAssignmentModalOpen(true)}
                      className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                      <span className="flex items-center space-x-2">
                        <span>📅</span>
                        <span className="font-medium">New Assignment</span>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-sm">🔍</span>
                </div>
                <h3 className="text-lg font-bold text-gray-800">Filter Assignments</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Search */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Search by Route, Transport, or Driver</label>
                  <input
                    type="text"
                    value={assignmentSearchTerm}
                    onChange={(e) => setAssignmentSearchTerm(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    placeholder="Enter assignment details..."
                  />
                </div>

                {/* Status Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Status</label>
                  <select
                    value={assignmentStatusFilter}
                    onChange={(e) => setAssignmentStatusFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Statuses</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                {/* Date Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Date</label>
                  <input
                    type="date"
                    value={assignmentDateFilter}
                    onChange={(e) => setAssignmentDateFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  />
                </div>

                {/* Purpose Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Purpose</label>
                  <select
                    value={assignmentPurposeFilter}
                    onChange={(e) => setAssignmentPurposeFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Purposes</option>
                    <option value="school_pickup">School Pickup</option>
                    <option value="school_drop">School Drop</option>
                    <option value="field_trip">Field Trip</option>
                    <option value="sports_event">Sports Event</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              {/* Clear Filters */}
              {(assignmentSearchTerm || assignmentStatusFilter || assignmentDateFilter || assignmentPurposeFilter) && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => {
                      setAssignmentSearchTerm('');
                      setAssignmentStatusFilter('');
                      setAssignmentDateFilter('');
                      setAssignmentPurposeFilter('');
                    }}
                    className="px-4 py-2 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium text-sm"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            {/* Assignments List */}
            <div className="space-y-6">
              {filteredAssignments.map(assignment => (
                <div key={assignment._id} className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg ${
                          assignment.status === 'completed' ? 'bg-gradient-to-br from-green-500 to-emerald-500' :
                          assignment.status === 'in_progress' ? 'bg-gradient-to-br from-blue-500 to-indigo-500' :
                          assignment.status === 'scheduled' ? 'bg-gradient-to-br from-yellow-500 to-orange-500' :
                          'bg-gradient-to-br from-red-500 to-pink-500'
                        }`}>
                          <span className="text-white text-lg">
                            {assignment.status === 'completed' ? '✅' :
                             assignment.status === 'in_progress' ? '🚐' :
                             assignment.status === 'scheduled' ? '📅' : '❌'}
                          </span>
                        </div>
                        <div>
                          <h4 className="text-xl font-bold text-gray-800">{assignment.routes?.length > 0 ? assignment.routes.join(', ') : assignment.route}</h4>
                          <p className="text-gray-600 font-medium">{assignment.transport?.registrationNumber} ({assignment.transport?.type})</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center space-x-2">
                        <span className="text-blue-500">👨‍🚗</span>
                        <span className="text-gray-700 font-medium">
                          {assignment.driver?.name} ({assignment.driver?.driverCode})
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-green-500">📅</span>
                        <span className="text-gray-700 font-medium">
                          {new Date(assignment.startDate || assignment.date).toLocaleDateString()} - {new Date(assignment.endDate || assignment.date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-purple-500">⏰</span>
                        <span className="text-gray-700 font-medium">
                          {assignment.startTime} - {assignment.endTime}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-orange-500">🎯</span>
                        <span className="text-gray-700 font-medium">
                          {assignment.purpose}
                        </span>
                      </div>
                    </div>
                    </div>

                    <div className="flex flex-col items-end space-y-3">
                      <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold ${
                        assignment.status === 'completed' ? 'bg-green-100 text-green-800' :
                        assignment.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                        assignment.status === 'scheduled' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {assignment.status === 'completed' ? '✅ Completed' :
                         assignment.status === 'in_progress' ? '🚐 In Progress' :
                         assignment.status === 'scheduled' ? '📅 Scheduled' : '❌ Cancelled'}
                      </div>

                      <div className="flex space-x-2">
                        <button
                          onClick={() => openEditAssignmentModal(assignment)}
                          className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-3 py-2 rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => openDeleteAssignmentModal(assignment)}
                          className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-3 py-2 rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* No Results */}
            {assignments.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-6">
                  <span className="text-white text-3xl">📅</span>
                </div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Assignments Found</h3>
                <p className="text-gray-500">Create your first assignment to get started</p>
              </div>
            )}
          </div>
        );
      case 'admins':
        return (
          <div className="space-y-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                      <span className="text-3xl">👥</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">Transport Admins</h2>
                      <p className="text-indigo-100 text-lg">Manage transport administrators</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-2">
                      <span className="text-white font-medium">
                        {transportAdmins.length} Admins
                      </span>
                    </div>
                    {user?.role === 'Super Admin' && (
                      <button
                        onClick={() => setIsAdminModalOpen(true)}
                        className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg"
                      >
                        <span className="flex items-center space-x-2">
                          <span>➕</span>
                          <span className="font-medium">Add Admin</span>
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Admins Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {transportAdmins.map(admin => (
                <div key={admin._id} className="transport-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                  <div className="text-center mb-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                      <span className="text-white text-2xl">👤</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">{admin.name}</h3>
                    <p className="text-gray-600 text-sm mb-4">ID: {admin.transportAdminCode}</p>

                    <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-2xl">
                        <div className="text-blue-600 font-medium">Email</div>
                        <div className="text-blue-800">{admin.email}</div>
                      </div>
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-2xl">
                        <div className="text-green-600 font-medium">Phone</div>
                        <div className="text-green-800">{admin.phone || 'N/A'}</div>
                      </div>
                    </div>

                    <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold w-full justify-center mb-4 ${
                      admin.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {admin.isActive ? '✅ Active' : '❌ Inactive'}
                    </div>

                    {/* Action Buttons */}
                    {user?.role === 'Super Admin' && (
                      <div className="flex justify-center space-x-3">
                        <button
                          onClick={() => openDeleteAdminModal(admin)}
                          className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-4 py-2 rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* No Results */}
            {transportAdmins.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-6">
                  <span className="text-white text-3xl">👥</span>
                </div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Transport Admins Found</h3>
                <p className="text-gray-500">Add your first transport admin to get started</p>
              </div>
            )}
          </div>
        );
      default:
        return <div>Section not found</div>;
    }
  };


  if (!authChecked) {
    return <div className="text-center mt-10">Checking authentication...</div>;
  }

  if (!user || user.role !== 'Transport Admin') {
    console.log('Access denied - user:', user);
    return <div className="text-center mt-10">Access denied. Please log in as a transport admin.</div>;
  }

  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="floating-bg-1 absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-400/20 rounded-full blur-3xl"></div>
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
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-xl overflow-hidden ring-4 ring-white/50">
                <span className="text-3xl text-white">🚐</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-lg"></div>
            </div>
            <h3 className="font-bold text-xl text-gray-800 mb-1">{user.name}</h3>
            <p className="text-blue-600 font-medium mb-2">Transport Admin</p>
            <div className="bg-gray-50/80 rounded-xl p-3">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-800">Code:</span> {user.transportAdminCode}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-6">
          <nav className="space-y-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: '📊' },
              { id: 'calendar', label: 'Calendar', icon: '📆' },
              { id: 'transports', label: 'Transports', icon: '🚐' },
              { id: 'drivers', label: 'Drivers', icon: '👨‍🚗' },
              { id: 'assignments', label: 'Assignments', icon: '📅' },
              { id: 'admins', label: 'Admins', icon: '👥' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`transport-menu-item w-full text-left px-5 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] group ${
                  activeSection === item.id
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-xl shadow-blue-500/25'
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
                className="transport-menu-item w-full text-left px-5 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] hover:bg-red-50 hover:shadow-lg text-red-600 font-medium"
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
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <img
                  src={schoolLogo}
                  alt="School Logo"
                  className="w-6 h-6 object-contain"
                />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-800">Transport Portal</h1>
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

      {/* Driver Modal */}
      {isDriverModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">👨‍🚗</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Add New Driver</h3>
                    <p className="text-gray-600 text-sm">Add a new driver to your team</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsDriverModalOpen(false)}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddDriver} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Name */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                      Name *
                    </label>
                    <input
                      type="text"
                      value={driverForm.name}
                      onChange={(e) => setDriverForm({...driverForm, name: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Enter driver name"
                      required
                    />
                  </div>

                  {/* License Number */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                      License Number *
                    </label>
                    <input
                      type="text"
                      value={driverForm.licenseNumber}
                      onChange={(e) => setDriverForm({...driverForm, licenseNumber: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="DL-123456789"
                      required
                    />
                  </div>

                  {/* License Expiry */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                      License Expiry *
                    </label>
                    <input
                      type="date"
                      value={driverForm.licenseExpiry}
                      onChange={(e) => setDriverForm({...driverForm, licenseExpiry: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Phone *
                    </label>
                    <input
                      type="tel"
                      value={driverForm.phone}
                      onChange={(e) => setDriverForm({...driverForm, phone: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="+880 1XX XXX XXXX"
                      required
                    />
                  </div>

                  {/* Experience */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                      Experience (years)
                    </label>
                    <input
                      type="number"
                      value={driverForm.experience}
                      onChange={(e) => setDriverForm({...driverForm, experience: parseInt(e.target.value)})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min="0"
                    />
                  </div>

                  {/* Status */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      Status *
                    </label>
                    <select
                      value={driverForm.status}
                      onChange={(e) => setDriverForm({...driverForm, status: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Address
                  </label>
                  <textarea
                    value={driverForm.address}
                    onChange={(e) => setDriverForm({...driverForm, address: e.target.value})}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Driver's address..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsDriverModalOpen(false)}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-green-500 to-teal-500 text-white rounded-xl hover:from-green-600 hover:to-teal-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    👨‍🚗 Add Driver
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {isAssignmentModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📅</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Create New Assignment</h3>
                    <p className="text-gray-600 text-sm">Assign transport and driver for a route</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsAssignmentModalOpen(false);
                    setAssignmentForm({
                      transport: '',
                      driver: '',
                      startDate: '',
                      endDate: '',
                      startTime: '',
                      endTime: '',
                      routes: [],
                      purpose: 'other',
                      status: 'scheduled',
                      notes: ''
                    });
                  }}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddAssignment} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Transport */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                      Transport *
                    </label>
                    <select
                      value={assignmentForm.transport}
                      onChange={(e) => setAssignmentForm({...assignmentForm, transport: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="">Select Transport</option>
                      {transports.filter(t => t.status === 'active').map(transport => (
                        <option key={transport._id} value={transport._id}>
                          🚐 {transport.registrationNumber} ({transport.type})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Driver */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                      Driver *
                    </label>
                    <select
                      value={assignmentForm.driver}
                      onChange={(e) => setAssignmentForm({...assignmentForm, driver: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="">Select Driver</option>
                      {drivers.filter(d => d.status === 'active').map(driver => (
                        <option key={driver._id} value={driver._id}>
                          👨‍🚗 {driver.name} ({driver.driverCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Start Date */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                      Start Date *
                    </label>
                    <input
                      type="date"
                      value={assignmentForm.startDate}
                      onChange={(e) => setAssignmentForm({...assignmentForm, startDate: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  {/* End Date */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      End Date *
                    </label>
                    <input
                      type="date"
                      value={assignmentForm.endDate}
                      onChange={(e) => setAssignmentForm({...assignmentForm, endDate: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min={assignmentForm.startDate || new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  {/* Routes */}
                  <div className="space-y-2 md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Routes *
                    </label>
                    <div className="space-y-3">
                      {/* Predefined Routes */}
                      <div>
                        <p className="text-xs text-gray-600 mb-2">Quick Select:</p>
                        <div className="flex flex-wrap gap-2">
                          {predefinedRoutes.map(route => (
                            <button
                              key={route}
                              type="button"
                              onClick={() => {
                                const currentRoutes = assignmentForm.routes || [];
                                if (!currentRoutes.includes(route)) {
                                  setAssignmentForm({
                                    ...assignmentForm,
                                    routes: [...currentRoutes, route]
                                  });
                                }
                              }}
                              className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs hover:bg-blue-200 transition-colors"
                            >
                              + {route}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Selected Routes */}
                      <div>
                        <p className="text-xs text-gray-600 mb-2">Selected Routes:</p>
                        <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border border-gray-200 rounded-xl bg-gray-50/50">
                          {assignmentForm.routes && assignmentForm.routes.length > 0 ? (
                            assignmentForm.routes.map((route, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm"
                              >
                                {route}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newRoutes = assignmentForm.routes.filter((_, i) => i !== index);
                                    setAssignmentForm({...assignmentForm, routes: newRoutes});
                                  }}
                                  className="ml-2 text-green-600 hover:text-green-800"
                                >
                                  ×
                                </button>
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-sm">No routes selected</span>
                          )}
                        </div>
                      </div>

                      {/* Custom Route Input */}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Add custom route..."
                          className="flex-1 px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const value = e.target.value.trim();
                              if (value) {
                                const currentRoutes = assignmentForm.routes || [];
                                if (!currentRoutes.includes(value)) {
                                  setAssignmentForm({
                                    ...assignmentForm,
                                    routes: [...currentRoutes, value]
                                  });
                                }
                                e.target.value = '';
                              }
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            const input = e.target.previousElementSibling;
                            const value = input.value.trim();
                            if (value) {
                              const currentRoutes = assignmentForm.routes || [];
                              if (!currentRoutes.includes(value)) {
                                setAssignmentForm({
                                  ...assignmentForm,
                                  routes: [...currentRoutes, value]
                                });
                              }
                              input.value = '';
                            }
                          }}
                          className="px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Start Time */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                      Start Time *
                    </label>
                    <input
                      type="time"
                      value={assignmentForm.startTime}
                      onChange={(e) => setAssignmentForm({...assignmentForm, startTime: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    />
                  </div>

                  {/* End Time */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      End Time *
                    </label>
                    <input
                      type="time"
                      value={assignmentForm.endTime}
                      onChange={(e) => setAssignmentForm({...assignmentForm, endTime: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    />
                  </div>

                  {/* Purpose */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-pink-500 rounded-full mr-2"></span>
                      Purpose *
                    </label>
                    <select
                      value={assignmentForm.purpose}
                      onChange={(e) => setAssignmentForm({...assignmentForm, purpose: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="school_pickup">School Pickup</option>
                      <option value="school_drop">School Drop</option>
                      <option value="field_trip">Field Trip</option>
                      <option value="sports_event">Sports Event</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {/* Status */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-teal-500 rounded-full mr-2"></span>
                      Status *
                    </label>
                    <select
                      value={assignmentForm.status}
                      onChange={(e) => setAssignmentForm({...assignmentForm, status: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Notes
                  </label>
                  <textarea
                    value={assignmentForm.notes}
                    onChange={(e) => setAssignmentForm({...assignmentForm, notes: e.target.value})}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Additional notes..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAssignmentModalOpen(false);
                      setAssignmentForm({
                        transport: '',
                        driver: '',
                        startDate: '',
                        endDate: '',
                        startTime: '',
                        endTime: '',
                        routes: [],
                        purpose: 'other',
                        status: 'scheduled',
                        notes: ''
                      });
                    }}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    📅 Create Assignment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Admin Modal */}
      {isAdminModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">👤</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Add Transport Admin</h3>
                    <p className="text-gray-600 text-sm">Create a new transport administrator account</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsAdminModalOpen(false)}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddAdmin} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Name */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                      Name *
                    </label>
                    <input
                      type="text"
                      value={adminForm.name}
                      onChange={(e) => setAdminForm({...adminForm, name: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Enter admin name"
                      required
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                      Email *
                    </label>
                    <input
                      type="email"
                      value={adminForm.email}
                      onChange={(e) => setAdminForm({...adminForm, email: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="admin@example.com"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={adminForm.phone}
                      onChange={(e) => setAdminForm({...adminForm, phone: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="+880 1XX XXX XXXX"
                    />
                  </div>

                  {/* Password */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Password *
                    </label>
                    <input
                      type="password"
                      value={adminForm.password}
                      onChange={(e) => setAdminForm({...adminForm, password: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Enter password"
                      required
                    />
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Address
                  </label>
                  <textarea
                    value={adminForm.address}
                    onChange={(e) => setAdminForm({...adminForm, address: e.target.value})}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Admin's address..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsAdminModalOpen(false)}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    👤 Add Admin
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Transport Modal */}
      {isTransportModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🚐</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Add New Transport</h3>
                    <p className="text-gray-600 text-sm">Add a new vehicle to your fleet</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsTransportModalOpen(false)}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddTransport} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Type */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                      Type *
                    </label>
                    <select
                      value={transportForm.type}
                      onChange={(e) => setTransportForm({...transportForm, type: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="">Select Type</option>
                      <option value="bus">Bus</option>
                      <option value="car">Car</option>
                      <option value="van">Van</option>
                      <option value="truck">Truck</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {/* Registration Number */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                      Registration Number *
                    </label>
                    <input
                      type="text"
                      value={transportForm.registrationNumber}
                      onChange={(e) => setTransportForm({...transportForm, registrationNumber: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="ABC-123"
                      required
                    />
                  </div>

                  {/* Model */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                      Model *
                    </label>
                    <input
                      type="text"
                      value={transportForm.model}
                      onChange={(e) => setTransportForm({...transportForm, model: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Toyota Hiace"
                      required
                    />
                  </div>

                  {/* Capacity */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Capacity *
                    </label>
                    <input
                      type="number"
                      value={transportForm.capacity}
                      onChange={(e) => setTransportForm({...transportForm, capacity: parseInt(e.target.value)})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min="1"
                      required
                    />
                  </div>

                  {/* Color */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                      Color
                    </label>
                    <input
                      type="text"
                      value={transportForm.color}
                      onChange={(e) => setTransportForm({...transportForm, color: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="White"
                    />
                  </div>

                  {/* Status */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      Status *
                    </label>
                    <select
                      value={transportForm.status}
                      onChange={(e) => setTransportForm({...transportForm, status: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    >
                      <option value="active">Active</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Description
                  </label>
                  <textarea
                    value={transportForm.description}
                    onChange={(e) => setTransportForm({...transportForm, description: e.target.value})}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Additional details about the transport..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsTransportModalOpen(false)}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    🚐 Add Transport
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Transport Modal */}
      {isEditTransportModalOpen && selectedTransport && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✏️</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Edit Transport</h3>
                    <p className="text-gray-600 text-sm">Update transport information</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsEditTransportModalOpen(false);
                    setSelectedTransport(null);
                  }}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleEditTransport} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Type */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                      Type *
                    </label>
                    <select
                      value={editTransportForm.type}
                      onChange={(e) => setEditTransportForm({...editTransportForm, type: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="">Select Type</option>
                      <option value="bus">Bus</option>
                      <option value="car">Car</option>
                      <option value="van">Van</option>
                      <option value="truck">Truck</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {/* Registration Number */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                      Registration Number *
                    </label>
                    <input
                      type="text"
                      value={editTransportForm.registrationNumber}
                      onChange={(e) => setEditTransportForm({...editTransportForm, registrationNumber: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="ABC-123"
                      required
                    />
                  </div>

                  {/* Model */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                      Model *
                    </label>
                    <input
                      type="text"
                      value={editTransportForm.model}
                      onChange={(e) => setEditTransportForm({...editTransportForm, model: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Toyota Hiace"
                      required
                    />
                  </div>

                  {/* Capacity */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Capacity *
                    </label>
                    <input
                      type="number"
                      value={editTransportForm.capacity}
                      onChange={(e) => setEditTransportForm({...editTransportForm, capacity: parseInt(e.target.value)})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min="1"
                      required
                    />
                  </div>

                  {/* Color */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                      Color
                    </label>
                    <input
                      type="text"
                      value={editTransportForm.color}
                      onChange={(e) => setEditTransportForm({...editTransportForm, color: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="White"
                    />
                  </div>

                  {/* Status */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      Status *
                    </label>
                    <select
                      value={editTransportForm.status}
                      onChange={(e) => setEditTransportForm({...editTransportForm, status: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    >
                      <option value="active">Active</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Description
                  </label>
                  <textarea
                    value={editTransportForm.description}
                    onChange={(e) => setEditTransportForm({...editTransportForm, description: e.target.value})}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Additional details about the transport..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditTransportModalOpen(false);
                      setSelectedTransport(null);
                    }}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    ✏️ Update Transport
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Transport Modal */}
      {isDeleteTransportModalOpen && selectedTransport && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-md w-full border border-white/20">
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                  <span className="text-white text-3xl">⚠️</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">Delete Transport</h3>
                <p className="text-gray-600">Are you sure you want to delete this transport?</p>
              </div>

              <div className="bg-red-50 p-4 rounded-2xl mb-6">
                <h4 className="font-semibold text-red-800 mb-2">Transport Details</h4>
                <div className="text-sm text-red-700 space-y-1">
                  <p><strong>Type:</strong> {selectedTransport.type}</p>
                  <p><strong>Registration:</strong> {selectedTransport.registrationNumber}</p>
                  <p><strong>Model:</strong> {selectedTransport.model}</p>
                  <p><strong>Capacity:</strong> {selectedTransport.capacity} seats</p>
                </div>
              </div>

              <div className="bg-yellow-50 p-4 rounded-2xl mb-6">
                <div className="flex items-center space-x-2">
                  <span className="text-yellow-600">⚠️</span>
                  <p className="text-yellow-800 text-sm font-medium">
                    This action cannot be undone. All assignments for this transport will be affected.
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => {
                    setIsDeleteTransportModalOpen(false);
                    setSelectedTransport(null);
                  }}
                  className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteTransport}
                  className="px-6 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                >
                  🗑️ Delete Transport
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Driver Modal */}
      {isEditDriverModalOpen && selectedDriver && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✏️</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Edit Driver</h3>
                    <p className="text-gray-600 text-sm">Update driver information</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsEditDriverModalOpen(false);
                    setSelectedDriver(null);
                  }}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleEditDriver} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Name */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                      Name *
                    </label>
                    <input
                      type="text"
                      value={editDriverForm.name}
                      onChange={(e) => setEditDriverForm({...editDriverForm, name: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Enter driver name"
                      required
                    />
                  </div>

                  {/* License Number */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                      License Number *
                    </label>
                    <input
                      type="text"
                      value={editDriverForm.licenseNumber}
                      onChange={(e) => setEditDriverForm({...editDriverForm, licenseNumber: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="DL-123456789"
                      required
                    />
                  </div>

                  {/* License Expiry */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                      License Expiry *
                    </label>
                    <input
                      type="date"
                      value={editDriverForm.licenseExpiry ? editDriverForm.licenseExpiry.split('T')[0] : ''}
                      onChange={(e) => setEditDriverForm({...editDriverForm, licenseExpiry: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Phone *
                    </label>
                    <input
                      type="tel"
                      value={editDriverForm.phone}
                      onChange={(e) => setEditDriverForm({...editDriverForm, phone: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="+880 1XX XXX XXXX"
                      required
                    />
                  </div>

                  {/* Experience */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                      Experience (years)
                    </label>
                    <input
                      type="number"
                      value={editDriverForm.experience}
                      onChange={(e) => setEditDriverForm({...editDriverForm, experience: parseInt(e.target.value)})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min="0"
                    />
                  </div>

                  {/* Status */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      Status *
                    </label>
                    <select
                      value={editDriverForm.status}
                      onChange={(e) => setEditDriverForm({...editDriverForm, status: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Address
                  </label>
                  <textarea
                    value={editDriverForm.address}
                    onChange={(e) => setEditDriverForm({...editDriverForm, address: e.target.value})}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Driver's address..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditDriverModalOpen(false);
                      setSelectedDriver(null);
                    }}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    ✏️ Update Driver
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Assignment Modal */}
      {isEditAssignmentModalOpen && selectedAssignment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✏️</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Edit Assignment</h3>
                    <p className="text-gray-600 text-sm">Update assignment details</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsEditAssignmentModalOpen(false);
                    setSelectedAssignment(null);
                  }}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleEditAssignment} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Transport */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                      Transport *
                    </label>
                    <select
                      value={editAssignmentForm.transport}
                      onChange={(e) => setEditAssignmentForm({...editAssignmentForm, transport: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="">Select Transport</option>
                      {transports.filter(t => t.status === 'active').map(transport => (
                        <option key={transport._id} value={transport._id}>
                          🚐 {transport.registrationNumber} ({transport.type})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Driver */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                      Driver *
                    </label>
                    <select
                      value={editAssignmentForm.driver}
                      onChange={(e) => setEditAssignmentForm({...editAssignmentForm, driver: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="">Select Driver</option>
                      {drivers.filter(d => d.status === 'active').map(driver => (
                        <option key={driver._id} value={driver._id}>
                          👨‍🚗 {driver.name} ({driver.driverCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Start Date */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                      Start Date *
                    </label>
                    <input
                      type="date"
                      value={editAssignmentForm.startDate ? editAssignmentForm.startDate.split('T')[0] : ''}
                      onChange={(e) => setEditAssignmentForm({...editAssignmentForm, startDate: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  {/* End Date */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      End Date *
                    </label>
                    <input
                      type="date"
                      value={editAssignmentForm.endDate ? editAssignmentForm.endDate.split('T')[0] : ''}
                      onChange={(e) => setEditAssignmentForm({...editAssignmentForm, endDate: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min={editAssignmentForm.startDate || new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  {/* Routes */}
                  <div className="space-y-2 md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Routes *
                    </label>
                    <div className="space-y-3">
                      {/* Predefined Routes */}
                      <div>
                        <p className="text-xs text-gray-600 mb-2">Quick Select:</p>
                        <div className="flex flex-wrap gap-2">
                          {predefinedRoutes.map(route => (
                            <button
                              key={route}
                              type="button"
                              onClick={() => {
                                const currentRoutes = editAssignmentForm.routes || [];
                                if (!currentRoutes.includes(route)) {
                                  setEditAssignmentForm({
                                    ...editAssignmentForm,
                                    routes: [...currentRoutes, route]
                                  });
                                }
                              }}
                              className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs hover:bg-blue-200 transition-colors"
                            >
                              + {route}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Selected Routes */}
                      <div>
                        <p className="text-xs text-gray-600 mb-2">Selected Routes:</p>
                        <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border border-gray-200 rounded-xl bg-gray-50/50">
                          {editAssignmentForm.routes && editAssignmentForm.routes.length > 0 ? (
                            editAssignmentForm.routes.map((route, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm"
                              >
                                {route}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newRoutes = editAssignmentForm.routes.filter((_, i) => i !== index);
                                    setEditAssignmentForm({...editAssignmentForm, routes: newRoutes});
                                  }}
                                  className="ml-2 text-green-600 hover:text-green-800"
                                >
                                  ×
                                </button>
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-sm">No routes selected</span>
                          )}
                        </div>
                      </div>

                      {/* Custom Route Input */}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Add custom route..."
                          className="flex-1 px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const value = e.target.value.trim();
                              if (value) {
                                const currentRoutes = editAssignmentForm.routes || [];
                                if (!currentRoutes.includes(value)) {
                                  setEditAssignmentForm({
                                    ...editAssignmentForm,
                                    routes: [...currentRoutes, value]
                                  });
                                }
                                e.target.value = '';
                              }
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            const input = e.target.previousElementSibling;
                            const value = input.value.trim();
                            if (value) {
                              const currentRoutes = editAssignmentForm.routes || [];
                              if (!currentRoutes.includes(value)) {
                                setEditAssignmentForm({
                                  ...editAssignmentForm,
                                  routes: [...currentRoutes, value]
                                });
                              }
                              input.value = '';
                            }
                          }}
                          className="px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Start Time */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                      Start Time *
                    </label>
                    <input
                      type="time"
                      value={editAssignmentForm.startTime}
                      onChange={(e) => setEditAssignmentForm({...editAssignmentForm, startTime: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    />
                  </div>

                  {/* End Time */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      End Time *
                    </label>
                    <input
                      type="time"
                      value={editAssignmentForm.endTime}
                      onChange={(e) => setEditAssignmentForm({...editAssignmentForm, endTime: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    />
                  </div>

                  {/* Purpose */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-pink-500 rounded-full mr-2"></span>
                      Purpose *
                    </label>
                    <select
                      value={editAssignmentForm.purpose}
                      onChange={(e) => setEditAssignmentForm({...editAssignmentForm, purpose: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    >
                      <option value="school_pickup">School Pickup</option>
                      <option value="school_drop">School Drop</option>
                      <option value="field_trip">Field Trip</option>
                      <option value="sports_event">Sports Event</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {/* Status */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-teal-500 rounded-full mr-2"></span>
                      Status *
                    </label>
                    <select
                      value={editAssignmentForm.status}
                      onChange={(e) => setEditAssignmentForm({...editAssignmentForm, status: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Notes
                  </label>
                  <textarea
                    value={editAssignmentForm.notes}
                    onChange={(e) => setEditAssignmentForm({...editAssignmentForm, notes: e.target.value})}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Additional notes..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditAssignmentModalOpen(false);
                      setSelectedAssignment(null);
                    }}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    ✏️ Update Assignment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Driver Modal */}
      {isDeleteDriverModalOpen && selectedDriver && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-md w-full border border-white/20">
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                  <span className="text-white text-3xl">⚠️</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">Delete Driver</h3>
                <p className="text-gray-600">Are you sure you want to delete this driver?</p>
              </div>

              <div className="bg-red-50 p-4 rounded-2xl mb-6">
                <h4 className="font-semibold text-red-800 mb-2">Driver Details</h4>
                <div className="text-sm text-red-700 space-y-1">
                  <p><strong>Name:</strong> {selectedDriver.name}</p>
                  <p><strong>Code:</strong> {selectedDriver.driverCode}</p>
                  <p><strong>License:</strong> {selectedDriver.licenseNumber}</p>
                  <p><strong>Phone:</strong> {selectedDriver.phone}</p>
                </div>
              </div>

              <div className="bg-yellow-50 p-4 rounded-2xl mb-6">
                <div className="flex items-center space-x-2">
                  <span className="text-yellow-600">⚠️</span>
                  <p className="text-yellow-800 text-sm font-medium">
                    This action cannot be undone. All assignments for this driver will be affected.
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => {
                    setIsDeleteDriverModalOpen(false);
                    setSelectedDriver(null);
                  }}
                  className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteDriver}
                  className="px-6 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                >
                  🗑️ Delete Driver
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Assignment Modal */}
      {isDeleteAssignmentModalOpen && selectedAssignment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-md w-full border border-white/20">
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                  <span className="text-white text-3xl">⚠️</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">Delete Assignment</h3>
                <p className="text-gray-600">Are you sure you want to delete this assignment?</p>
              </div>

              <div className="bg-red-50 p-4 rounded-2xl mb-6">
                <h4 className="font-semibold text-red-800 mb-2">Assignment Details</h4>
                <div className="text-sm text-red-700 space-y-1">
                  <p><strong>Route:</strong> {selectedAssignment.route}</p>
                  <p><strong>Date Range:</strong> {new Date(selectedAssignment.startDate || selectedAssignment.date).toLocaleDateString()} - {new Date(selectedAssignment.endDate || selectedAssignment.date).toLocaleDateString()}</p>
                  <p><strong>Transport:</strong> {selectedAssignment.transport?.registrationNumber}</p>
                  <p><strong>Driver:</strong> {selectedAssignment.driver?.name}</p>
                </div>
              </div>

              <div className="bg-yellow-50 p-4 rounded-2xl mb-6">
                <div className="flex items-center space-x-2">
                  <span className="text-yellow-600">⚠️</span>
                  <p className="text-yellow-800 text-sm font-medium">
                    This action cannot be undone. The assignment will be permanently removed.
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => {
                    setIsDeleteAssignmentModalOpen(false);
                    setSelectedAssignment(null);
                  }}
                  className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAssignment}
                  className="px-6 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                >
                  🗑️ Delete Assignment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Admin Modal */}
      {isDeleteAdminModalOpen && selectedAdmin && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-md w-full border border-white/20">
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                  <span className="text-white text-3xl">⚠️</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">Delete Transport Admin</h3>
                <p className="text-gray-600">Are you sure you want to delete this transport admin?</p>
              </div>

              <div className="bg-red-50 p-4 rounded-2xl mb-6">
                <h4 className="font-semibold text-red-800 mb-2">Admin Details</h4>
                <div className="text-sm text-red-700 space-y-1">
                  <p><strong>Name:</strong> {selectedAdmin.name}</p>
                  <p><strong>Code:</strong> {selectedAdmin.transportAdminCode}</p>
                  <p><strong>Email:</strong> {selectedAdmin.email}</p>
                  <p><strong>Status:</strong> {selectedAdmin.isActive ? 'Active' : 'Inactive'}</p>
                </div>
              </div>

              <div className="bg-yellow-50 p-4 rounded-2xl mb-6">
                <div className="flex items-center space-x-2">
                  <span className="text-yellow-600">⚠️</span>
                  <p className="text-yellow-800 text-sm font-medium">
                    This action cannot be undone. The admin account will be permanently removed.
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => {
                    setIsDeleteAdminModalOpen(false);
                    setSelectedAdmin(null);
                  }}
                  className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAdmin}
                  className="px-6 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                >
                  🗑️ Delete Admin
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransportPortal;