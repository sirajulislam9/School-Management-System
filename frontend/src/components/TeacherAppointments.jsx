import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const TeacherAppointments = () => {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState('');
  const [teacherWorkload, setTeacherWorkload] = useState({});
  const [conflicts, setConflicts] = useState([]);
  const [showWorkloadView, setShowWorkloadView] = useState(false);

  const calculateTeacherWorkload = useCallback((classesData) => {
    try {
      const workload = {};

      classesData.forEach(cls => {
        cls.teacherAssignments?.forEach(assignment => {
          const teacherId = assignment.teacher._id || assignment.teacher;
          if (!workload[teacherId]) {
            const teacher = teachers.find(t => t._id === teacherId || t.user._id === teacherId);
            workload[teacherId] = {
              teacher: teacher,
              assignments: [],
              totalSubjects: 0,
              totalClasses: 0
            };
          }
          workload[teacherId].assignments.push({
            class: cls.level,
            subject: assignment.subject.name
          });
          workload[teacherId].totalSubjects += 1;
          workload[teacherId].totalClasses += 1;
        });
      });

      setTeacherWorkload(workload);
    } catch (error) {
      console.error('Error calculating teacher workload:', error);
    }
  }, [teachers]);

  const detectConflicts = useCallback(() => {
    // Teachers can be appointed to multiple classes without conflicts
    // Conflict detection disabled as per requirements
    setConflicts([]);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const [classesRes, teachersRes] = await Promise.all([
        axios.get('http://localhost:5000/api/classes', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/teachers/admin', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);


      setClasses(classesRes.data);
      setTeachers(teachersRes.data);

      // Calculate workload and detect conflicts after state updates
      setTimeout(() => {
        calculateTeacherWorkload(classesRes.data);
        detectConflicts(classesRes.data);
      }, 0);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, [calculateTeacherWorkload, detectConflicts]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleTeacherAssignment = async (classId, subjectId, teacherId) => {
    try {
      const token = localStorage.getItem('token');
      if (teacherId) {
        // Assign teacher
        await axios.post(`http://localhost:5000/api/classes/${classId}/teacher-appointments`, {
          subject: subjectId,
          teacher: teacherId
        }, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      } else {
        // Remove assignment - find the assignment ID first
        const cls = classes.find(c => c._id === classId);
        const assignment = cls.teacherAssignments?.find(ta => ta.subject._id === subjectId || ta.subject === subjectId);
        if (assignment) {
          await axios.delete(`http://localhost:5000/api/classes/${classId}/teacher-appointments/${assignment._id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
        }
      }

      // Refresh data
      await fetchData();
    } catch (error) {
      console.error('Error updating teacher assignment:', error);
      alert('Failed to update teacher assignment');
    }
  };

  const getAvailableTeachers = () => {
    // Return all teachers except Principal and Vice Principal since they don't teach subjects
    return teachers.filter(teacher => teacher.rank !== 'Principal' && teacher.rank !== 'Vice Principal');
  };

  const filteredClasses = selectedClass
    ? classes.filter(cls => cls.level === selectedClass)
    : classes;

  if (loading) return <div className="text-center mt-10">Loading...</div>;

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
          <div className="flex justify-between items-center mb-8">
            <motion.h2
              className="text-4xl font-bold bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              👨‍🏫 Teacher Appointments Management
            </motion.h2>
            <motion.div
              className="flex space-x-4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <motion.button
                onClick={() => setShowWorkloadView(!showWorkloadView)}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {showWorkloadView ? '👁️ Hide Workload' : '📊 View Workload'}
              </motion.button>
            </motion.div>
          </div>

          {/* Filters */}
          <motion.div
            className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="flex flex-wrap gap-6 items-end">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">🎓 Filter by Class</label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-500 bg-white/50 backdrop-blur-sm"
                >
                  <option value="">All Classes</option>
                  {classes.map(cls => (
                    <option key={cls._id} value={cls.level}>Class {cls.level}</option>
                  ))}
                </select>
              </div>
              <motion.button
                onClick={() => setSelectedClass('')}
                className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-2xl hover:from-gray-600 hover:to-gray-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                🧹 Clear Filter
              </motion.button>
            </div>
          </motion.div>

          {/* Conflicts Alert */}
          {conflicts.length > 0 && (
            <motion.div
              className="bg-red-500/10 backdrop-blur-xl border border-red-200/50 rounded-3xl p-6 shadow-xl"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-red-500 rounded-2xl flex items-center justify-center">
                  <span className="text-white text-lg">⚠️</span>
                </div>
                <h3 className="text-xl font-bold text-red-800">Conflicts Detected</h3>
              </div>
              <div className="space-y-3">
                {conflicts.map((conflict, index) => (
                  <motion.div
                    key={index}
                    className="bg-red-50/80 backdrop-blur-sm border border-red-200/30 rounded-2xl p-4"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="text-sm text-red-700">
                      <strong className="text-red-800">{conflict.teacher}</strong> is assigned to <strong className="text-red-800">{conflict.subject}</strong> in multiple classes: <span className="font-medium">{conflict.classes.join(', ')}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Workload View */}
          {showWorkloadView && (
            <motion.div
              className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20 mb-8"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center">
                  <span className="text-white text-lg">📊</span>
                </div>
                <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Teacher Workload Overview</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.values(teacherWorkload).map((workload, index) => (
                  <motion.div
                    key={workload.teacher?._id || `workload-${workload.teacher?.name || 'unknown'}`}
                    className="workload-card bg-gradient-to-br from-white to-blue-50/50 backdrop-blur-sm p-6 rounded-3xl shadow-xl border border-white/30 hover:shadow-2xl transition-all duration-300"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1, duration: 0.3 }}
                    whileHover={{ scale: 1.01 }}
                  >
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg">
                        <span className="text-white text-lg">👨‍🏫</span>
                      </div>
                      <h4 className="font-bold text-lg text-gray-800">{workload.teacher?.name || 'Unknown Teacher'}</h4>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center bg-white/60 rounded-2xl p-3">
                        <span className="font-medium text-gray-700">📚 Subjects:</span>
                        <span className="font-bold text-blue-600">{workload.totalSubjects}</span>
                      </div>
                      <div className="flex justify-between items-center bg-white/60 rounded-2xl p-3">
                        <span className="font-medium text-gray-700">🏫 Classes:</span>
                        <span className="font-bold text-green-600">{workload.totalClasses}</span>
                      </div>
                      <div className="bg-white/60 rounded-2xl p-3">
                        <p className="font-medium text-gray-700 mb-2">📋 Assignments:</p>
                        <ul className="space-y-1">
                          {workload.assignments.slice(0, 3).map((assignment, idx) => (
                            <li key={idx} className="text-sm text-gray-600 flex items-center space-x-2">
                              <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                              <span>{assignment.subject} (Class {assignment.class})</span>
                            </li>
                          ))}
                          {workload.assignments.length > 3 && (
                            <li className="text-sm text-gray-500 italic">
                              +{workload.assignments.length - 3} more assignments
                            </li>
                          )}
                        </ul>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Appointments Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredClasses.map((cls, index) => (
              <motion.div
                key={cls._id}
                className="teacher-card bg-white/95 backdrop-blur-xl p-4 rounded-3xl shadow-2xl border border-white/20 hover:shadow-3xl transition-all duration-300"
                whileHover={{ scale: 1.01 }}
              >
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🏫</span>
                  </div>
                  <h3 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent">Class {cls.level}</h3>
                </div>

                <div className="space-y-4">
                  {cls.subjects && cls.subjects.length > 0 ? (
                    cls.subjects.map(subject => {
                      // Handle both populated objects and IDs
                      const subjectId = subject._id || subject;
                      const subjectName = subject.name || 'Unknown Subject';

                      const assignment = cls.teacherAssignments?.find(ta =>
                        (ta.subject._id || ta.subject) === subjectId
                      );
                      const availableTeachersForSubject = getAvailableTeachers();

                      return (
                        <motion.div
                          key={subjectId}
                          className="bg-gradient-to-r from-white to-green-50/30 backdrop-blur-sm border border-white/40 rounded-2xl p-4 hover:shadow-lg transition-all duration-300"
                          whileHover={{ scale: 1.01 }}
                        >
                          <div className="flex justify-between items-center mb-3">
                            <span className="font-semibold text-gray-800">{subjectName}</span>
                            {assignment ? (
                              <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full font-medium">✓ Assigned</span>
                            ) : (
                              <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full font-medium">✗ Not Assigned</span>
                            )}
                          </div>

                          <select
                            value={assignment?.teacher?._id || assignment?.teacher || ''}
                            onChange={(e) => handleTeacherAssignment(cls._id, subjectId, e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-500 bg-white/70 backdrop-blur-sm text-sm transition-all duration-300"
                          >
                            <option value="">👨‍🏫 Select Teacher</option>
                            {availableTeachersForSubject.map(teacher => (
                              <option key={teacher._id} value={teacher.user._id}>
                                {teacher.name} ({teacher.rank})
                              </option>
                            ))}
                          </select>

                          {assignment && (
                            <p className="text-sm text-gray-600 mt-2 flex items-center space-x-2">
                              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                              <span>Assigned to: <strong>{assignment.teacher?.name || assignment.teacher?.user?.name || 'Unknown Teacher'}</strong></span>
                            </p>
                          )}

                          {availableTeachersForSubject.length === 0 && (
                            <p className="text-xs text-orange-600 mt-2 flex items-center space-x-2">
                              <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                              <span>No teachers available</span>
                            </p>
                          )}
                        </motion.div>
                      );
                    })
                  ) : (
                    <div className="text-center py-12 bg-gray-50/50 backdrop-blur-sm rounded-2xl border-2 border-dashed border-gray-300">
                      <div className="text-4xl mb-4">📚</div>
                      <h4 className="text-lg font-semibold text-gray-600 mb-2">No Subjects Assigned</h4>
                      <p className="text-sm text-gray-500">Add subjects to this class first</p>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {filteredClasses.length === 0 && (
            <motion.div
              className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-dashed border-gray-300/50 shadow-xl"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.8 }}
            >
              <div className="text-6xl mb-6">🏫</div>
              <h3 className="text-2xl font-bold text-gray-600 mb-4">No Classes Found</h3>
              <p className="text-gray-500 text-base max-w-md mx-auto leading-relaxed">
                {selectedClass ? 'No classes match your current filter.' : 'Create classes first to manage teacher appointments.'}
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default TeacherAppointments;