import { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContextValue';
import RoleSelectionModal from './RoleSelectionModal';
import axios from 'axios';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import { Carousel } from 'react-responsive-carousel';
import { motion } from 'framer-motion';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import '../styles/HomePage.css';
import VirtualTour from './VirtualTour';
import TestimonialsCarousel from './TestimonialsCarousel';
import GamifiedLearning from './GamifiedLearning';

gsap.registerPlugin(ScrollTrigger);

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [notices, setNotices] = useState([]);
  const [news, setNews] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [heroSliders, setHeroSliders] = useState([]);
  const [carousels, setCarousels] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noticeFilter, setNoticeFilter] = useState('all_home');
  const [noticePage, setNoticePage] = useState(0);
  const noticesPerPage = 5;

  // Constants for filter options - using Object.freeze for immutability
  const NOTICE_FILTERS = Object.freeze({
    ALL_HOME: 'all_home', // For home page: academic, general, admin only
    ACADEMIC: 'academic',
    GENERAL: 'general',
    ADMIN: 'admin'
  });

  // Handler for notice filter changes with error handling
  const handleNoticeFilterChange = useCallback((filter) => {
    try {
      if (!Object.values(NOTICE_FILTERS).includes(filter)) {
        console.warn(`Invalid notice filter: ${filter}`);
        return;
      }
      setNoticeFilter(filter);
      setNoticePage(0); // Reset to first page when filter changes
    } catch (error) {
      console.error('Error changing notice filter:', error);
    }
  }, []);

  // Memoized filtered notices for performance
  const filteredNotices = useMemo(() => {
    if (!notices || notices.length === 0) return [];
    return notices.filter(notice => {
      if (noticeFilter === NOTICE_FILTERS.ALL_HOME) {
        // For home page, show only academic, general, and admin notices
        return ['academic', 'general', 'admin'].includes(notice.type);
      }
      return notice.type === noticeFilter;
    });
  }, [notices, noticeFilter, NOTICE_FILTERS.ALL_HOME]);

  // Memoized pagination calculations
  const paginationData = useMemo(() => {
    const totalPages = Math.ceil(filteredNotices.length / noticesPerPage);
    const startIndex = noticePage * noticesPerPage;
    const endIndex = startIndex + noticesPerPage;
    const currentNotices = filteredNotices.slice(startIndex, endIndex);

    return {
      totalPages,
      startIndex,
      endIndex,
      currentNotices
    };
  }, [filteredNotices, noticePage, noticesPerPage]);

  console.log('Dashboard render - user:', user); // Debug log

  // Sort teachers by rank priority
  const sortTeachersByRank = (teachers) => {
    const rankOrder = {
      'Principal': 1,
      'Vice Principal': 2,
      'Senior Teacher': 3,
      'Associate Teacher': 4,
      'Assistant Teacher': 5
    };

    return teachers.sort((a, b) => {
      const rankA = rankOrder[a.rank] || 99;
      const rankB = rankOrder[b.rank] || 99;
      return rankA - rankB;
    });
  };

  // Fetch notices, news, teachers, hero sliders, carousels, and events for all users (public content)
  useEffect(() => {
    const fetchContent = async () => {
      try {
        const [noticesRes, newsRes, teachersRes, heroSlidersRes, carouselsRes, eventsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/notices'),
          axios.get('http://localhost:5000/api/news'),
          axios.get('http://localhost:5000/api/teachers'),
          axios.get('http://localhost:5000/api/hero-sliders'),
          axios.get('http://localhost:5000/api/carousels'),
          axios.get('http://localhost:5000/api/events/public')
        ]);
        setNotices(noticesRes.data);
        setNews(newsRes.data.filter(item => item.published));
        setTeachers(sortTeachersByRank(teachersRes.data));
        setHeroSliders(heroSlidersRes.data);
        setCarousels(carouselsRes.data);
        setEvents(eventsRes.data.filter(event => event.isActive));
      } catch (error) {
        console.error('Failed to fetch content:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, []);

  // GSAP animations - only for public dashboard (unauthenticated users)
  useEffect(() => {
    // Only run animations after loading is complete and for unauthenticated users
    if (loading || user) return;

    const initAnimations = () => {
      try {
        // Check if GSAP and ScrollTrigger are available
        if (!gsap || !ScrollTrigger) {
          console.warn('GSAP or ScrollTrigger not loaded, skipping animations');
          // Fallback: ensure elements are visible
          const animatedElements = document.querySelectorAll('.hero-slide, .bento-card, .news-card, .carousel-section, .teacher-card, .about-card, .event-card');
          animatedElements.forEach(el => {
            el.style.opacity = '1';
            el.style.transform = 'none';
          });
          return;
        }

        // Detect Firefox for browser-specific handling
        const isFirefox = navigator.userAgent.toLowerCase().indexOf('firefox') > -1;

        // Create a timeline for better control
        const tl = gsap.timeline();

        // Hero section animation - simplified for Firefox compatibility
        tl.from('.hero-slide', {
          opacity: 0,
          y: isFirefox ? 30 : 50, // Reduced movement for Firefox
          duration: isFirefox ? 1.2 : 1, // Slightly longer duration for Firefox
          stagger: isFirefox ? 0.2 : 0.3, // Reduced stagger for Firefox
          ease: 'power2.out'
        });

        // Bento cards animation with ScrollTrigger - more conservative settings
        gsap.from('.bento-card', {
          opacity: 0,
          y: isFirefox ? 20 : 30, // Reduced movement for Firefox
          duration: isFirefox ? 1 : 0.8, // Longer duration for Firefox
          stagger: isFirefox ? 0.1 : 0.2, // Reduced stagger for Firefox
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.bento-card',
            start: isFirefox ? 'top 75%' : 'top 80%', // Earlier trigger for Firefox
            end: 'bottom 20%',
            toggleActions: 'play none none reverse',
            markers: false, // Disable markers for production
            fastScrollEnd: true // Better performance
          }
        });

        // News cards animation with ScrollTrigger - simplified for Firefox
        gsap.from('.news-card', {
          opacity: 0,
          y: isFirefox ? 20 : 30, // Use y instead of scale for Firefox
          duration: isFirefox ? 0.8 : 0.6, // Longer duration for Firefox
          stagger: isFirefox ? 0.05 : 0.1, // Reduced stagger for Firefox
          ease: 'power2.out', // Changed from back.out for Firefox compatibility
          scrollTrigger: {
            trigger: '.news-card',
            start: isFirefox ? 'top 80%' : 'top 85%', // Earlier trigger for Firefox
            end: 'bottom 20%',
            toggleActions: 'play none none reverse',
            markers: false,
            fastScrollEnd: true
          }
        });

        // Carousel animation with ScrollTrigger - simplified
        gsap.from('.carousel-section', {
          opacity: 0,
          x: isFirefox ? -30 : -50, // Reduced movement for Firefox
          duration: isFirefox ? 1.2 : 1, // Longer duration for Firefox
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.carousel-section',
            start: isFirefox ? 'top 75%' : 'top 80%', // Earlier trigger for Firefox
            end: 'bottom 20%',
            toggleActions: 'play none none reverse',
            markers: false,
            fastScrollEnd: true
          }
        });

        // Teachers section animation with ScrollTrigger - simplified
        gsap.from('.teacher-card', {
          opacity: 0,
          y: isFirefox ? 25 : 40, // Reduced movement for Firefox
          duration: isFirefox ? 1 : 0.8, // Longer duration for Firefox
          stagger: isFirefox ? 0.1 : 0.15, // Reduced stagger for Firefox
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.teacher-card',
            start: isFirefox ? 'top 75%' : 'top 80%', // Earlier trigger for Firefox
            end: 'bottom 20%',
            toggleActions: 'play none none reverse',
            markers: false,
            fastScrollEnd: true
          }
        });

        // About section animation with ScrollTrigger - new
        gsap.from('.about-card', {
          opacity: 0,
          y: isFirefox ? 20 : 30, // Reduced movement for Firefox
          duration: isFirefox ? 1 : 0.8, // Longer duration for Firefox
          stagger: isFirefox ? 0.1 : 0.2, // Reduced stagger for Firefox
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.about-card',
            start: isFirefox ? 'top 75%' : 'top 80%', // Earlier trigger for Firefox
            end: 'bottom 20%',
            toggleActions: 'play none none reverse',
            markers: false,
            fastScrollEnd: true
          }
        });

        // Events section animation with ScrollTrigger - new
        gsap.from('.event-card', {
          opacity: 0,
          y: isFirefox ? 20 : 30, // Reduced movement for Firefox
          duration: isFirefox ? 1 : 0.8, // Longer duration for Firefox
          stagger: isFirefox ? 0.1 : 0.2, // Reduced stagger for Firefox
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.event-card',
            start: isFirefox ? 'top 75%' : 'top 80%', // Earlier trigger for Firefox
            end: 'bottom 20%',
            toggleActions: 'play none none reverse',
            markers: false,
            fastScrollEnd: true
          }
        });


        // Firefox-specific additional setup
        if (isFirefox) {
          // Force reflow to ensure animations work properly in Firefox
          document.body.offsetHeight;
        }

      } catch (error) {
        console.warn('GSAP animation initialization failed:', error);
        // Fallback: ensure elements are visible even if animations fail
        const animatedElements = document.querySelectorAll('.hero-slide, .bento-card, .news-card, .carousel-section, .teacher-card, .about-card, .event-card');
        animatedElements.forEach(el => {
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
      }
    };

    // Initialize animations after DOM is ready - longer delay for Firefox
    const isFirefox = navigator.userAgent.toLowerCase().indexOf('firefox') > -1;
    const delay = isFirefox ? 1000 : 600; // Longer delay to ensure GSAP is loaded
    const timer = setTimeout(initAnimations, delay);

    return () => {
      clearTimeout(timer);
      // Kill all ScrollTrigger instances on cleanup
      try {
        if (ScrollTrigger) {
          ScrollTrigger.getAll().forEach(trigger => trigger.kill());
        }
      } catch (error) {
        console.warn('Error cleaning up ScrollTrigger:', error);
      }
    };
  }, [loading, user]);

  // Redirect authenticated users to their role-specific dashboard
  useEffect(() => {
    if (user?.role === 'teacher') {
      console.log('Redirecting teacher to /teacher');
      navigate('/teacher');
    } else if (user?.role === 'student') {
      console.log('Redirecting student to /student');
      navigate('/student');
    }
    // Admin users login through /admin-login route, so no redirect here
  }, [user, navigate]);

  if (user?.role === 'teacher') {
    return (
      <div className="min-h-screen bg-gray-100">
        {/* Top Navigation */}
        <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Teacher Dashboard</h1>
          <div>
            <span className="mr-4">Welcome, {user.name} (Teacher)</span>
            <button onClick={() => {
              logout();
              navigate('/');
            }} className="px-4 py-2 bg-white text-blue-600 rounded hover:bg-gray-200">Logout</button>
          </div>
        </div>

        {/* Teacher Content */}
        <div className="p-8">
          <h2 className="text-2xl font-bold mb-4">Teacher Portal</h2>
          <p>Manage classes, assignments, notices, and attendance.</p>
          {/* Add teacher-specific features here */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            <div className="bg-white p-4 rounded shadow">
              <h3 className="font-bold">Classes</h3>
              <p>View and manage your classes.</p>
            </div>
            <div className="bg-white p-4 rounded shadow">
              <h3 className="font-bold">Assignments</h3>
              <p>Create and grade assignments.</p>
            </div>
            <div className="bg-white p-4 rounded shadow">
              <h3 className="font-bold">Notices</h3>
              <p>Post school notices.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (user?.role === 'student') {
    return (
      <div className="min-h-screen bg-gray-100">
        {/* Top Navigation */}
        <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Student Dashboard</h1>
          <div>
            <span className="mr-4">Welcome, {user.name} (Student)</span>
            <button onClick={() => {
              logout();
              navigate('/');
            }} className="px-4 py-2 bg-white text-blue-600 rounded hover:bg-gray-200">Logout</button>
          </div>
        </div>

        {/* Student Content */}
        <div className="p-8">
          <h2 className="text-2xl font-bold mb-4">Student Portal</h2>
          <p>View assignments, attendance, and notices.</p>
          {/* Add student-specific features here */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            <div className="bg-white p-4 rounded shadow">
              <h3 className="font-bold">My Classes</h3>
              <p>View enrolled classes.</p>
            </div>
            <div className="bg-white p-4 rounded shadow">
              <h3 className="font-bold">Assignments</h3>
              <p>View and submit assignments.</p>
            </div>
            <div className="bg-white p-4 rounded shadow">
              <h3 className="font-bold">Attendance</h3>
              <p>Check your attendance.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Public Dashboard
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 overflow-hidden">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-green-400/20 to-teal-400/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-pink-400/10 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      {/* Hero Slider Section */}
      <div className="relative h-screen overflow-hidden">
        <Swiper
          modules={[Navigation, Pagination, Autoplay]}
          spaceBetween={0}
          slidesPerView={1}
          navigation
          pagination={{ clickable: true }}
          autoplay={{ delay: 6000, disableOnInteraction: false }}
          loop={heroSliders.length > 1}
          className="h-full"
        >
          {heroSliders.length > 0 ? (
            heroSliders.map((slider) => (
              <SwiperSlide key={slider._id} className={`hero-slide ${slider.cssClass}`}>
                <div className="relative h-full bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 flex items-center justify-center">
                  <div className="absolute inset-0 bg-black/40"></div>
                  {slider.image && (
                    <img
                      src={`http://localhost:5000/api/hero-sliders/image/${slider.image}`}
                      alt={slider.title}
                      className="absolute inset-0 w-full h-full object-cover mix-blend-overlay"
                    />
                  )}
                  <div className="relative z-10 text-center text-white px-8 max-w-5xl mx-auto">
                    <motion.h1
                      className="text-6xl md:text-6xl font-bold mb-8 leading-tight bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent"
                      initial={{ opacity: 0, y: 50 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3, duration: 0.8 }}
                    >
                      {slider.title}
                    </motion.h1>
                    <motion.p
                      className="text-xl md:text-3xl font-light mb-12 opacity-95 max-w-4xl mx-auto leading-relaxed"
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5, duration: 0.8 }}
                    >
                      {slider.text}
                    </motion.p>
                    {slider.buttons && slider.buttons.length > 0 && (
                      <motion.div
                        className="flex flex-col sm:flex-row gap-6 justify-center"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.7, duration: 0.8 }}
                      >
                        {slider.buttons.map((btn, index) => (
                          <motion.button
                            key={index}
                            onClick={() => navigate(btn.link)}
                            className={`${btn.cssClass || "px-10 py-5 bg-white/95 backdrop-blur-sm text-blue-600 font-bold rounded-2xl hover:bg-white transition-all duration-300 transform hover:scale-110 shadow-2xl hover:shadow-3xl"} text-lg`}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            {btn.text}
                          </motion.button>
                        ))}
                      </motion.div>
                    )}
                  </div>
                </div>
              </SwiperSlide>
            ))
          ) : (
            // Enhanced fallback slide
            <SwiperSlide className="hero-slide">
              <div className="relative h-full bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-800 flex items-center justify-center">
                <div className="absolute inset-0 bg-black/30"></div>
                {/* Animated particles background */}
                <div className="absolute inset-0">
                  {[...Array(20)].map((_, i) => (
                    <motion.div
                      key={i}
                      className="absolute w-2 h-2 bg-white/20 rounded-full"
                      style={{
                        left: `${Math.random() * 100}%`,
                        top: `${Math.random() * 100}%`,
                      }}
                      animate={{
                        y: [0, -20, 0],
                        opacity: [0.2, 0.8, 0.2],
                      }}
                      transition={{
                        duration: 3 + Math.random() * 2,
                        repeat: Infinity,
                        delay: Math.random() * 2,
                      }}
                    />
                  ))}
                </div>
                <div className="relative z-10 text-center text-white px-8 max-w-6xl mx-auto">
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.8, type: 'spring', stiffness: 100 }}
                    className="mb-8"
                  >
                    <div className="text-8xl mb-6">🎓</div>
                  </motion.div>
                  <motion.h1
                    className="text-7xl md:text-9xl font-bold mb-8 leading-tight bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent"
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.8 }}
                  >
                    Welcome to PJUFM
                  </motion.h1>
                  <motion.p
                    className="text-2xl md:text-4xl font-light mb-12 opacity-95 max-w-4xl mx-auto leading-relaxed"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6, duration: 0.8 }}
                  >
                    Excellence in Education • Innovation in Learning • Future Leaders Today
                  </motion.p>
                  <motion.div
                    className="flex flex-col sm:flex-row gap-6 justify-center"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8, duration: 0.8 }}
                  >
                    <motion.button
                      onClick={() => navigate('/about')}
                      className="px-10 py-5 bg-white/95 backdrop-blur-sm text-blue-600 font-bold rounded-2xl hover:bg-white transition-all duration-300 transform hover:scale-110 shadow-2xl hover:shadow-3xl text-xl"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Discover Our Story
                    </motion.button>
                    <motion.button
                      onClick={() => navigate('/contact')}
                      className="px-10 py-5 border-2 border-white/80 text-white font-bold rounded-2xl hover:bg-white/20 backdrop-blur-sm transition-all duration-300 transform hover:scale-110 shadow-xl text-xl"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Get In Touch
                    </motion.button>
                  </motion.div>
                </div>
              </div>
            </SwiperSlide>
          )}
        </Swiper>
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-8 py-20 space-y-24">
        {/* Bento Cards Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <motion.div
            className="bento-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/30 hover:shadow-3xl transition-all duration-500 transform hover:-translate-y-3 group"
            whileHover={{ scale: 1.02 }}
          >
            <div className="text-7xl mb-6 group-hover:scale-110 transition-transform duration-300">🎓</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Academic Excellence
            </h3>
            <p className="text-gray-600 leading-relaxed">
              Our comprehensive curriculum and dedicated faculty ensure students achieve their highest potential through innovative teaching methods.
            </p>
          </motion.div>

          <motion.div
            className="bento-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/30 hover:shadow-3xl transition-all duration-500 transform hover:-translate-y-3 group"
            whileHover={{ scale: 1.02 }}
          >
            <div className="text-7xl mb-6 group-hover:scale-110 transition-transform duration-300">⚽</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-4 bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent">
              Sports & Activities
            </h3>
            <p className="text-gray-600 leading-relaxed">
              Holistic development through sports, arts, and extracurricular activities for well-rounded growth and character building.
            </p>
          </motion.div>

          <motion.div
            className="bento-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/30 hover:shadow-3xl transition-all duration-500 transform hover:-translate-y-3 group"
            whileHover={{ scale: 1.02 }}
          >
            <div className="text-7xl mb-6 group-hover:scale-110 transition-transform duration-300">🔬</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-4 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Modern Facilities
            </h3>
            <p className="text-gray-600 leading-relaxed">
              State-of-the-art laboratories, libraries, and smart classrooms equipped with cutting-edge technology and AI-powered tools.
            </p>
          </motion.div>

          <motion.div
            className="bento-card bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/30 hover:shadow-3xl transition-all duration-500 transform hover:-translate-y-3 group"
            whileHover={{ scale: 1.02 }}
          >
            <div className="text-7xl mb-6 group-hover:scale-110 transition-transform duration-300">🌟</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-4 bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
              Global Community
            </h3>
            <p className="text-gray-600 leading-relaxed">
              Diverse student body fostering cultural understanding, global perspectives, and international collaboration opportunities.
            </p>
          </motion.div>
        </div>

        {/* Notices and News Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Notices Section */}
          <div className="space-y-8">
            <div className="text-center lg:text-left">
              <h2 className="text-4xl font-heading font-bold text-gray-800 mb-4">Important Notices</h2>
              <p className="text-gray-600 font-sans text-lg">Stay updated with the latest announcements</p>
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-wrap justify-center lg:justify-start gap-3" role="group" aria-label="Notice filters">
              <button
                onClick={() => handleNoticeFilterChange(NOTICE_FILTERS.ALL_HOME)}
                className={`px-6 py-3 rounded-2xl font-medium transition-all duration-300 ${
                  noticeFilter === NOTICE_FILTERS.ALL_HOME
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white/80 backdrop-blur-sm text-gray-700 hover:bg-white shadow-md'
                }`}
                aria-pressed={noticeFilter === NOTICE_FILTERS.ALL_HOME}
              >
                All Notices
              </button>
              <button
                onClick={() => handleNoticeFilterChange(NOTICE_FILTERS.ACADEMIC)}
                className={`px-6 py-3 rounded-2xl font-medium transition-all duration-300 ${
                  noticeFilter === NOTICE_FILTERS.ACADEMIC
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white/80 backdrop-blur-sm text-gray-700 hover:bg-white shadow-md'
                }`}
                aria-pressed={noticeFilter === NOTICE_FILTERS.ACADEMIC}
              >
                Academic
              </button>
              <button
                onClick={() => handleNoticeFilterChange(NOTICE_FILTERS.GENERAL)}
                className={`px-6 py-3 rounded-2xl font-medium transition-all duration-300 ${
                  noticeFilter === NOTICE_FILTERS.GENERAL
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white/80 backdrop-blur-sm text-gray-700 hover:bg-white shadow-md'
                }`}
                aria-pressed={noticeFilter === NOTICE_FILTERS.GENERAL}
              >
                General
              </button>
              <button
                onClick={() => handleNoticeFilterChange(NOTICE_FILTERS.ADMIN)}
                className={`px-6 py-3 rounded-2xl font-medium transition-all duration-300 ${
                  noticeFilter === NOTICE_FILTERS.ADMIN
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white/80 backdrop-blur-sm text-gray-700 hover:bg-white shadow-md'
                }`}
                aria-pressed={noticeFilter === NOTICE_FILTERS.ADMIN}
              >
                Administrative
              </button>
            </div>

            {/* Notices List */}
            <div className="space-y-6" role="list" aria-label="Notices">
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600 font-sans">Loading notices...</p>
                </div>
              ) : (() => {
                // Use memoized pagination data
                const { totalPages, currentNotices } = paginationData;

                return (
                  <>
                    {currentNotices.map(notice => (
                      <div key={notice._id} className="bento-card bg-white/80 backdrop-blur-sm p-8 rounded-3xl shadow-xl border border-white/30 hover:shadow-2xl transition-all duration-300" role="listitem">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-3">
                              <h3 className="text-xl font-heading font-bold text-gray-800">{notice.title}</h3>
                              {notice.pinned && (
                                <span className="px-3 py-1 bg-red-100 text-red-800 text-xs rounded-full font-medium">
                                  📌 Pinned
                                </span>
                              )}
                            </div>
                            <p className="text-gray-600 font-sans mb-4 leading-relaxed">{notice.content}</p>
                            <div className="flex items-center gap-3">
                              <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                                notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                                notice.type === 'general' ? 'bg-green-100 text-green-800' :
                                notice.type === 'admin' ? 'bg-purple-100 text-purple-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {notice.type}
                              </span>
                              <span className="text-sm text-gray-500 font-sans">
                                {new Date(notice.createdAt || Date.now()).toLocaleDateString()}
                              </span>
                            </div>
                            {notice.attachments && notice.attachments.length > 0 && (
                              <div className="mt-4 pt-4 border-t border-gray-200">
                                <div className="flex flex-wrap gap-2">
                                  {notice.attachments.map((attachment, index) => (
                                    <a
                                      key={index}
                                      href={`http://localhost:5000/api/notices/download/${attachment.filename}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-xl transition duration-200"
                                    >
                                      <span>📎</span>
                                      <span>{attachment.originalName}</span>
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="flex justify-center items-center space-x-4 mt-8">
                        <button
                          onClick={() => setNoticePage(prev => Math.max(0, prev - 1))}
                          disabled={noticePage === 0}
                          className={`px-6 py-3 rounded-2xl font-medium transition-all duration-300 ${
                            noticePage === 0
                              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg hover:shadow-xl'
                          }`}
                          aria-label="Previous page"
                        >
                          ← Previous
                        </button>
                        <span className="text-gray-600 font-sans" aria-live="polite">
                          Page {noticePage + 1} of {totalPages}
                        </span>
                        <button
                          onClick={() => setNoticePage(prev => Math.min(totalPages - 1, prev + 1))}
                          disabled={noticePage >= totalPages - 1}
                          className={`px-6 py-3 rounded-2xl font-medium transition-all duration-300 ${
                            noticePage >= totalPages - 1
                              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg hover:shadow-xl'
                          }`}
                          aria-label="Next page"
                        >
                          Next →
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>

          {/* News Section */}
          <div className="space-y-8">
            <div className="text-center lg:text-left">
              <h2 className="text-4xl font-heading font-bold text-gray-800 mb-4">Latest News</h2>
              <p className="text-gray-600 font-sans text-lg">Stay informed with our recent updates</p>
            </div>

            {news.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-8">
                  {news.slice(0, 3).map(item => (
                    <div
                      key={item._id}
                      className="news-card bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/30 hover:shadow-2xl transition-all duration-300 cursor-pointer overflow-hidden group"
                      onClick={() => navigate(`/news/${item.slug}`)}
                    >
                      {/* Featured Image */}
                      <div className="relative h-56 overflow-hidden rounded-t-3xl">
                        {item.featuredImage ? (
                          <img
                            src={`http://localhost:5000/api/news/download/${item.featuredImage.filename}`}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
                            <div className="text-5xl text-blue-400">📰</div>
                          </div>
                        )}
                        <div className="absolute top-4 left-4">
                          <span className={`px-4 py-2 rounded-full text-sm font-medium shadow-lg ${
                            item.type === 'academic' ? 'bg-blue-500 text-white' :
                            item.type === 'event' ? 'bg-green-500 text-white' :
                            'bg-gray-500 text-white'
                          }`}>
                            {item.type}
                          </span>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-8">
                        <h3 className="text-xl font-heading font-bold text-gray-800 mb-4 line-clamp-2 group-hover:text-blue-600 transition-colors duration-300">
                          {item.title}
                        </h3>

                        <p className="text-gray-600 font-sans text-sm mb-6 line-clamp-3 leading-relaxed">
                          {item.excerpt || item.content.replace(/<[^>]*>/g, '').substring(0, 150) + '...'}
                        </p>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {item.tags?.slice(0, 2).map(tag => (
                              <span key={tag} className="px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800 font-medium">
                                #{tag}
                              </span>
                            ))}
                          </div>
                          <div className="flex items-center text-sm text-gray-500 font-sans">
                            <span className="mr-2">📅</span>
                            {new Date(item.publishedAt || item.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {news.length > 4 && (
                  <div className="text-center pt-8">
                    <button
                      onClick={() => navigate('/news')}
                      className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-2xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 shadow-xl hover:shadow-2xl"
                    >
                      More News →
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-16 bg-white/80 backdrop-blur-sm rounded-3xl border-2 border-dashed border-gray-300 shadow-xl">
                <div className="text-6xl mb-6">📰</div>
                <h3 className="text-2xl font-heading font-bold text-gray-600 mb-4">No News Yet</h3>
                <p className="text-gray-500 font-sans text-lg max-w-xs mx-auto">
                  Latest news and updates will appear here as they are published.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* About Section */}
        <div className="bg-white/80 backdrop-blur-sm py-20 px-8 rounded-3xl shadow-2xl border border-white/30 mx-8">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-5xl font-heading font-bold text-gray-800 mb-6">About Our School</h2>
              <p className="text-gray-600 font-sans text-xl max-w-3xl mx-auto leading-relaxed">
                Dedicated to excellence in education and nurturing the leaders of tomorrow through innovative teaching and holistic development.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="about-card bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-8 rounded-3xl shadow-xl border border-white/50 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2">
                <div className="text-6xl mb-6">🎓</div>
                <h3 className="text-2xl font-heading font-bold text-gray-800 mb-4">Academic Excellence</h3>
                <p className="text-gray-600 font-sans leading-relaxed">
                  Our comprehensive curriculum and dedicated faculty ensure students achieve their highest potential through rigorous academic programs.
                </p>
              </div>

              <div className="about-card bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 p-8 rounded-3xl shadow-xl border border-white/50 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2">
                <div className="text-6xl mb-6">🤝</div>
                <h3 className="text-2xl font-heading font-bold text-gray-800 mb-4">Community</h3>
                <p className="text-gray-600 font-sans leading-relaxed">
                  Strong partnerships between students, teachers, and parents foster a supportive learning environment and cultural understanding.
                </p>
              </div>

              <div className="about-card bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 p-8 rounded-3xl shadow-xl border border-white/50 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2">
                <div className="text-6xl mb-6">🌟</div>
                <h3 className="text-2xl font-heading font-bold text-gray-800 mb-4">Innovation</h3>
                <p className="text-gray-600 font-sans leading-relaxed">
                  Modern teaching methods and technology integration prepare students for the challenges of the 21st century.
                </p>
              </div>
            </div>

            <div className="text-center mt-12">
              <button
                onClick={() => navigate('/about')}
                className="inline-flex items-center px-10 py-5 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-2xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 shadow-xl hover:shadow-2xl text-xl"
              >
                Learn More About Us
                <span className="ml-3 text-2xl">→</span>
              </button>
            </div>
          </div>
        </div>

        {/* Upcoming Events Section */}
        {events.length > 0 && (
          <div className="bg-white/80 backdrop-blur-sm py-20 px-8 rounded-3xl shadow-2xl border border-white/30 mx-8">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-5xl font-heading font-bold text-gray-800 mb-6">Upcoming Events</h2>
                <p className="text-gray-600 font-sans text-xl max-w-3xl mx-auto leading-relaxed">
                  Join us for exciting events that bring our school community together and create lasting memories.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {events.slice(0, 6).map(event => (
                  <div key={event._id} className="event-card bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-3xl shadow-xl border border-white/50 hover:shadow-2xl transition-all duration-500 overflow-hidden transform hover:-translate-y-2">
                    <div className="p-8">
                      <div className="flex items-center justify-between mb-4">
                        <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                          event.type === 'meeting' ? 'bg-blue-100 text-blue-800' :
                          event.type === 'function' ? 'bg-green-100 text-green-800' :
                          event.type === 'event' ? 'bg-purple-100 text-purple-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {event.type}
                        </span>
                        <div className="text-sm text-gray-500 font-sans">
                          📅 {new Date(event.date).toLocaleDateString()}
                        </div>
                      </div>

                      <h3 className="text-xl font-heading font-bold text-gray-800 mb-4 line-clamp-2">
                        {event.title}
                      </h3>

                      <p className="text-gray-600 font-sans text-sm mb-6 line-clamp-3 leading-relaxed">
                        {event.description.substring(0, 120)}...
                      </p>

                      <div className="flex items-center justify-between text-sm text-gray-500 font-sans">
                        <div>
                          🕐 {event.startTime} - {event.endTime}
                        </div>
                        <div>
                          📍 {event.location}
                        </div>
                      </div>

                      {event.capacity && (
                        <div className="mt-4 text-sm text-gray-600 font-sans">
                          👥 Capacity: {event.capacity}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {events.length > 6 && (
                <div className="text-center mt-12">
                  <button
                    onClick={() => navigate('/events')}
                    className="inline-flex items-center px-10 py-5 bg-gradient-to-r from-green-600 to-blue-600 text-white font-semibold rounded-2xl hover:from-green-700 hover:to-blue-700 transition-all duration-300 transform hover:scale-105 shadow-xl hover:shadow-2xl text-xl"
                  >
                    View All Events
                    <span className="ml-3 text-2xl">→</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}


        {/* Event Photo Carousel Section */}
        <div className="carousel-section bg-white/80 backdrop-blur-sm p-12 rounded-3xl shadow-2xl border border-white/30">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-heading font-bold text-gray-800 mb-4">Event Gallery</h2>
            <p className="text-gray-600 font-sans text-lg">Capturing memorable moments from our school events</p>
          </div>

          <Carousel
            showArrows={true}
            showThumbs={false}
            showStatus={false}
            infiniteLoop={true}
            autoPlay={true}
            interval={4000}
            className="rounded-2xl overflow-hidden shadow-2xl"
          >
            {carousels.length > 0 ? (
              carousels.map((carousel) => (
                <div key={carousel._id} className={`relative h-96 ${carousel.cssClass}`}>
                  {carousel.image && (
                    <img
                      src={`http://localhost:5000/api/carousels/image/${carousel.image}`}
                      alt={carousel.text}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-8">
                    <p className="text-white/90 font-sans text-lg">{carousel.text}</p>
                  </div>
                </div>
              ))
            ) : (
              // Fallback carousel item
              <div className="relative h-96">
                <img
                  src="https://images.unsplash.com/photo-1544717297-fa95b6ee9643?w=1200&h=600&fit=crop"
                  alt="School Event"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-8">
                  <p className="text-white/90 font-sans text-lg">School Events and Activities</p>
                </div>
              </div>
            )}
          </Carousel>
        </div>
      </div>
        {/* Interactive Features Section */}
        <div className="bg-white/80 backdrop-blur-sm py-20 px-8 rounded-3xl shadow-2xl border border-white/30 mx-8">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
                Experience the Future of Learning
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
                Discover our cutting-edge educational tools and interactive experiences designed to revolutionize how students learn and engage.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              {/* Virtual Tour */}
              <motion.div
                className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-8 rounded-3xl shadow-xl border border-white/50"
                whileHover={{ scale: 1.02 }}
              >
                <div className="text-center mb-8">
                  <div className="text-6xl mb-4">🏫</div>
                  <h3 className="text-3xl font-bold text-gray-800 mb-4">Virtual Campus Tour</h3>
                  <p className="text-gray-600 leading-relaxed mb-6">
                    Take an immersive 360° tour of our campus facilities, from smart classrooms to science labs and sports complexes.
                  </p>
                  <VirtualTour />
                </div>
              </motion.div>

              {/* Gamified Learning */}
              <motion.div
                className="bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 p-8 rounded-3xl shadow-xl border border-white/50"
                whileHover={{ scale: 1.02 }}
              >
                <div className="text-center mb-8">
                  <div className="text-6xl mb-4">🎮</div>
                  <h3 className="text-3xl font-bold text-gray-800 mb-4">Gamified Learning</h3>
                  <p className="text-gray-600 leading-relaxed mb-6">
                    Transform learning into an exciting game! Test your knowledge, earn points, and unlock achievements across subjects.
                  </p>
                  <GamifiedLearning />
                </div>
              </motion.div>
            </div>

            {/* Student Testimonials */}
            <div className="mt-20">
              <div className="text-center mb-12">
                <h3 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
                  What Our Students Say
                </h3>
                <p className="text-lg text-gray-600">Real experiences from our amazing community</p>
              </div>
              <TestimonialsCarousel />
            </div>
          </div>
        </div>

        {/* Our Teachers Section */}
        {teachers.length > 0 && (
          <div className="bg-white/80 backdrop-blur-sm py-20 px-8 rounded-3xl shadow-2xl border border-white/30 mx-8">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-5xl font-heading font-bold text-gray-800 mb-6">Meet Our Faculty</h2>
                <p className="text-gray-600 font-sans text-xl max-w-3xl mx-auto leading-relaxed">
                  Our dedicated teachers are committed to providing quality education and nurturing the next generation of leaders.
                </p>
              </div>

              {/* Two Column Layout: Description (1/4) and Teachers (1/3) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                {/* Left Column: Faculty Description (1/3 width) */}
                <div className="lg:col-span-1">
                  <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-8 rounded-3xl shadow-xl border border-white/50 h-full">
                    <div className="text-center mb-8">
                      <div className="text-6xl mb-4">👨‍🏫</div>
                      <h3 className="text-2xl font-heading font-bold text-gray-800 mb-4">Our Faculty</h3>
                    </div>
                    <p className="text-gray-600 font-sans leading-relaxed mb-6">
                      Our experienced and dedicated faculty members bring years of expertise and passion to education. Each teacher is committed to fostering academic excellence and personal growth in our students.
                    </p>
                    <p className="text-gray-600 font-sans leading-relaxed mb-6">
                      From innovative teaching methods to personalized attention, our educators create an environment where every student can thrive and reach their full potential.
                    </p>
                    <div className="text-center">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
                        <span className="text-2xl">🎓</span>
                      </div>
                      <p className="text-sm text-gray-500 font-sans">Excellence in Education</p>
                    </div>
                  </div>
                </div>

                {/* Right Column: Principal and Vice Principal (2/3 width) */}
                <div className="lg:col-span-2">
                  {(() => {
                    const leadershipTeachers = teachers.filter(teacher =>
                      teacher.rank === 'Principal' || teacher.rank === 'Vice Principal'
                    );

                    if (leadershipTeachers.length > 0) {
                      return (
                        <div className="space-y-8">
                          <div className="text-center mb-8">
                            <h3 className="text-3xl font-heading font-bold text-gray-800 mb-4">Leadership Team</h3>
                            <p className="text-gray-600 font-sans text-lg">Meet the visionary leaders guiding our educational journey</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {leadershipTeachers.map((teacher) => (
                              <div key={teacher._id} className="teacher-card bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-3xl shadow-2xl hover:shadow-3xl transition-all duration-500 overflow-hidden border border-white/50 transform hover:-translate-y-2">
                                {/* Profile Photo */}
                                <div className="h-72 bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 flex items-center justify-center relative overflow-hidden">
                                  {teacher.profilePhoto ? (
                                    <img
                                      src={`http://localhost:5000/api/teachers/photo/${teacher.profilePhoto.filename}`}
                                      alt={teacher.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="text-8xl text-blue-400">👨‍🏫</div>
                                  )}
                                  <div className="absolute top-4 right-4">
                                    <span className="px-4 py-2 bg-white/90 backdrop-blur-sm text-blue-600 text-sm font-semibold rounded-full shadow-lg">
                                      {teacher.rank}
                                    </span>
                                  </div>
                                </div>

                                {/* Teacher Info */}
                                <div className="p-8">
                                  <h3 className="text-3xl font-heading font-bold text-gray-800 mb-3">
                                    {teacher.name}
                                  </h3>
                                  <p className="text-blue-600 font-semibold text-lg mb-4">{teacher.educationQualification}</p>
                                  <p className="text-gray-600 font-sans mb-6 leading-relaxed">{teacher.researchSubject}</p>

                                  {/* Contact */}
                                  <div className="flex items-center text-gray-600 font-sans">
                                    <span className="text-2xl mr-3">📞</span>
                                    <span className="text-lg"><a href={`tel:${teacher.contactNumber}`} >{teacher.contactNumber}</a></span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </div>
              </div>

              {/* Meet Our Teachers Button */}
              <div className="text-center mt-12">
                <button
                  onClick={() => navigate('/meet-our-teachers')}
                  className="inline-flex items-center px-10 py-5 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-2xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 shadow-xl hover:shadow-2xl text-xl"
                >
                  Meet All Our Teachers
                  <span className="ml-3 text-2xl">→</span>
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Role Selection Modal */}
      <RoleSelectionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default Dashboard;