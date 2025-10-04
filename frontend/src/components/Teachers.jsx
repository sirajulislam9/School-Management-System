import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';

const Teachers = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    fetchTeachers();
  }, []);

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

  const fetchTeachers = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/teachers');
      setTeachers(sortTeachersByRank(response.data));
    } catch {
      setError('Failed to load teachers');
    } finally {
      setLoading(false);
    }
  };

  const handleViewProfile = (teacherId) => {
    navigate(`/teachers/${teacherId}`);
  };

  if (loading) return <div className="text-center mt-10">Loading teachers...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  return (
    <div className="bg-gray-100">
      {/* Hero Section */}
      <div className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">Meet Our Teachers</h1>
            <p className="text-xl text-blue-100 max-w-2xl mx-auto">
              Get to know our dedicated faculty members who are committed to providing quality education.
            </p>
            {user?.role === 'admin' && (
              <button
                onClick={() => setShowAddModal(true)}
                className="mt-6 bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition duration-300"
              >
                + Add Teacher
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Teachers Grid */}
      <div className="max-w-5xl mx-auto p-6">
        {teachers.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No teachers found</p>
          </div>
        ) : (
          <>
            {/* Principal and Vice Principal Section */}
            {(() => {
              const leadershipTeachers = teachers.filter(teacher =>
                teacher.rank === 'Principal' || teacher.rank === 'Vice Principal'
              );

              if (leadershipTeachers.length === 0) return null;

              return (
                <div className="mb-12">
                  <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Leadership Team</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 justify-items-center">
                    {leadershipTeachers.map((teacher) => (
                      <div key={teacher._id} className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition duration-300 border border-blue-100 w-full max-w-md">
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
                                {teacher.subjects.slice(0, 3).map((subject, index) => (
                                  <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                                    {subject}
                                  </span>
                                ))}
                                {teacher.subjects.length > 3 && (
                                  <span className="text-xs text-gray-500">+{teacher.subjects.length - 3} more</span>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Contact */}
                          <div className="text-sm text-gray-600 mb-4">
                            <p>📞 {teacher.contactNumber}</p>
                          </div>

                          {/* Action Button */}
                          <button
                            onClick={() => handleViewProfile(teacher._id)}
                            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition duration-300 font-medium"
                          >
                            View Profile
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Other Teachers Section */}
            {(() => {
              const otherTeachers = teachers.filter(teacher =>
                teacher.rank !== 'Principal' && teacher.rank !== 'Vice Principal'
              );

              if (otherTeachers.length === 0) return null;

              return (
                <div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Our Faculty</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 justify-items-center">
                    {otherTeachers.map((teacher) => (
                      <div key={teacher._id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition duration-300 w-full max-w-sm">
                        {/* Profile Photo */}
                        <div className="h-48 bg-gray-200 flex items-center justify-center">
                          {teacher.profilePhoto ? (
                            <img
                              src={`http://localhost:5000/api/teachers/photo/${teacher.profilePhoto.filename}`}
                              alt={teacher.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="text-6xl text-gray-400">👨‍🏫</div>
                          )}
                        </div>

                        {/* Teacher Info */}
                        <div className="p-6">
                          <h3 className="text-xl font-bold text-gray-800 mb-1">
                            {teacher.name}
                            {teacher.rank && (
                              <span className="text-sm font-medium text-gray-600 ml-2">({teacher.rank})</span>
                            )}
                          </h3>
                          <p className="text-blue-600 font-medium mb-2">{teacher.educationQualification}</p>
                          <p className="text-gray-600 text-sm mb-3">{teacher.researchSubject}</p>

                          {/* Subjects */}
                          {teacher.subjects && teacher.subjects.length > 0 && (
                            <div className="mb-3">
                              <p className="text-sm font-medium text-gray-700">Subjects:</p>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {teacher.subjects.slice(0, 3).map((subject, index) => (
                                  <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                                    {subject}
                                  </span>
                                ))}
                                {teacher.subjects.length > 3 && (
                                  <span className="text-xs text-gray-500">+{teacher.subjects.length - 3} more</span>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Contact */}
                          <div className="text-sm text-gray-600 mb-4">
                            <p>📞 {teacher.contactNumber}</p>
                          </div>

                          {/* Research Links */}
                          {teacher.researchProfileLinks && teacher.researchProfileLinks.length > 0 && (
                            <div className="mb-4">
                              <p className="text-sm font-medium text-gray-700 mb-2">Research Profiles:</p>
                              <div className="space-y-1">
                                {teacher.researchProfileLinks.slice(0, 2).map((link, index) => (
                                  <a
                                    key={index}
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-800 text-sm block truncate"
                                  >
                                    {link.title}
                                  </a>
                                ))}
                                {teacher.researchProfileLinks.length > 2 && (
                                  <span className="text-xs text-gray-500">+{teacher.researchProfileLinks.length - 2} more</span>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Action Button */}
                          <button
                            onClick={() => handleViewProfile(teacher._id)}
                            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-300"
                          >
                            View Profile
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </>
        )}
      </div>

      {/* Add Teacher Modal Placeholder */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Add New Teacher</h2>
            <p className="text-gray-600 mb-4">Teacher management form will be implemented here.</p>
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Teachers;