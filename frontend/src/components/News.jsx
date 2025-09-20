import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const News = () => {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newsFilter, setNewsFilter] = useState('all');
  const [displayedNews, setDisplayedNews] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const navigate = useNavigate();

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
  }, []);

  // Update displayed news when filter changes
  useEffect(() => {
    const filtered = news.filter(item =>
      newsFilter === 'all' || item.type === newsFilter
    );
    setDisplayedNews(filtered.slice(0, ITEMS_PER_LOAD));
    setHasMore(filtered.length > ITEMS_PER_LOAD);
  }, [newsFilter, news]);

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
    const filtered = news.filter(item =>
      newsFilter === 'all' || item.type === newsFilter
    );
    const currentLength = displayedNews.length;
    const nextItems = filtered.slice(currentLength, currentLength + ITEMS_PER_LOAD);
    setDisplayedNews([...displayedNews, ...nextItems]);
    setHasMore(currentLength + nextItems.length < filtered.length);
  };


  return (
    <div className="min-h-screen bg-gray-100">
      {/* Hero Section */}
      <div className="bg-blue-600 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">School News & Updates</h1>
            <p className="text-xl text-blue-100 max-w-2xl mx-auto">
              Stay informed with the latest news, announcements, and updates from our school community.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Category Tabs */}
        <div className="mb-8 flex flex-wrap justify-center gap-4">
          <button
            onClick={() => setNewsFilter('all')}
            className={`px-6 py-3 rounded-lg font-medium transition duration-200 ${
              newsFilter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
            }`}
          >
            All News
          </button>
          <button
            onClick={() => setNewsFilter('academic')}
            className={`px-6 py-3 rounded-lg font-medium transition duration-200 ${
              newsFilter === 'academic'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
            }`}
          >
            Academic
          </button>
          <button
            onClick={() => setNewsFilter('event')}
            className={`px-6 py-3 rounded-lg font-medium transition duration-200 ${
              newsFilter === 'event'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
            }`}
          >
            Events
          </button>
          <button
            onClick={() => setNewsFilter('announcement')}
            className={`px-6 py-3 rounded-lg font-medium transition duration-200 ${
              newsFilter === 'announcement'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
            }`}
          >
            Announcements
          </button>
        </div>

        {/* News Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">📰</div>
            <p className="text-gray-600">Loading news...</p>
          </div>
        ) : displayedNews.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedNews.map(item => (
                <div key={item._id} className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer overflow-hidden group"
                     onClick={() => navigate(`/news/${item.slug}`)}>
                  {/* Featured Image */}
                  <div className="relative h-48 overflow-hidden">
                    {item.featuredImage ? (
                      <img
                        src={`http://localhost:5000/api/news/download/${item.featuredImage.filename}`}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
                        <div className="text-4xl text-blue-400">📰</div>
                      </div>
                    )}
                    <div className="absolute top-3 left-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        item.type === 'academic' ? 'bg-blue-500 text-white' :
                        item.type === 'event' ? 'bg-green-500 text-white' :
                        item.type === 'announcement' ? 'bg-purple-500 text-white' :
                        'bg-gray-500 text-white'
                      }`}>
                        {item.type}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    <h3 className="font-bold text-lg text-gray-900 mb-3 line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {item.title}
                    </h3>

                    <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                      {item.excerpt || item.content.replace(/<[^>]*>/g, '').substring(0, 150) + '...'}
                    </p>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {item.tags?.slice(0, 2).map(tag => (
                          <span key={tag} className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800 font-medium">
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center text-xs text-gray-500">
                        <span className="mr-1">📅</span>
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

            {/* Load More Button */}
            {hasMore && (
              <div className="text-center mt-8">
                <button
                  onClick={loadMore}
                  className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200 font-medium shadow-md hover:shadow-lg"
                >
                  Load More News
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
            <div className="text-5xl mb-4">📰</div>
            <h3 className="text-xl font-bold text-gray-600 mb-2">No News Found</h3>
            <p className="text-gray-500 text-sm max-w-xs mx-auto">
              {newsFilter === 'all'
                ? 'No news articles have been published yet.'
                : `No ${newsFilter} news articles found.`
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default News;