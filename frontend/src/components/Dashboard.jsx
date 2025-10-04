import { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContextValue';
import RoleSelectionModal from './RoleSelectionModal';
import axios from 'axios';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [notices, setNotices] = useState([]);
  const [news, setNews] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noticeFilter, setNoticeFilter] = useState('all');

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

  // Fetch notices, news, and teachers for all users (public content)
  useEffect(() => {
    const fetchContent = async () => {
      try {
        const [noticesRes, newsRes, teachersRes] = await Promise.all([
          axios.get('http://localhost:5000/api/notices'),
          axios.get('http://localhost:5000/api/news'),
          axios.get('http://localhost:5000/api/teachers')
        ]);
        setNotices(noticesRes.data);
        setNews(newsRes.data.filter(item => item.published));
        setTeachers(sortTeachersByRank(teachersRes.data));
      } catch (error) {
        console.error('Failed to fetch content:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, []);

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
    <div className="min-h-screen bg-gray-100">
      {/* Hero Section */}
      <div className="bg-blue-500 text-white p-8 text-center">
        <h1 className="text-3xl font-bold mb-4">Welcome to Our School</h1>
        <p>Rotating banner with: Academic achievements, Upcoming events, Urgent notices</p>
      </div>

      <div className="flex">
        {/* Notice Panel (Left Column) */}
        <div className="w-1/2 p-4">
          <h2 className="text-2xl font-bold mb-4">Notice Panel</h2>
          <div className="mb-4 flex flex-wrap gap-2">
            <button
              onClick={() => setNoticeFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition duration-200 ${
                noticeFilter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setNoticeFilter('academic')}
              className={`px-4 py-2 rounded-lg font-medium transition duration-200 ${
                noticeFilter === 'academic'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Academic
            </button>
            <button
              onClick={() => setNoticeFilter('general')}
              className={`px-4 py-2 rounded-lg font-medium transition duration-200 ${
                noticeFilter === 'general'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              General
            </button>
            <button
              onClick={() => setNoticeFilter('admin')}
              className={`px-4 py-2 rounded-lg font-medium transition duration-200 ${
                noticeFilter === 'admin'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Admin
            </button>
          </div>
          <div className="mb-4">
            <h3 className="font-bold">Recent Notices</h3>
          </div>
          <div className="h-96 overflow-y-auto border rounded-lg p-4 bg-white">
            {loading ? (
              <p>Loading notices...</p>
            ) : (
              <ul className="space-y-3">
                {notices
                  .filter(notice => noticeFilter === 'all' || notice.type === noticeFilter)
                  .map(notice => (
                    <li key={notice._id} className="border-b pb-3 last:border-b-0">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <strong className="text-gray-900">{notice.title}</strong>
                          <p className="text-sm text-gray-600 mt-1">{notice.content}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <span className={`inline-block px-2 py-1 text-xs rounded font-medium ${
                              notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                              notice.type === 'general' ? 'bg-green-100 text-green-800' :
                              notice.type === 'admin' ? 'bg-purple-100 text-purple-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {notice.type}
                            </span>
                            {notice.pinned && (
                              <span className="inline-block px-2 py-1 text-xs rounded bg-red-100 text-red-800 font-medium">
                                📌 Pinned
                              </span>
                            )}
                          </div>
                          {notice.attachments && notice.attachments.length > 0 && (
                            <div className="mt-2">
                              <div className="flex flex-wrap gap-1">
                                {notice.attachments.map((attachment, index) => (
                                  <a
                                    key={index}
                                    href={`http://localhost:5000/api/notices/download/${attachment.filename}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-xs bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition duration-200"
                                  >
                                    <span>📎</span>
                                    <span>{attachment.originalName}</span>
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                          {new Date(notice.createdAt || Date.now()).toLocaleDateString()}
                        </span>
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>

        {/* School News (Right Column) */}
        <div className="w-1/2 p-4">
          <h2 className="text-2xl font-bold mb-6">School News</h2>

          {news.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-6 mb-6">
                {news.slice(0, 6).map(item => (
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
                          'bg-gray-500 text-white'
                        }`}>
                          {item.type}
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-5">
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

              {news.length > 6 && (
                <div className="text-center">
                  <button
                    onClick={() => navigate('/news')}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200 font-medium shadow-md hover:shadow-lg"
                  >
                    View All News →
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
              <div className="text-5xl mb-4">📰</div>
              <h3 className="text-xl font-bold text-gray-600 mb-2">No News Yet</h3>
              <p className="text-gray-500 text-sm max-w-xs mx-auto">
                Latest news and updates will appear here as they are published.
              </p>
            </div>
          )}
        </div>
      </div>
            {/* Our Teachers Section */}
      {teachers.length > 0 && (
        <div className="bg-white py-12 px-4">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-800 mb-4">Meet Our Faculty</h2>
              <p className="text-gray-600 max-w-2xl mx-auto">
                Our dedicated teachers are committed to providing quality education and nurturing the next generation of leaders.
              </p>
            </div>

            {/* Principal and Vice Principal in 2-column grid */}
            {(() => {
              const leadershipTeachers = teachers.filter(teacher =>
                teacher.rank === 'Principal' || teacher.rank === 'Vice Principal'
              );

              if (leadershipTeachers.length > 0) {
                return (
                  <div className="mb-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 justify-items-center">
                      {leadershipTeachers.map((teacher) => (
                        <div key={teacher._id} className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg shadow-md hover:shadow-lg transition duration-300 overflow-hidden border border-blue-100 w-full max-w-md">
                          {/* Profile Photo */}
                          <div className="h-56 bg-gradient-to-br from-blue-100 to-indigo-200 flex items-center justify-center">
                            {teacher.profilePhoto ? (
                              <img
                                src={`http://localhost:5000/api/teachers/photo/${teacher.profilePhoto.filename}`}
                                alt={teacher.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="text-7xl text-blue-400">👨‍🏫</div>
                            )}
                          </div>

                          {/* Teacher Info */}
                          <div className="p-6">
                            <h3 className="text-2xl font-bold text-gray-800 mb-1">
                              {teacher.name}
                              <span className="text-lg font-semibold text-blue-600 ml-2">({teacher.rank})</span>
                            </h3>
                            <p className="text-blue-600 font-medium mb-3">{teacher.educationQualification}</p>
                            <p className="text-gray-600 text-sm mb-4">{teacher.researchSubject}</p>

                            {/* Subjects */}
                            {teacher.subjects && teacher.subjects.length > 0 && (
                              <div className="mb-4">
                                <p className="text-sm font-medium text-gray-700">Subjects:</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {teacher.subjects.slice(0, 2).map((subject, index) => (
                                    <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                                      {subject}
                                    </span>
                                  ))}
                                  {teacher.subjects.length > 2 && (
                                    <span className="text-xs text-gray-500">+{teacher.subjects.length - 2} more</span>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Contact */}
                            <div className="text-sm text-gray-600">
                              <p>📞 {teacher.contactNumber}</p>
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

            {/* Meet Our Teachers Button */}
            <div className="text-center">
              <button
                onClick={() => navigate('/meet-our-teachers')}
                className="inline-flex items-center px-8 py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition duration-300 shadow-md hover:shadow-lg text-lg"
              >
                View All Teachers
                <span className="ml-2">→</span>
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