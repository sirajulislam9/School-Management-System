import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useScroll, useTransform, motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';


gsap.registerPlugin(ScrollTrigger);

const News = () => {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newsFilter, setNewsFilter] = useState('all');
  const [displayedNews, setDisplayedNews] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '50%']);

  const ITEMS_PER_LOAD = 9; // Load 9 items at a time (3x3 grid)

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/news');
        const publishedNews = response.data.filter(item => item.published);
        setNews(publishedNews);
        setDisplayedNews(publishedNews.slice(0, ITEMS_PER_LOAD));
        setHasMore(publishedNews.length > ITEMS_PER_LOAD);
      } catch (error) {
        console.error('Failed to fetch news:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();

    // GSAP animations
    gsap.from('.hero-content', {
      opacity: 0,
      y: 50,
      duration: 1,
      ease: 'power2.out'
    });

    gsap.from('.filter-buttons', {
      opacity: 0,
      y: 30,
      duration: 0.8,
      stagger: 0.1,
      ease: 'power2.out',
      delay: 0.3
    });

    gsap.from('.news-card', {
      opacity: 0,
      y: 50,
      duration: 0.8,
      stagger: 0.1,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: '.news-card',
        start: 'top 80%',
        end: 'bottom 20%',
        toggleActions: 'play none none reverse'
      }
    });
  }, []);

  // Update displayed news when filter or search changes
  useEffect(() => {
    let filtered = news.filter(item =>
      newsFilter === 'all' || item.type === newsFilter
    );

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    setDisplayedNews(filtered.slice(0, ITEMS_PER_LOAD));
    setHasMore(filtered.length > ITEMS_PER_LOAD);
  }, [newsFilter, news, searchTerm]);

  // Preload above-the-fold images
  useEffect(() => {
    const preloadImages = () => {
      // Remove existing preload links for images
      const existingPreloads = document.querySelectorAll('link[rel="preload"][as="image"]');
      existingPreloads.forEach(link => link.remove());

      // Preload first 3 images (assuming lg:grid-cols-3)
      const imagesToPreload = displayedNews.slice(0, 3).filter(item => item.featuredImage);
      imagesToPreload.forEach(item => {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = `http://localhost:5000/api/news/download/${item.featuredImage.filename}`;
        document.head.appendChild(link);
      });
    };

    if (displayedNews.length > 0) {
      preloadImages();
    }

    // Cleanup on unmount
    return () => {
      const preloads = document.querySelectorAll('link[rel="preload"][as="image"]');
      preloads.forEach(link => link.remove());
    };
  }, [displayedNews]);

  const loadMore = () => {
    let filtered = news.filter(item =>
      newsFilter === 'all' || item.type === newsFilter
    );

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    const currentLength = displayedNews.length;
    const nextItems = filtered.slice(currentLength, currentLength + ITEMS_PER_LOAD);
    setDisplayedNews([...displayedNews, ...nextItems]);
    setHasMore(currentLength + nextItems.length < filtered.length);
  };

  const getCategoryColor = (type) => {
    switch (type) {
      case 'academic': return 'from-blue-500 to-cyan-500';
      case 'event': return 'from-green-500 to-emerald-500';
      case 'announcement': return 'from-purple-500 to-pink-500';
      default: return 'from-gray-500 to-slate-500';
    }
  };

  const getCategoryIcon = (type) => {
    switch (type) {
      case 'academic': return '🎓';
      case 'event': return '🎉';
      case 'announcement': return '📢';
      default: return '📰';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 overflow-hidden">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          style={{ y }}
          className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl"
        />
        <motion.div
          style={{ y: useTransform(scrollYProgress, [0, 1], ['0%', '30%']) }}
          className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-green-400/20 to-teal-400/20 rounded-full blur-3xl"
        />
        <motion.div
          style={{ y: useTransform(scrollYProgress, [0, 1], ['0%', '70%']) }}
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-pink-400/10 rounded-full blur-3xl"
        />
      </div>

      {/* Hero Section */}
      <motion.div
        className="relative min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <div className="hero-content text-center max-w-4xl mx-auto relative z-10">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.8, type: 'spring', stiffness: 100 }}
            className="mb-8"
          >
            <div className="text-8xl mb-6">📰</div>
          </motion.div>

          <motion.h1
            className="text-6xl md:text-7xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-6 leading-tight"
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            School News & Updates
          </motion.h1>

          <motion.p
            className="text-xl md:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.8 }}
          >
            Stay informed with the latest news, announcements, and updates from our school community.
            Discover stories that inspire and connect us all.
          </motion.p>

          {/* Search Bar */}
          <motion.div
            className="max-w-md mx-auto mb-8"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.8 }}
          >
            <div className="relative">
              <input
                type="text"
                placeholder="Search news..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-6 py-4 pl-12 rounded-full border-2 border-white/50 bg-white/90 backdrop-blur-sm text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-xl"
              />
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                🔍
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        {/* Category Tabs */}
        <div className="filter-buttons mb-16 flex flex-wrap justify-center gap-4">
          {[
            { id: 'all', label: 'All News', icon: '📚' },
            { id: 'academic', label: 'Academic', icon: '🎓' },
            { id: 'event', label: 'Events', icon: '🎉' },
            { id: 'announcement', label: 'Announcements', icon: '📢' }
          ].map((filter) => (
            <motion.button
              key={filter.id}
              onClick={() => setNewsFilter(filter.id)}
              className={`filter-buttons px-8 py-4 rounded-2xl font-bold transition-all duration-300 transform hover:scale-105 ${
                newsFilter === filter.id
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-2xl'
                  : 'bg-white/90 backdrop-blur-xl text-gray-700 hover:bg-white shadow-xl border border-white/50'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="text-2xl mr-3">{filter.icon}</span>
              {filter.label}
            </motion.button>
          ))}
        </div>

        {/* News Grid */}
        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-20 w-20 border-b-4 border-blue-600 mx-auto mb-6"></div>
            <p className="text-gray-600 text-xl">Loading latest news...</p>
          </div>
        ) : displayedNews.length > 0 ? (
          <>
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
            >
              {displayedNews.map((item, index) => (
                <motion.div
                  key={item._id}
                  className="news-card bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl hover:shadow-3xl transition-all duration-500 cursor-pointer overflow-hidden group border border-white/20 transform hover:-translate-y-2"
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.6 }}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => navigate(`/news/${item.slug}`)}
                >
                  {/* Featured Image */}
                  <div className="relative h-56 overflow-hidden rounded-t-3xl">
                    {item.featuredImage ? (
                      <img
                        src={`http://localhost:5000/api/news/download/${item.featuredImage.filename}`}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <div className={`w-full h-full bg-gradient-to-br ${getCategoryColor(item.type)} flex items-center justify-center`}>
                        <div className="text-6xl text-white drop-shadow-lg">{getCategoryIcon(item.type)}</div>
                      </div>
                    )}
                    <div className="absolute top-4 left-4">
                      <span className={`px-4 py-2 rounded-full text-sm font-bold shadow-lg bg-gradient-to-r ${getCategoryColor(item.type)} text-white backdrop-blur-sm`}>
                        {getCategoryIcon(item.type)} {item.type}
                      </span>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </div>

                  {/* Content */}
                  <div className="p-8">
                    <h3 className="font-bold text-xl text-gray-800 mb-4 line-clamp-2 group-hover:text-blue-600 transition-colors duration-300 leading-tight">
                      {item.title}
                    </h3>

                    <p className="text-gray-600 text-sm mb-6 line-clamp-3 leading-relaxed">
                      {item.excerpt || item.content.replace(/<[^>]*>/g, '').substring(0, 150) + '...'}
                    </p>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {item.tags?.slice(0, 2).map(tag => (
                          <span key={tag} className="px-3 py-1 rounded-full text-xs bg-gradient-to-r from-yellow-400 to-orange-400 text-white font-semibold shadow-md">
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center text-sm text-gray-500 font-medium">
                        <span className="text-lg mr-2">📅</span>
                        {new Date(item.publishedAt || item.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {/* Load More Button */}
            {hasMore && (
              <motion.div
                className="text-center mt-16"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
              >
                <button
                  onClick={loadMore}
                  className="px-10 py-5 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-2xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-3xl"
                >
                  Load More News
                  <span className="ml-3 text-xl">↓</span>
                </button>
              </motion.div>
            )}
          </>
        ) : (
          <motion.div
            className="text-center py-20 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300 shadow-2xl"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          >
            <div className="text-8xl mb-6">📰</div>
            <h3 className="text-3xl font-bold text-gray-600 mb-4">No News Found</h3>
            <p className="text-gray-500 text-lg max-w-md mx-auto leading-relaxed">
              {newsFilter === 'all' && !searchTerm
                ? 'No news articles have been published yet. Check back soon for updates!'
                : `No ${newsFilter} news articles found matching your search. Try adjusting your filters.`
              }
            </p>
            {(newsFilter !== 'all' || searchTerm) && (
              <button
                onClick={() => {
                  setNewsFilter('all');
                  setSearchTerm('');
                }}
                className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors duration-300"
              >
                Clear Filters
              </button>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default News;