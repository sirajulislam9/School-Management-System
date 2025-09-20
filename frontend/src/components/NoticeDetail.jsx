import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const NoticeDetail = () => {
  const { id } = useParams();
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchNotice = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/notices');
        const foundNotice = response.data.find(n => n._id === id);
        if (foundNotice) {
          setNotice(foundNotice);
        } else {
          setError('Notice not found');
        }
      } catch (err) {
        console.error('Error fetching notice:', err);
        setError('Notice not found');
      } finally {
        setLoading(false);
      }
    };

    fetchNotice();
  }, [id]);

  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;
  if (!notice) return <div className="text-center mt-10">Notice not found</div>;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{notice.title}</h1>
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <span className={`px-2 py-1 rounded text-sm ${
                  notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                  notice.type === 'teacher' ? 'bg-green-100 text-green-800' :
                  'bg-purple-100 text-purple-800'
                }`}>
                  {notice.type}
                </span>
                {notice.pinned && (
                  <span className="px-2 py-1 rounded text-sm bg-red-100 text-red-800">
                    📌 Pinned
                  </span>
                )}
                <span>•</span>
                <span>{new Date(notice.createdAt || Date.now()).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white p-8 rounded-lg shadow">
          <div className="prose prose-lg max-w-none">
            <div className="whitespace-pre-wrap text-gray-800 leading-relaxed">
              {notice.content}
            </div>
          </div>

          {/* Attachments */}
          {notice.attachments && notice.attachments.length > 0 && (
            <div className="mt-8 pt-8 border-t border-gray-200">
              <h3 className="text-xl font-bold mb-4 text-gray-900">Attachments</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {notice.attachments.map((attachment, index) => (
                  <a
                    key={index}
                    href={`http://localhost:5000/api/notices/download/${attachment.filename}`}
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
                    <div className="text-blue-600 font-medium">Download</div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Related Notices */}
        <div className="mt-8 p-6 bg-white rounded-lg shadow">
          <h3 className="text-xl font-bold mb-4">Related Notices</h3>
          <p className="text-gray-600">More notices coming soon...</p>
        </div>
      </div>
    </div>
  );
};

export default NoticeDetail;