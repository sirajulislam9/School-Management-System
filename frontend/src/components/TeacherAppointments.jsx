import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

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

  const detectConflicts = useCallback((classesData) => {
    try {
      const conflictList = [];

      // Check for teachers assigned to multiple classes at the same time
      const teacherSchedule = {};

      classesData.forEach(cls => {
        cls.teacherAssignments?.forEach(assignment => {
          const teacherId = assignment.teacher._id || assignment.teacher;
          const subjectId = assignment.subject._id || assignment.subject;

          if (!teacherSchedule[teacherId]) {
            teacherSchedule[teacherId] = {};
          }

          // For now, we'll check for multiple assignments to same subject across classes
          // In a real system, you'd check actual time conflicts based on routines
          if (teacherSchedule[teacherId][subjectId]) {
            conflictList.push({
              type: 'duplicate_subject',
              teacher: assignment.teacher.name,
              subject: assignment.subject.name,
              classes: [teacherSchedule[teacherId][subjectId], cls.level]
            });
          } else {
            teacherSchedule[teacherId][subjectId] = cls.level;
          }
        });
      });

      setConflicts(conflictList);
    } catch (error) {
      console.error('Error detecting conflicts:', error);
    }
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

  const getAvailableTeachers = (subjectId) => {
    if (!subjectId) return teachers;

    const filteredTeachers = teachers.filter(teacher => {
      if (!teacher.subjects || !Array.isArray(teacher.subjects)) {
        return false;
      }
      // Handle both populated Subject objects and ObjectId strings
      return teacher.subjects.some(sub => {
        const subId = sub._id || sub;
        return subId.toString() === subjectId.toString();
      });
    });

    return filteredTeachers;
  };

  const filteredClasses = selectedClass
    ? classes.filter(cls => cls.level === selectedClass)
    : classes;

  if (loading) return <div className="text-center mt-10">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Teacher Appointments Management</h2>
        <div className="flex space-x-4">
          <button
            onClick={() => setShowWorkloadView(!showWorkloadView)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            {showWorkloadView ? 'Hide Workload' : 'View Workload'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Class</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls._id} value={cls.level}>Class {cls.level}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setSelectedClass('')}
            className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
          >
            Clear Filter
          </button>
        </div>
      </div>

      {/* Conflicts Alert */}
      {conflicts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-red-800 mb-2">⚠️ Conflicts Detected</h3>
          <div className="space-y-2">
            {conflicts.map((conflict, index) => (
              <div key={index} className="text-sm text-red-700">
                <strong>{conflict.teacher}</strong> is assigned to <strong>{conflict.subject}</strong> in multiple classes: {conflict.classes.join(', ')}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Workload View */}
      {showWorkloadView && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-bold mb-4">Teacher Workload Overview</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.values(teacherWorkload).map((workload) => (
              <div key={workload.teacher?._id || `workload-${workload.teacher?.name || 'unknown'}`} className="border rounded-lg p-4">
                <h4 className="font-semibold text-lg mb-2">{workload.teacher?.name || 'Unknown Teacher'}</h4>
                <div className="text-sm text-gray-600 space-y-1">
                  <p><strong>Subjects:</strong> {workload.totalSubjects}</p>
                  <p><strong>Classes:</strong> {workload.totalClasses}</p>
                  <div className="mt-2">
                    <p className="font-medium">Assignments:</p>
                    <ul className="list-disc list-inside text-xs">
                      {workload.assignments.slice(0, 3).map((assignment, idx) => (
                        <li key={idx}>{assignment.subject} (Class {assignment.class})</li>
                      ))}
                      {workload.assignments.length > 3 && (
                        <li className="text-gray-500">+{workload.assignments.length - 3} more</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Appointments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClasses.map(cls => (
          <div key={cls._id} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-bold mb-4">Class {cls.level}</h3>

            <div className="space-y-4">
              {cls.subjects && cls.subjects.length > 0 ? (
                cls.subjects.map(subject => {
                  // Handle both populated objects and IDs
                  const subjectId = subject._id || subject;
                  const subjectName = subject.name || 'Unknown Subject';

                  const assignment = cls.teacherAssignments?.find(ta =>
                    (ta.subject._id || ta.subject) === subjectId
                  );
                  const availableTeachersForSubject = getAvailableTeachers(subjectId);

                  return (
                    <div key={subjectId} className="border rounded-lg p-3">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium">{subjectName}</span>
                        {assignment ? (
                          <span className="text-green-600 text-sm">✓ Assigned</span>
                        ) : (
                          <span className="text-red-600 text-sm">✗ Not Assigned</span>
                        )}
                      </div>

                      <select
                        value={assignment?.teacher?._id || assignment?.teacher || ''}
                        onChange={(e) => handleTeacherAssignment(cls._id, subjectId, e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option value="">Select Teacher</option>
                        {availableTeachersForSubject.map(teacher => (
                          <option key={teacher._id} value={teacher._id}>
                            {teacher.name} ({teacher.rank})
                          </option>
                        ))}
                      </select>

                      {assignment && (
                        <p className="text-sm text-gray-600 mt-1">
                          Assigned to: {assignment.teacher?.name || 'Unknown Teacher'}
                        </p>
                      )}

                      {availableTeachersForSubject.length === 0 && (
                        <p className="text-xs text-orange-600 mt-1">
                          No qualified teachers available for this subject
                        </p>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>No subjects assigned to this class</p>
                  <p className="text-sm mt-2">Add subjects to the class first</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredClasses.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
          <div className="text-5xl mb-4">🏫</div>
          <h3 className="text-xl font-bold text-gray-600 mb-2">No Classes Found</h3>
          <p className="text-gray-500 text-sm max-w-xs mx-auto">
            {selectedClass ? 'No classes match your filter.' : 'Create classes first to manage teacher appointments.'}
          </p>
        </div>
      )}
    </div>
  );
};

export default TeacherAppointments;