import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const NewsDetail = () => {
  const { slug } = useParams();
  const [news, setNews] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/news/${slug}`);
        setNews(response.data);

        // SEO Meta Tags
        if (response.data) {
          document.title = `${response.data.title} | School Portal`;

          // Update meta description
          let metaDescription = document.querySelector('meta[name="description"]');
          if (!metaDescription) {
            metaDescription = document.createElement('meta');
            metaDescription.name = 'description';
            document.head.appendChild(metaDescription);
          }
          metaDescription.content = response.data.excerpt || response.data.content.substring(0, 160);

          // Open Graph tags
          const setMetaProperty = (property, content) => {
            let meta = document.querySelector(`meta[property="${property}"]`);
            if (!meta) {
              meta = document.createElement('meta');
              meta.setAttribute('property', property);
              document.head.appendChild(meta);
            }
            meta.content = content;
          };

          setMetaProperty('og:title', response.data.title);
          setMetaProperty('og:description', response.data.excerpt || response.data.content.substring(0, 160));
          setMetaProperty('og:type', 'article');
          setMetaProperty('og:url', window.location.href);

          if (response.data.featuredImage) {
            setMetaProperty('og:image', `http://localhost:5000/api/news/download/${response.data.featuredImage.filename}`);
          }

          // Twitter Card tags
          const setMetaName = (name, content) => {
            let meta = document.querySelector(`meta[name="${name}"]`);
            if (!meta) {
              meta = document.createElement('meta');
              meta.name = name;
              document.head.appendChild(meta);
            }
            meta.content = content;
          };

          setMetaName('twitter:card', 'summary_large_image');
          setMetaName('twitter:title', response.data.title);
          setMetaName('twitter:description', response.data.excerpt || response.data.content.substring(0, 160));

          if (response.data.featuredImage) {
            setMetaName('twitter:image', `http://localhost:5000/api/news/download/${response.data.featuredImage.filename}`);
          }
        }
      } catch (err) {
        console.error('Error fetching news:', err);
        setError('News article not found');
      } finally {
        setLoading(false);
      }
    };

    fetchNews();

    // Cleanup function to reset meta tags when component unmounts
    return () => {
      document.title = 'School Portal';
    };
  }, [slug]);

  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;
  if (!news) return <div className="text-center mt-10">News article not found</div>;

  const renderContent = () => {
    if (news.richContent) {
      return <div dangerouslySetInnerHTML={{ __html: news.richContent }} />;
    }
    return <div className="whitespace-pre-wrap">{news.content}</div>;
  };

  const renderContentByLayout = () => {
    const content = renderContent();

    switch (news.layout) {
      case 'two-column':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="prose prose-lg max-w-none">
              {content}
            </div>
            <div className="space-y-6">
              {/* Sidebar content for two-column layout */}
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-bold mb-4">Article Info</h3>
                <div className="space-y-2 text-sm">
                  <p><strong>Type:</strong> {news.type}</p>
                  <p><strong>Published:</strong> {new Date(news.publishedAt || news.createdAt).toLocaleDateString()}</p>
                  <p><strong>Author:</strong> {news.author?.name || 'School Administration'}</p>
                  <p><strong>Views:</strong> {news.views}</p>
                </div>
              </div>

              {news.tags && news.tags.length > 0 && (
                <div className="bg-gray-50 p-6 rounded-lg">
                  <h3 className="text-lg font-bold mb-4">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {news.tags.map(tag => (
                      <span key={tag} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case 'three-column':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 prose prose-lg max-w-none">
              {content}
            </div>
            <div className="space-y-6">
              {/* Sidebar content for three-column layout */}
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-bold mb-4">Article Info</h3>
                <div className="space-y-2 text-sm">
                  <p><strong>Type:</strong> {news.type}</p>
                  <p><strong>Published:</strong> {new Date(news.publishedAt || news.createdAt).toLocaleDateString()}</p>
                  <p><strong>Author:</strong> {news.author?.name || 'School Administration'}</p>
                  <p><strong>Views:</strong> {news.views}</p>
                </div>
              </div>

              {news.tags && news.tags.length > 0 && (
                <div className="bg-gray-50 p-6 rounded-lg">
                  <h3 className="text-lg font-bold mb-4">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {news.tags.map(tag => (
                      <span key={tag} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Related articles placeholder */}
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-bold mb-4">Related Articles</h3>
                <p className="text-sm text-gray-600">More articles coming soon...</p>
              </div>
            </div>
          </div>
        );

      default: // single-column
        return (
          <div className="max-w-4xl mx-auto">
            <div className="prose prose-lg max-w-none">
              {content}
            </div>
          </div>
        );
    }
  };

  // Generate structured data for SEO
  const structuredData = news ? {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": news.title,
    "description": news.excerpt || news.content.substring(0, 160),
    "image": news.featuredImage ? [`http://localhost:5000/api/news/download/${news.featuredImage.filename}`] : [],
    "datePublished": news.publishedAt || news.createdAt,
    "dateModified": news.updatedAt,
    "author": {
      "@type": "Person",
      "name": news.author?.name || "School Administration"
    },
    "publisher": {
      "@type": "Organization",
      "name": "School Portal",
      "logo": {
        "@type": "ImageObject",
        "url": "http://localhost:5000/logo.png"
      }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": window.location.href
    }
  } : null;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Structured Data for SEO */}
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      )}

      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{news.title}</h1>
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <span>By {news.author?.name || 'Admin'}</span>
                <span>•</span>
                <span>{new Date(news.publishedAt || news.createdAt).toLocaleDateString()}</span>
                <span>•</span>
                <span>{news.views} views</span>
              </div>
            </div>
            <div className="flex space-x-2">
              {news.tags?.map(tag => (
                <span key={tag} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Featured Image */}
      {news.featuredImage && (
        <div className="max-w-6xl mx-auto px-4 py-6">
          <img
            src={`http://localhost:5000/api/news/download/${news.featuredImage.filename}`}
            alt={news.title}
            className="w-full h-64 md:h-96 object-cover rounded-lg shadow-lg"
          />
        </div>
      )}

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {renderContentByLayout()}

        {/* Attachments */}
        {news.attachments && news.attachments.length > 0 && (
          <div className="mt-8 p-6 bg-white rounded-lg shadow">
            <h3 className="text-xl font-bold mb-4">Attachments</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {news.attachments.map((attachment, index) => (
                <a
                  key={index}
                  href={`http://localhost:5000/api/news/download/${attachment.filename}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition duration-200"
                >
                  <div className="text-2xl">
                    {attachment.mimetype.includes('pdf') ? '📄' :
                     attachment.mimetype.includes('word') ? '📝' :
                     attachment.mimetype.includes('image') ? '🖼️' : '📎'}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{attachment.originalName}</div>
                    <div className="text-sm text-gray-500">
                      {(attachment.size / 1024 / 1024).toFixed(2)} MB
                    </div>
                  </div>
                  <div className="text-blue-600">Download</div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Related Articles */}
        <div className="mt-8 p-6 bg-white rounded-lg shadow">
          <h3 className="text-xl font-bold mb-4">Related Articles</h3>
          <p className="text-gray-600">More articles coming soon...</p>
        </div>
      </div>
    </div>
  );
};

export default NewsDetail;