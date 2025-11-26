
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

const LibrarianPortal = () => {
  const { user, logout, authChecked } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('dashboard');
  const [books, setBooks] = useState([]);
  const [borrowings, setBorrowings] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [isEditBookModalOpen, setIsEditBookModalOpen] = useState(false);
  const [isDeleteBookModalOpen, setIsDeleteBookModalOpen] = useState(false);
  const [isBorrowModalOpen, setIsBorrowModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [selectedBorrowing, setSelectedBorrowing] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);

  // Form states
  const [bookForm, setBookForm] = useState({
    title: '',
    author: '',
    isbn: '',
    genre: '',
    publisher: '',
    publicationYear: '',
    description: '',
    totalCopies: 1,
    location: ''
  });

  const [editBookForm, setEditBookForm] = useState({
    title: '',
    author: '',
    isbn: '',
    genre: '',
    publisher: '',
    publicationYear: '',
    description: '',
    totalCopies: 1,
    location: ''
  });

  const [borrowForm, setBorrowForm] = useState({
    studentId: '',
    bookId: '',
    dueDate: '',
    notes: ''
  });
  const [selectedClass, setSelectedClass] = useState('');
  const [classStudents, setClassStudents] = useState([]);

  const [returnForm, setReturnForm] = useState({
    notes: '',
    fine: 0
  });

  // Statistics states
  const [statistics, setStatistics] = useState({
    monthlyBorrowings: [],
    weeklyActivity: [],
    popularBooks: [],
    genreDistribution: [],
    overdueStats: {
      total: 0,
      thisWeek: 0,
      thisMonth: 0
    }
  });

  // Student filter states
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');
  const [studentSectionFilter, setStudentSectionFilter] = useState('');

  // Borrowing filter states
  const [borrowingSearchTerm, setBorrowingSearchTerm] = useState('');
  const [borrowingStatusFilter, setBorrowingStatusFilter] = useState('');
  const [borrowingBookFilter, setBorrowingBookFilter] = useState('');

  // Book filter states
  const [bookSearchTerm, setBookSearchTerm] = useState('');
  const [bookGenreFilter, setBookGenreFilter] = useState('');
  const [bookAvailabilityFilter, setBookAvailabilityFilter] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/librarian-login', { replace: true });
  };

  useEffect(() => {
    console.log('LibrarianPortal - Current user:', user);
    console.log('LibrarianPortal - User role:', user?.role);

    if (!authChecked) {
      return;
    }

    const fetchData = async () => {
      const token = localStorage.getItem('token');

      if (!user || !token) {
        setError('Please log in to access librarian portal');
        setLoading(false);
        return;
      }

      try {
        const [booksRes, borrowingsRes, studentsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/books/admin', {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('http://localhost:5000/api/borrowings/admin', {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('http://localhost:5000/api/students', {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        setBooks(booksRes.data);
        setBorrowings(borrowingsRes.data);
        setStudents(studentsRes.data);

        // Fetch statistics after main data is loaded
        await fetchStatistics();
      } catch (err) {
        console.error('LibrarianPortal fetch error:', err);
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
      gsap.fromTo('.librarian-card',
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

      gsap.fromTo('.librarian-menu-item',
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

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/books', bookForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh books
      const response = await axios.get('http://localhost:5000/api/books/admin', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBooks(response.data);

      setIsBookModalOpen(false);
      setBookForm({
        title: '',
        author: '',
        isbn: '',
        genre: '',
        publisher: '',
        publicationYear: '',
        description: '',
        totalCopies: 1,
        location: ''
      });
    } catch (error) {
      console.error('Error adding book:', error);
      alert('Failed to add book: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleEditBook = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/books/${selectedBook._id}`, editBookForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh books
      const response = await axios.get('http://localhost:5000/api/books/admin', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBooks(response.data);

      setIsEditBookModalOpen(false);
      setSelectedBook(null);
      setEditBookForm({
        title: '',
        author: '',
        isbn: '',
        genre: '',
        publisher: '',
        publicationYear: '',
        description: '',
        totalCopies: 1,
        location: ''
      });
    } catch (error) {
      console.error('Error editing book:', error);
      alert('Failed to edit book: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteBook = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/books/${selectedBook._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh books
      const response = await axios.get('http://localhost:5000/api/books/admin', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBooks(response.data);

      setIsDeleteBookModalOpen(false);
      setSelectedBook(null);
    } catch (error) {
      console.error('Error deleting book:', error);
      alert('Failed to delete book: ' + (error.response?.data?.error || error.message));
    }
  };

  const openEditModal = (book) => {
    setSelectedBook(book);
    setEditBookForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      genre: book.genre,
      publisher: book.publisher || '',
      publicationYear: book.publicationYear || '',
      description: book.description || '',
      totalCopies: book.totalCopies,
      location: book.location || ''
    });
    setIsEditBookModalOpen(true);
  };

  const openDeleteModal = (book) => {
    setSelectedBook(book);
    setIsDeleteBookModalOpen(true);
  };

  // Chart data preparation
  const monthlyBorrowingsData = {
    labels: statistics.monthlyBorrowings.map(item => item.month),
    datasets: [{
      label: 'Monthly Borrowings',
      data: statistics.monthlyBorrowings.map(item => item.count),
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
        label: 'Borrowings',
        data: statistics.weeklyActivity.map(item => item.borrowings),
        backgroundColor: 'rgba(34, 197, 94, 0.6)',
        borderColor: 'rgba(34, 197, 94, 1)',
        borderWidth: 2,
        borderRadius: 4,
      },
      {
        label: 'Returns',
        data: statistics.weeklyActivity.map(item => item.returns),
        backgroundColor: 'rgba(239, 68, 68, 0.6)',
        borderColor: 'rgba(239, 68, 68, 1)',
        borderWidth: 2,
        borderRadius: 4,
      }
    ]
  };

  const genreDistributionData = {
    labels: statistics.genreDistribution.map(item => item.genre),
    datasets: [{
      data: statistics.genreDistribution.map(item => item.count),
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

  const fetchStatistics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/analytics/library-stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStatistics(response.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
      // Set default statistics if API fails
      setStatistics({
        monthlyBorrowings: [
          { month: 'Jan', count: 45 },
          { month: 'Feb', count: 52 },
          { month: 'Mar', count: 38 },
          { month: 'Apr', count: 61 },
          { month: 'May', count: 49 },
          { month: 'Jun', count: 55 }
        ],
        weeklyActivity: [
          { day: 'Mon', borrowings: 12, returns: 8 },
          { day: 'Tue', borrowings: 15, returns: 10 },
          { day: 'Wed', borrowings: 8, returns: 12 },
          { day: 'Thu', borrowings: 18, returns: 9 },
          { day: 'Fri', borrowings: 22, returns: 15 },
          { day: 'Sat', borrowings: 5, returns: 3 },
          { day: 'Sun', borrowings: 2, returns: 1 }
        ],
        popularBooks: books.slice(0, 5).map(book => ({
          title: book.title,
          author: book.author,
          borrowCount: Math.floor(Math.random() * 20) + 1
        })),
        genreDistribution: [
          { genre: 'Fiction', count: 25 },
          { genre: 'Non-Fiction', count: 18 },
          { genre: 'Science', count: 15 },
          { genre: 'History', count: 12 },
          { genre: 'Other', count: 8 }
        ],
        overdueStats: {
          total: borrowings.filter(b => b.status === 'overdue').length,
          thisWeek: Math.floor(Math.random() * 5),
          thisMonth: Math.floor(Math.random() * 15)
        }
      });
    }
  };

  const handleBorrowBook = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/borrowings/borrow', borrowForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh data
      const [booksRes, borrowingsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/books/admin', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:5000/api/borrowings/admin', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      setBooks(booksRes.data);
      setBorrowings(borrowingsRes.data);

      setIsBorrowModalOpen(false);
      setBorrowForm({ studentId: '', bookId: '', dueDate: '', notes: '' });
    } catch (error) {
      console.error('Error borrowing book:', error);
      alert('Failed to borrow book: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleReturnBook = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/borrowings/return/${selectedBorrowing._id}`, returnForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh data
      const [booksRes, borrowingsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/books/admin', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:5000/api/borrowings/admin', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      setBooks(booksRes.data);
      setBorrowings(borrowingsRes.data);

      setIsReturnModalOpen(false);
      setSelectedBorrowing(null);
      setReturnForm({ notes: '', fine: 0 });
    } catch (error) {
      console.error('Error returning book:', error);
      alert('Failed to return book: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleClassChange = async (classLevel) => {
    setSelectedClass(classLevel);
    setBorrowForm({ ...borrowForm, studentId: '' }); // Reset student selection

    if (classLevel) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(`http://localhost:5000/api/students?class=${classLevel}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setClassStudents(response.data);
      } catch (error) {
        console.error('Error fetching students:', error);
        setClassStudents([]);
      }
    } else {
      setClassStudents([]);
    }
  };

  // Filtered students for librarian view
  const filteredStudents = students.filter(student => {
    // Search filter
    if (studentSearchTerm && !student.name.toLowerCase().includes(studentSearchTerm.toLowerCase()) &&
        !student.studentId?.toLowerCase().includes(studentSearchTerm.toLowerCase())) {
      return false;
    }
    // Class filter
    if (studentClassFilter && student.class !== studentClassFilter) return false;
    // Section filter
    if (studentSectionFilter && student.section !== studentSectionFilter) return false;
    return true;
  });

  // Filtered borrowings for librarian view
  const filteredBorrowings = borrowings.filter(borrowing => {
    // Search filter (student name, student ID, or book title)
    if (borrowingSearchTerm) {
      const searchLower = borrowingSearchTerm.toLowerCase();
      const matchesStudent = borrowing.student?.name?.toLowerCase().includes(searchLower) ||
                           borrowing.student?.studentId?.toLowerCase().includes(searchLower);
      const matchesBook = borrowing.book?.title?.toLowerCase().includes(searchLower) ||
                         borrowing.book?.author?.toLowerCase().includes(searchLower);
      if (!matchesStudent && !matchesBook) {
        return false;
      }
    }
    // Status filter
    if (borrowingStatusFilter && borrowing.status !== borrowingStatusFilter) return false;
    // Book filter
    if (borrowingBookFilter && borrowing.book?._id !== borrowingBookFilter) return false;
    return true;
  });

  // Filtered books for librarian view
  const filteredBooks = books.filter(book => {
    // Search filter (book title or author)
    if (bookSearchTerm) {
      const searchLower = bookSearchTerm.toLowerCase();
      const matchesTitle = book.title?.toLowerCase().includes(searchLower);
      const matchesAuthor = book.author?.toLowerCase().includes(searchLower);
      const matchesISBN = book.isbn?.toLowerCase().includes(searchLower);
      if (!matchesTitle && !matchesAuthor && !matchesISBN) {
        return false;
      }
    }
    // Genre filter
    if (bookGenreFilter && book.genre !== bookGenreFilter) return false;
    // Availability filter
    if (bookAvailabilityFilter) {
      if (bookAvailabilityFilter === 'available' && book.availableCopies <= 0) return false;
      if (bookAvailabilityFilter === 'unavailable' && book.availableCopies > 0) return false;
    }
    return true;
  });

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div className="space-y-8">
            {/* Welcome Section */}
            <div className="bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <div className="relative z-10">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <span className="text-3xl">📚</span>
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold mb-2">Hello, {user.name}!</h2>
                    <p className="text-green-100 text-lg">Welcome to your librarian dashboard</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
                  <p className="text-white/90 italic text-lg font-medium">
                    "The more that you read, the more things you will know."
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">⚡</span>
                </div>
                <h2 className="text-xl font-bold text-gray-800">Quick Actions</h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <button
                  onClick={() => setIsBookModalOpen(true)}
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white p-4 rounded-2xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                >
                  <div className="text-center">
                    <span className="text-2xl block mb-2">📚</span>
                    <span className="text-sm font-medium">Add Book</span>
                  </div>
                </button>
                <button
                  onClick={() => setIsBorrowModalOpen(true)}
                  className="bg-gradient-to-r from-green-500 to-emerald-500 text-white p-4 rounded-2xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                >
                  <div className="text-center">
                    <span className="text-2xl block mb-2">📖</span>
                    <span className="text-sm font-medium">Issue Book</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveSection('books')}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white p-4 rounded-2xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                >
                  <div className="text-center">
                    <span className="text-2xl block mb-2">🔍</span>
                    <span className="text-sm font-medium">Manage Books</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveSection('borrowings')}
                  className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-4 rounded-2xl hover:from-orange-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                >
                  <div className="text-center">
                    <span className="text-2xl block mb-2">📋</span>
                    <span className="text-sm font-medium">View Records</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Library Health Indicators */}
            <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">🏥</span>
                </div>
                <h2 className="text-xl font-bold text-gray-800">Library Health</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-green-700 font-medium text-sm">Collection Status</span>
                    <span className="text-green-600 text-lg">✅</span>
                  </div>
                  <p className="text-green-800 text-sm">Well-maintained collection</p>
                  <div className="w-full bg-green-200 rounded-full h-2 mt-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{width: '85%'}}></div>
                  </div>
                </div>
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-blue-700 font-medium text-sm">Borrowing Rate</span>
                    <span className="text-blue-600 text-lg">📈</span>
                  </div>
                  <p className="text-blue-800 text-sm">Active circulation</p>
                  <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{width: '72%'}}></div>
                  </div>
                </div>
                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-4 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-yellow-700 font-medium text-sm">Return Rate</span>
                    <span className="text-yellow-600 text-lg">⏰</span>
                  </div>
                  <p className="text-yellow-800 text-sm">Monitor overdue books</p>
                  <div className="w-full bg-yellow-200 rounded-full h-2 mt-2">
                    <div className="bg-yellow-500 h-2 rounded-full" style={{width: '68%'}}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Upcoming Due Dates */}
            <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📅</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Due This Week</h2>
                  <p className="text-gray-600 text-sm">Books due for return</p>
                </div>
              </div>
              <div className="space-y-3">
                {borrowings
                  .filter(b => b.status === 'borrowed' && new Date(b.dueDate) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000))
                  .slice(0, 5)
                  .map(borrowing => (
                    <div key={borrowing._id} className="bg-gradient-to-r from-red-50 to-pink-50 p-4 rounded-2xl border border-red-100">
                      <div className="flex justify-between items-center">
                        <div className="flex-1">
                          <h4 className="font-bold text-gray-800 text-sm">{borrowing.book?.title}</h4>
                          <p className="text-gray-600 text-xs">{borrowing.student?.name} • Due: {new Date(borrowing.dueDate).toLocaleDateString()}</p>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                          new Date(borrowing.dueDate) < new Date() ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {new Date(borrowing.dueDate) < new Date() ? 'Overdue' : 'Due Soon'}
                        </div>
                      </div>
                    </div>
                  ))}
                {borrowings.filter(b => b.status === 'borrowed' && new Date(b.dueDate) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)).length === 0 && (
                  <div className="text-center py-8">
                    <span className="text-4xl">✅</span>
                    <p className="text-gray-600 mt-2">No books due this week</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📚</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Total Books</h3>
                    <p className="text-3xl font-bold text-green-500 mt-1">{books.length}</p>
                  </div>
                </div>
              </div>

              <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📖</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Available Books</h3>
                    <p className="text-3xl font-bold text-blue-500 mt-1">
                      {books.filter(book => book.availableCopies > 0).length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📋</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Active Borrowings</h3>
                    <p className="text-3xl font-bold text-purple-500 mt-1">
                      {borrowings.filter(b => b.status === 'borrowed').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">⏰</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">Overdue Books</h3>
                    <p className="text-3xl font-bold text-orange-500 mt-1">
                      {borrowings.filter(b => b.status === 'overdue').length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Library Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Monthly Borrowings Chart */}
              <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📊</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Monthly Borrowings</h2>
                    <p className="text-gray-600 text-sm">Borrowing trends over the last 6 months</p>
                  </div>
                </div>
                <div className="h-64">
                  <Bar data={monthlyBorrowingsData} options={chartOptions} />
                </div>
              </div>

              {/* Weekly Activity Chart */}
              <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">📈</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Weekly Activity</h2>
                    <p className="text-gray-600 text-sm">Borrowings vs Returns this week</p>
                  </div>
                </div>
                <div className="h-64">
                  <Bar data={weeklyActivityData} options={chartOptions} />
                </div>
              </div>

              {/* Genre Distribution */}
              <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">🥧</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Genre Distribution</h2>
                    <p className="text-gray-600 text-sm">Books by genre in the library</p>
                  </div>
                </div>
                <div className="h-64 flex items-center justify-center">
                  <div className="w-64 h-64">
                    <Pie data={genreDistributionData} options={pieOptions} />
                  </div>
                </div>
              </div>

              {/* Overdue Statistics */}
              <div className="librarian-card bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center">
                    <span className="text-white text-lg">⏰</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Overdue Statistics</h2>
                    <p className="text-gray-600 text-sm">Overdue books tracking</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="bg-gradient-to-r from-red-50 to-pink-50 p-4 rounded-2xl">
                    <div className="flex justify-between items-center">
                      <span className="text-red-700 font-medium">Total Overdue</span>
                      <span className="text-2xl font-bold text-red-600">{statistics.overdueStats.total}</span>
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-orange-50 to-yellow-50 p-4 rounded-2xl">
                    <div className="flex justify-between items-center">
                      <span className="text-orange-700 font-medium">This Week</span>
                      <span className="text-2xl font-bold text-orange-600">{statistics.overdueStats.thisWeek}</span>
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-yellow-50 to-red-50 p-4 rounded-2xl">
                    <div className="flex justify-between items-center">
                      <span className="text-yellow-700 font-medium">This Month</span>
                      <span className="text-2xl font-bold text-yellow-600">{statistics.overdueStats.thisMonth}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Popular Books */}
            <div className="librarian-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">⭐</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Popular Books</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {statistics.popularBooks.map((book, index) => (
                  <div key={index} className="bg-gradient-to-r from-indigo-50 to-purple-50 p-4 rounded-2xl border border-indigo-100">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-sm font-bold">{index + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-gray-800 text-sm truncate">{book.title}</h4>
                        <p className="text-gray-600 text-xs truncate">by {book.author}</p>
                        <div className="flex items-center space-x-2 mt-2">
                          <span className="text-indigo-600 text-xs">📖</span>
                          <span className="text-indigo-700 font-medium text-sm">{book.borrowCount} borrows</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="librarian-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">🔔</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Recent Borrowings</h2>
              </div>
              <div className="space-y-4">
                {borrowings.slice(0, 5).map((borrowing, index) => (
                  <div key={borrowing._id} className="bg-gradient-to-r from-white to-gray-50/50 p-6 rounded-2xl border border-gray-100/50 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1" style={{ animationDelay: `${index * 100}ms` }}>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <span className="text-blue-600 text-sm">📖</span>
                          </div>
                          <h4 className="font-bold text-gray-800 text-lg">{borrowing.book?.title}</h4>
                        </div>
                        <p className="text-gray-600 text-sm leading-relaxed mb-4">
                          Borrowed by {borrowing.student?.name} ({borrowing.student?.studentId})
                        </p>
                        <div className="flex gap-2">
                          <span className={`inline-flex items-center px-3 py-1 text-xs rounded-full font-semibold ${
                            borrowing.status === 'borrowed' ? 'bg-blue-100 text-blue-800' :
                            borrowing.status === 'returned' ? 'bg-green-100 text-green-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {borrowing.status === 'borrowed' ? '📖 Borrowed' :
                             borrowing.status === 'returned' ? '✅ Returned' : '⏰ Overdue'}
                          </span>
                          <span className="inline-flex items-center px-3 py-1 text-xs rounded-full bg-gray-100 text-gray-800 font-semibold">
                            📅 Due: {new Date(borrowing.dueDate).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="text-right ml-4">
                        <span className="text-xs text-gray-500 font-medium">
                          {new Date(borrowing.createdAt).toLocaleDateString('en-US', {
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
      case 'books':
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
                      <span className="text-3xl">📚</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">Book Management</h2>
                      <p className="text-blue-100 text-lg">Manage library books and inventory</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-2">
                      <span className="text-white font-medium">
                        {filteredBooks.length} Books
                      </span>
                    </div>
                    <button
                      onClick={() => setIsBookModalOpen(true)}
                      className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                      <span className="flex items-center space-x-2">
                        <span>➕</span>
                        <span className="font-medium">Add Book</span>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-sm">🔍</span>
                </div>
                <h3 className="text-lg font-bold text-gray-800">Filter Books</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Search */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Search by Title, Author, or ISBN</label>
                  <input
                    type="text"
                    value={bookSearchTerm}
                    onChange={(e) => setBookSearchTerm(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    placeholder="Enter book title, author, or ISBN..."
                  />
                </div>

                {/* Genre Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Genre</label>
                  <select
                    value={bookGenreFilter}
                    onChange={(e) => setBookGenreFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Genres</option>
                    <option value="Fiction">Fiction</option>
                    <option value="Non-Fiction">Non-Fiction</option>
                    <option value="Science Fiction">Science Fiction</option>
                    <option value="Fantasy">Fantasy</option>
                    <option value="Mystery">Mystery</option>
                    <option value="Romance">Romance</option>
                    <option value="Biography">Biography</option>
                    <option value="History">History</option>
                    <option value="Science">Science</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Literature">Literature</option>
                    <option value="Art">Art</option>
                    <option value="Music">Music</option>
                    <option value="Sports">Sports</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Availability Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Availability</label>
                  <select
                    value={bookAvailabilityFilter}
                    onChange={(e) => setBookAvailabilityFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Books</option>
                    <option value="available">✅ Available Only</option>
                    <option value="unavailable">❌ Unavailable Only</option>
                  </select>
                </div>
              </div>

              {/* Clear Filters */}
              {(bookSearchTerm || bookGenreFilter || bookAvailabilityFilter) && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => {
                      setBookSearchTerm('');
                      setBookGenreFilter('');
                      setBookAvailabilityFilter('');
                    }}
                    className="px-4 py-2 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium text-sm"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            {/* Books List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBooks.map(book => (
                <div key={book._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                  <div className="text-center mb-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                      <span className="text-white text-2xl">📖</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">{book.title}</h3>
                    <p className="text-gray-600 text-sm mb-4">by {book.author}</p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-2xl">
                        <div className="text-blue-600 font-medium">Available</div>
                        <div className="text-blue-800">{book.availableCopies}/{book.totalCopies}</div>
                      </div>
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-2xl">
                        <div className="text-green-600 font-medium">Genre</div>
                        <div className="text-green-800">{book.genre}</div>
                      </div>
                      <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-3 rounded-2xl">
                        <div className="text-purple-600 font-medium">Location</div>
                        <div className="text-purple-800">{book.location || 'Not specified'}</div>
                      </div>
                    </div>

                    <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold w-full justify-center mb-4 ${
                      book.availableCopies > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {book.availableCopies > 0 ? '✅ Available' : '❌ Unavailable'}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-center space-x-3">
                      <button
                        onClick={() => openEditModal(book)}
                        className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => openDeleteModal(book)}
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
            {filteredBooks.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-6">
                  <span className="text-white text-3xl">📚</span>
                </div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Books Found</h3>
                <p className="text-gray-500">Try adjusting your search or filter criteria</p>
              </div>
            )}
          </div>
        );
      case 'borrowings':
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
                      <span className="text-3xl">📋</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">Borrowing Management</h2>
                      <p className="text-purple-100 text-lg">Track book loans and returns</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-2">
                      <span className="text-white font-medium">
                        {filteredBorrowings.length} Records
                      </span>
                    </div>
                    <button
                      onClick={() => setIsBorrowModalOpen(true)}
                      className="bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-2xl hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                      <span className="flex items-center space-x-2">
                        <span>📖</span>
                        <span className="font-medium">Issue Book</span>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-sm">🔍</span>
                </div>
                <h3 className="text-lg font-bold text-gray-800">Filter Borrowings</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Search */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Search by Student or Book</label>
                  <input
                    type="text"
                    value={borrowingSearchTerm}
                    onChange={(e) => setBorrowingSearchTerm(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    placeholder="Enter student name, ID, or book title..."
                  />
                </div>

                {/* Status Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Status</label>
                  <select
                    value={borrowingStatusFilter}
                    onChange={(e) => setBorrowingStatusFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Statuses</option>
                    <option value="borrowed">📖 Borrowed</option>
                    <option value="returned">✅ Returned</option>
                    <option value="overdue">⏰ Overdue</option>
                  </select>
                </div>

                {/* Book Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Book</label>
                  <select
                    value={borrowingBookFilter}
                    onChange={(e) => setBorrowingBookFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Books</option>
                    {books.map(book => (
                      <option key={book._id} value={book._id}>
                        📚 {book.title} by {book.author}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Clear Filters */}
              {(borrowingSearchTerm || borrowingStatusFilter || borrowingBookFilter) && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => {
                      setBorrowingSearchTerm('');
                      setBorrowingStatusFilter('');
                      setBorrowingBookFilter('');
                    }}
                    className="px-4 py-2 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium text-sm"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            {/* Borrowings List */}
            <div className="space-y-6">
              {filteredBorrowings.map(borrowing => (
                <div key={borrowing._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                  <div className="flex justify-between items-start mb-4">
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
                          <span className="text-blue-500">👨‍🎓</span>
                          <span className="text-gray-700 font-medium">
                            {borrowing.student?.name} ({borrowing.student?.studentId})
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-green-500">📅</span>
                          <span className="text-gray-700 font-medium">
                            Due: {new Date(borrowing.dueDate).toLocaleDateString()}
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
                        {borrowing.status === 'borrowed' ? '📖 Borrowed' :
                         borrowing.status === 'returned' ? '✅ Returned' : '⏰ Overdue'}
                      </div>

                      {borrowing.status === 'borrowed' && (
                        <button
                          onClick={() => {
                            setSelectedBorrowing(borrowing);
                            setIsReturnModalOpen(true);
                          }}
                          className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium text-sm"
                        >
                          Return Book
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* No Results */}
            {filteredBorrowings.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-6">
                  <span className="text-white text-3xl">📋</span>
                </div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Borrowings Found</h3>
                <p className="text-gray-500">Try adjusting your search or filter criteria</p>
              </div>
            )}
          </div>
        );
      case 'students':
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
                      <span className="text-3xl">👨‍🎓</span>
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold mb-2">Student Information</h2>
                      <p className="text-green-100 text-lg">View student details for book borrowing</p>
                    </div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-2">
                    <span className="text-white font-medium">
                      {filteredStudents.length} Students
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-teal-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-sm">🔍</span>
                </div>
                <h3 className="text-lg font-bold text-gray-800">Filter Students</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Search */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Search by Name or ID</label>
                  <input
                    type="text"
                    value={studentSearchTerm}
                    onChange={(e) => setStudentSearchTerm(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    placeholder="Enter student name or ID..."
                  />
                </div>

                {/* Class Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Class</label>
                  <select
                    value={studentClassFilter}
                    onChange={(e) => setStudentClassFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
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

                {/* Section Filter */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Filter by Section</label>
                  <select
                    value={studentSectionFilter}
                    onChange={(e) => setStudentSectionFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                  >
                    <option value="">All Sections</option>
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                  </select>
                </div>
              </div>

              {/* Clear Filters */}
              {(studentSearchTerm || studentClassFilter || studentSectionFilter) && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => {
                      setStudentSearchTerm('');
                      setStudentClassFilter('');
                      setStudentSectionFilter('');
                    }}
                    className="px-4 py-2 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium text-sm"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            {/* Students List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredStudents.map(student => (
                <div key={student._id} className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                  <div className="text-center mb-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-teal-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                      <span className="text-white text-2xl">👨‍🎓</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">{student.name}</h3>
                    <p className="text-gray-600 text-sm mb-4">ID: {student.studentId}</p>

                    <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-2xl">
                        <div className="text-blue-600 font-medium">Class</div>
                        <div className="text-blue-800">{student.class}</div>
                      </div>
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-2xl">
                        <div className="text-green-600 font-medium">Roll No</div>
                        <div className="text-green-800">{student.rollNumber || 'N/A'}</div>
                      </div>
                    </div>

                    {/* Section Badge */}
                    <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 mb-3">
                      Section {student.section || 'A'}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* No Results */}
            {filteredStudents.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-6">
                  <span className="text-white text-3xl">👨‍🎓</span>
                </div>
                <h3 className="text-xl font-bold text-gray-600 mb-2">No Students Found</h3>
                <p className="text-gray-500">Try adjusting your search or filter criteria</p>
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

  if (!user || !user.role || user.role.toLowerCase() !== 'librarian') {
    console.log('Access denied - user:', user);
    return <div className="text-center mt-10">Access denied. Please log in as a librarian.</div>;
  }

  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="floating-bg-1 absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-green-400/20 to-teal-400/20 rounded-full blur-3xl"></div>
        <div className="floating-bg-2 absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-blue-400/20 rounded-full blur-3xl"></div>
        <div className="floating-bg-3 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-green-400/10 rounded-full blur-3xl"></div>
        <div className="floating-bg-4 absolute top-1/4 right-1/4 w-48 h-48 bg-gradient-to-br from-purple-400/15 to-pink-400/15 rounded-full blur-2xl"></div>
        <div className="floating-bg-5 absolute bottom-1/4 left-1/4 w-56 h-56 bg-gradient-to-br from-indigo-400/10 to-blue-400/10 rounded-full blur-3xl"></div>
      </div>

      {/* Sidebar */}
      <div className="w-80 bg-white/95 backdrop-blur-xl shadow-2xl min-h-screen border-r border-white/20 relative z-10 lg:block hidden">
        {/* Profile Section */}
        <div className="p-8 border-b border-gray-100/50">
          <div className="text-center">
            <div className="relative inline-block mb-6">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center shadow-xl overflow-hidden ring-4 ring-white/50">
                <span className="text-3xl text-white">📚</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-lg"></div>
            </div>
            <h3 className="font-bold text-xl text-gray-800 mb-1">{user.name}</h3>
            <p className="text-green-600 font-medium mb-2">Librarian</p>
            <div className="bg-gray-50/80 rounded-xl p-3">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-800">Code:</span> {user.librarianCode}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-6">
          <nav className="space-y-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: '📊' },
              { id: 'books', label: 'Books', icon: '📚' },
              { id: 'borrowings', label: 'Borrowings', icon: '📋' },
              { id: 'students', label: 'Students', icon: '👨‍🎓' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`librarian-menu-item w-full text-left px-5 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] group ${
                  activeSection === item.id
                    ? 'bg-gradient-to-r from-green-500 to-teal-600 text-white shadow-xl shadow-green-500/25'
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
                className="librarian-menu-item w-full text-left px-5 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] hover:bg-red-50 hover:shadow-lg text-red-600 font-medium"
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
                <h1 className="text-lg font-bold text-gray-800">Librarian Portal</h1>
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

      {/* Add Book Modal */}
      {isBookModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📚</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Add New Book</h3>
                    <p className="text-gray-600 text-sm">Expand your library collection</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsBookModalOpen(false);
                    setBookForm({
                      title: '',
                      author: '',
                      isbn: '',
                      genre: '',
                      publisher: '',
                      publicationYear: '',
                      description: '',
                      totalCopies: 1,
                      location: ''
                    });
                  }}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddBook} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Title */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                      Title *
                    </label>
                    <input
                      type="text"
                      value={bookForm.title}
                      onChange={(e) => setBookForm({...bookForm, title: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Enter book title"
                      required
                    />
                  </div>

                  {/* Author */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                      Author *
                    </label>
                    <input
                      type="text"
                      value={bookForm.author}
                      onChange={(e) => setBookForm({...bookForm, author: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Enter author name"
                      required
                    />
                  </div>

                  {/* ISBN */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                      ISBN *
                    </label>
                    <input
                      type="text"
                      value={bookForm.isbn}
                      onChange={(e) => setBookForm({...bookForm, isbn: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="978-0-123456-78-9"
                      required
                    />
                  </div>

                  {/* Genre */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Genre *
                    </label>
                    <select
                      value={bookForm.genre}
                      onChange={(e) => setBookForm({...bookForm, genre: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="">Select genre</option>
                      <option value="Fiction">Fiction</option>
                      <option value="Non-Fiction">Non-Fiction</option>
                      <option value="Science Fiction">Science Fiction</option>
                      <option value="Fantasy">Fantasy</option>
                      <option value="Mystery">Mystery</option>
                      <option value="Romance">Romance</option>
                      <option value="Biography">Biography</option>
                      <option value="History">History</option>
                      <option value="Science">Science</option>
                      <option value="Mathematics">Mathematics</option>
                      <option value="Literature">Literature</option>
                      <option value="Art">Art</option>
                      <option value="Music">Music</option>
                      <option value="Sports">Sports</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Publisher */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                      Publisher
                    </label>
                    <input
                      type="text"
                      value={bookForm.publisher}
                      onChange={(e) => setBookForm({...bookForm, publisher: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Publisher name"
                    />
                  </div>

                  {/* Publication Year */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      Publication Year
                    </label>
                    <input
                      type="number"
                      value={bookForm.publicationYear}
                      onChange={(e) => setBookForm({...bookForm, publicationYear: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="2024"
                      min="1000"
                      max={new Date().getFullYear()}
                    />
                  </div>

                  {/* Total Copies */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-pink-500 rounded-full mr-2"></span>
                      Total Copies *
                    </label>
                    <input
                      type="number"
                      value={bookForm.totalCopies}
                      onChange={(e) => setBookForm({...bookForm, totalCopies: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min="1"
                      required
                    />
                  </div>

                  {/* Location */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-teal-500 rounded-full mr-2"></span>
                      Location
                    </label>
                    <input
                      type="text"
                      value={bookForm.location}
                      onChange={(e) => setBookForm({...bookForm, location: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Shelf A1, Room 101, etc."
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Description
                  </label>
                  <textarea
                    value={bookForm.description}
                    onChange={(e) => setBookForm({...bookForm, description: e.target.value})}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Brief description of the book..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsBookModalOpen(false);
                      setBookForm({
                        title: '',
                        author: '',
                        isbn: '',
                        genre: '',
                        publisher: '',
                        publicationYear: '',
                        description: '',
                        totalCopies: 1,
                        location: ''
                      });
                    }}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    📚 Add Book
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Book Modal */}
      {isEditBookModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">✏️</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Edit Book</h3>
                    <p className="text-gray-600 text-sm">Update book information</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsEditBookModalOpen(false);
                    setSelectedBook(null);
                    setEditBookForm({
                      title: '',
                      author: '',
                      isbn: '',
                      genre: '',
                      publisher: '',
                      publicationYear: '',
                      description: '',
                      totalCopies: 1,
                      location: ''
                    });
                  }}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleEditBook} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Title */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                      Title *
                    </label>
                    <input
                      type="text"
                      value={editBookForm.title}
                      onChange={(e) => setEditBookForm({...editBookForm, title: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Enter book title"
                      required
                    />
                  </div>

                  {/* Author */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                      Author *
                    </label>
                    <input
                      type="text"
                      value={editBookForm.author}
                      onChange={(e) => setEditBookForm({...editBookForm, author: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Enter author name"
                      required
                    />
                  </div>

                  {/* ISBN */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                      ISBN *
                    </label>
                    <input
                      type="text"
                      value={editBookForm.isbn}
                      onChange={(e) => setEditBookForm({...editBookForm, isbn: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="978-0-123456-78-9"
                      required
                    />
                  </div>

                  {/* Genre */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Genre *
                    </label>
                    <select
                      value={editBookForm.genre}
                      onChange={(e) => setEditBookForm({...editBookForm, genre: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      required
                    >
                      <option value="">Select genre</option>
                      <option value="Fiction">Fiction</option>
                      <option value="Non-Fiction">Non-Fiction</option>
                      <option value="Science Fiction">Science Fiction</option>
                      <option value="Fantasy">Fantasy</option>
                      <option value="Mystery">Mystery</option>
                      <option value="Romance">Romance</option>
                      <option value="Biography">Biography</option>
                      <option value="History">History</option>
                      <option value="Science">Science</option>
                      <option value="Mathematics">Mathematics</option>
                      <option value="Literature">Literature</option>
                      <option value="Art">Art</option>
                      <option value="Music">Music</option>
                      <option value="Sports">Sports</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Publisher */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                      Publisher
                    </label>
                    <input
                      type="text"
                      value={editBookForm.publisher}
                      onChange={(e) => setEditBookForm({...editBookForm, publisher: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Publisher name"
                    />
                  </div>

                  {/* Publication Year */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
                      Publication Year
                    </label>
                    <input
                      type="number"
                      value={editBookForm.publicationYear}
                      onChange={(e) => setEditBookForm({...editBookForm, publicationYear: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="2024"
                      min="1000"
                      max={new Date().getFullYear()}
                    />
                  </div>

                  {/* Total Copies */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-pink-500 rounded-full mr-2"></span>
                      Total Copies *
                    </label>
                    <input
                      type="number"
                      value={editBookForm.totalCopies}
                      onChange={(e) => setEditBookForm({...editBookForm, totalCopies: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      min="1"
                      required
                    />
                  </div>

                  {/* Location */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-teal-500 rounded-full mr-2"></span>
                      Location
                    </label>
                    <input
                      type="text"
                      value={editBookForm.location}
                      onChange={(e) => setEditBookForm({...editBookForm, location: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="Shelf A1, Room 101, etc."
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Description
                  </label>
                  <textarea
                    value={editBookForm.description}
                    onChange={(e) => setEditBookForm({...editBookForm, description: e.target.value})}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Brief description of the book..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditBookModalOpen(false);
                      setSelectedBook(null);
                      setEditBookForm({
                        title: '',
                        author: '',
                        isbn: '',
                        genre: '',
                        publisher: '',
                        publicationYear: '',
                        description: '',
                        totalCopies: 1,
                        location: ''
                      });
                    }}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    ✏️ Update Book
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Book Modal */}
      {isDeleteBookModalOpen && selectedBook && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-md w-full border border-white/20">
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-4">
                  <span className="text-white text-3xl">⚠️</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">Delete Book</h3>
                <p className="text-gray-600">Are you sure you want to delete this book?</p>
              </div>

              <div className="bg-red-50 p-4 rounded-2xl mb-6">
                <h4 className="font-semibold text-red-800 mb-2">Book Details</h4>
                <div className="text-sm text-red-700 space-y-1">
                  <p><strong>Title:</strong> {selectedBook.title}</p>
                  <p><strong>Author:</strong> {selectedBook.author}</p>
                  <p><strong>ISBN:</strong> {selectedBook.isbn}</p>
                  <p><strong>Available Copies:</strong> {selectedBook.availableCopies}/{selectedBook.totalCopies}</p>
                </div>
              </div>

              <div className="bg-yellow-50 p-4 rounded-2xl mb-6">
                <div className="flex items-center space-x-2">
                  <span className="text-yellow-600">⚠️</span>
                  <p className="text-yellow-800 text-sm font-medium">
                    This action cannot be undone. All borrowing records for this book will be affected.
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => {
                    setIsDeleteBookModalOpen(false);
                    setSelectedBook(null);
                  }}
                  className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteBook}
                  className="px-6 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                >
                  🗑️ Delete Book
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Borrow Book Modal */}
      {isBorrowModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto border border-white/20">
            <div className="p-8">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">📖</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">Issue Book</h3>
                    <p className="text-gray-600 text-sm">Lend a book to a student</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsBorrowModalOpen(false);
                    setSelectedClass('');
                    setClassStudents([]);
                    setBorrowForm({ studentId: '', bookId: '', dueDate: '', notes: '' });
                  }}
                  className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleBorrowBook} className="space-y-6">
                {/* Class Selection */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                    Select Class *
                  </label>
                  <select
                    value={selectedClass}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    required
                  >
                    <option value="">Choose a class first</option>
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

                {/* Student Selection */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                    Select Student *
                  </label>
                  <select
                    value={borrowForm.studentId}
                    onChange={(e) => setBorrowForm({...borrowForm, studentId: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    required
                    disabled={!selectedClass}
                  >
                    <option value="">
                      {selectedClass ? 'Choose a student' : 'Select class first'}
                    </option>
                    {classStudents.map(student => (
                      <option key={student._id} value={student._id}>
                        {student.name} - {student.studentId} (Roll: {student.rollNumber})
                      </option>
                    ))}
                  </select>
                  {selectedClass && classStudents.length === 0 && (
                    <p className="text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
                      No students found in this class
                    </p>
                  )}
                </div>

                {/* Book Selection */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                    Select Book *
                  </label>
                  <select
                    value={borrowForm.bookId}
                    onChange={(e) => setBorrowForm({...borrowForm, bookId: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    required
                  >
                    <option value="">Choose a book</option>
                    {books.filter(book => book.availableCopies > 0).map(book => (
                      <option key={book._id} value={book._id}>
                        📚 {book.title} by {book.author} ({book.availableCopies} available)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Due Date */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                    Due Date *
                  </label>
                  <input
                    type="date"
                    value={borrowForm.dueDate}
                    onChange={(e) => setBorrowForm({...borrowForm, dueDate: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2"></span>
                    Notes (Optional)
                  </label>
                  <textarea
                    value={borrowForm.notes}
                    onChange={(e) => setBorrowForm({...borrowForm, notes: e.target.value})}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                    placeholder="Add any special notes or conditions..."
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsBorrowModalOpen(false);
                      setSelectedClass('');
                      setClassStudents([]);
                      setBorrowForm({ studentId: '', bookId: '', dueDate: '', notes: '' });
                    }}
                    className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold"
                  >
                    📖 Issue Book
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Return Book Modal */}
      {isReturnModalOpen && selectedBorrowing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">Return Book</h3>
                <button
                  onClick={() => {
                    setIsReturnModalOpen(false);
                    setSelectedBorrowing(null);
                  }}
                  className="text-gray-500 hover:text-gray-700 text-xl"
                >
                  ×
                </button>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg mb-6">
                <h4 className="font-semibold text-blue-800 mb-2">Book Details</h4>
                <div className="text-sm text-blue-700 space-y-1">
                  <p><strong>Title:</strong> {selectedBorrowing.book?.title}</p>
                  <p><strong>Author:</strong> {selectedBorrowing.book?.author}</p>
                  <p><strong>Student:</strong> {selectedBorrowing.student?.name} ({selectedBorrowing.student?.studentId})</p>
                  <p><strong>Borrowed:</strong> {new Date(selectedBorrowing.borrowDate).toLocaleDateString()}</p>
                  <p><strong>Due:</strong> {new Date(selectedBorrowing.dueDate).toLocaleDateString()}</p>
                </div>
              </div>

              <form onSubmit={handleReturnBook} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fine (if any)</label>
                  <input
                    type="number"
                    value={returnForm.fine}
                    onChange={(e) => setReturnForm({...returnForm, fine: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Return Notes</label>
                  <textarea
                    value={returnForm.notes}
                    onChange={(e) => setReturnForm({...returnForm, notes: e.target.value})}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Optional notes about the return"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsReturnModalOpen(false);
                      setSelectedBorrowing(null);
                    }}
                    className="px-6 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Return Book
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

export default LibrarianPortal;