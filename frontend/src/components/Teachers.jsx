import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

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

    // GSAP animations
    gsap.fromTo('.teacher-card',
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

    gsap.fromTo('.leadership-card',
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
        stagger: 0.2,
        ease: 'back.out(1.7)',
        delay: 0.4
      }
    );
  }, [fetchTeachers]);


  if (loading) return <div className="text-center mt-10">Loading teachers...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  return (
    <motion.div
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-green-400/20 to-teal-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-blue-400/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-purple-400/10 rounded-full blur-3xl"></div>
      </div>

      <div className="flex-1 relative z-10 p-4 lg:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Hero Section */}
          <motion.div
            className="bg-gradient-to-r from-green-600 via-teal-600 to-blue-700 text-white py-20 rounded-3xl shadow-2xl mb-12 relative overflow-hidden"
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="absolute inset-0 bg-black/10"></div>
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <motion.h1
                  className="text-5xl font-bold mb-6 bg-gradient-to-r from-white to-green-100 bg-clip-text text-transparent"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                >
                  👨‍🏫 Meet Our Teachers
                </motion.h1>
                <motion.p
                  className="text-xl text-green-100 max-w-3xl mx-auto leading-relaxed"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6, duration: 0.6 }}
                >
                  Get to know our dedicated faculty members who are committed to providing quality education and nurturing young minds.
                </motion.p>
              </div>
            </div>
          </motion.div>

          {/* Teachers Grid */}
          <div className="max-w-7xl mx-auto">
            {teachers.length === 0 ? (
              <motion.div
                className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300/50 shadow-xl"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8 }}
              >
                <div className="text-6xl mb-6">👨‍🏫</div>
                <h3 className="text-2xl font-bold text-gray-600 mb-4">No Teachers Found</h3>
                <p className="text-gray-500 text-base max-w-md mx-auto leading-relaxed">
                  No teachers have been added to the system yet.
                </p>
              </motion.div>
            ) : (
              <>
                {/* Principal and Vice Principal Section */}
                {(() => {
                  const leadershipTeachers = teachers.filter(teacher =>
                    teacher.rank === 'Principal' || teacher.rank === 'Vice Principal'
                  );

                  if (leadershipTeachers.length === 0) return null;

                  return (
                    <motion.div
                      className="mb-16"
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.8 }}
                    >
                      <motion.h2
                        className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-12 text-center"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.9 }}
                      >
                        👑 Leadership Team
                      </motion.h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 justify-items-center">
                        {leadershipTeachers.map((teacher, index) => (
                          <motion.div
                            key={teacher._id}
                            className="leadership-card bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden hover:shadow-3xl transition-all duration-300 border border-white/20 w-full max-w-md"
                            initial={{ opacity: 0, y: 30, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ delay: index * 0.2, duration: 0.6 }}
                            whileHover={{ scale: 1.02, y: -10 }}
                          >
                            {/* Profile Photo */}
                            <div className="h-64 bg-gradient-to-br from-blue-400/20 to-indigo-500/20 flex items-center justify-center relative overflow-hidden">
                              {teacher.profilePhoto ? (
                                <img
                                  src={`http://localhost:5000/api/teachers/photo/${teacher.profilePhoto.filename}`}
                                  alt={teacher.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="text-8xl text-blue-400 drop-shadow-lg">👨‍🏫</div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                            </div>

                            {/* Teacher Info */}
                            <div className="p-8 text-center relative">
                              <div className="absolute -top-6 left-1/2 transform -translate-x-1/2">
                                <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                                  <span className="text-white text-lg">👑</span>
                                </div>
                              </div>
                              <h3 className="text-2xl font-bold text-gray-800 mb-2 mt-4">
                                {teacher.name}
                              </h3>
                              <div className="inline-block bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-full text-sm font-semibold mb-4">
                                {teacher.rank}
                              </div>
                              <p className="text-blue-600 font-semibold mb-3 text-lg">{teacher.educationQualification}</p>
                              <p className="text-gray-600 text-sm mb-6 leading-relaxed">{teacher.researchSubject}</p>

                              {/* Contact */}
                              <div className="bg-gray-50/80 backdrop-blur-sm rounded-2xl p-4">
                                <div className="flex items-center justify-center space-x-2 text-gray-700">
                                  <span className="text-lg">📞</span>
                                  <span className="font-medium">{teacher.contactNumber}</span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  );
                })()}

                {/* Other Teachers Section */}
                {(() => {
                  const otherTeachers = teachers.filter(teacher =>
                    teacher.rank !== 'Principal' && teacher.rank !== 'Vice Principal'
                  );

                  if (otherTeachers.length === 0) return null;

                  return (
                    <motion.div
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1.0 }}
                    >
                      <motion.h2
                        className="text-4xl font-bold bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent mb-12 text-center"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 1.1 }}
                      >
                        🎓 Our Faculty
                      </motion.h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 justify-items-center">
                        {otherTeachers.map((teacher, index) => (
                          <motion.div
                            key={teacher._id}
                            className="teacher-card bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden hover:shadow-3xl transition-all duration-300 border border-white/20 w-full max-w-sm"
                            initial={{ opacity: 0, y: 30, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ delay: index * 0.15, duration: 0.6 }}
                            whileHover={{ scale: 1.02, y: -10 }}
                          >
                            {/* Profile Photo */}
                            <div className="h-56 bg-gradient-to-br from-green-400/20 to-teal-500/20 flex items-center justify-center relative overflow-hidden">
                              {teacher.profilePhoto ? (
                                <img
                                  src={`http://localhost:5000/api/teachers/photo/${teacher.profilePhoto.filename}`}
                                  alt={teacher.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="text-7xl text-green-400 drop-shadow-lg">👨‍🏫</div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent"></div>
                            </div>

                            {/* Teacher Info */}
                            <div className="p-6">
                              <h3 className="text-xl font-bold text-gray-800 mb-2">
                                {teacher.name}
                              </h3>
                              {teacher.rank && (
                                <div className="inline-block bg-gradient-to-r from-green-500 to-teal-500 text-white px-3 py-1 rounded-full text-sm font-medium mb-3">
                                  {teacher.rank}
                                </div>
                              )}
                              <p className="text-green-600 font-semibold mb-3">{teacher.educationQualification}</p>
                              <p className="text-gray-600 text-sm mb-4 leading-relaxed">{teacher.researchSubject}</p>

                              {/* Contact */}
                              <div className="bg-gray-50/80 backdrop-blur-sm rounded-2xl p-3">
                                <div className="flex items-center space-x-2 text-gray-700">
                                  <span className="text-lg">📞</span>
                                  <span className="font-medium text-sm">{teacher.contactNumber}</span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  );
                })()}
              </>
            )}
          </div>

        </div>
      </div>
    </motion.div>
  );
};

export default Teachers;