import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const Teachers = () => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  const fetchTeachers = useCallback(async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/teachers');
      setTeachers(sortTeachersByRank(response.data));
    } catch {
      setError('Failed to load teachers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);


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
                        <div className="p-6 text-center">
                          <h3 className="text-2xl font-bold text-gray-800 mb-1">
                            {teacher.name}
                            <span className="text-lg font-semibold text-blue-600 ml-2">({teacher.rank})</span>
                          </h3>
                          <p className="text-blue-600 font-medium mb-3">{teacher.educationQualification}</p>
                          <p className="text-gray-600 text-sm mb-4">{teacher.researchSubject}</p>

                          {/* Contact */}
                          <div className="text-sm text-gray-600 mb-4">
                            <p>📞 {teacher.contactNumber}</p>
                          </div>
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
                <div className="text-center">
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

                          {/* Contact */}
                          <div className="text-sm text-gray-600 mb-4">
                            <p>📞 {teacher.contactNumber}</p>
                          </div>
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

    </div>
  );
};

export default Teachers;