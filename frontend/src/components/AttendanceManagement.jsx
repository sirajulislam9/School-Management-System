import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';

const AttendanceManagement = () => {
  const { user } = useContext(AuthContext);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Fetch teacher's classes and subjects
  useEffect(() => {
    const fetchTeacherData = async () => {
      try {
        const classesRes = await axios.get('http://localhost:5000/api/classes', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });

        // Filter classes where teacher is assigned
        const teacherClasses = classesRes.data.filter(cls =>
          cls.teacherAssignments?.some(ta => ta.teacher._id === user._id)
        );

        setClasses(teacherClasses);
      } catch (error) {
        console.error('Error fetching data:', error);
        setMessage('Failed to load data');
      }
    };

    if (user) fetchTeacherData();
  }, [user]);

  // Fetch students when class is selected
  useEffect(() => {
    const fetchStudents = async () => {
      if (!selectedClass) {
        setStudents([]);
        return;
      }

      try {
        setLoading(true);
        const response = await axios.get(`http://localhost:5000/api/classes/${selectedClass}`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        setStudents(response.data.students || []);
      } catch (error) {
        console.error('Error fetching students:', error);
        setStudents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, [selectedClass]);

  // Check if attendance already exists for selected date/class/subject
  useEffect(() => {
    const checkExistingAttendance = async () => {
      if (!selectedClass || !selectedSubject || !selectedDate) return;

      try {
        const response = await axios.get('http://localhost:5000/api/attendance/teacher/classes', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
          params: { date: selectedDate }
        });

        const existingRecord = response.data.find(att =>
          att.class._id === selectedClass && att.subject._id === selectedSubject
        );

        if (existingRecord) {
          // Initialize attendance records from existing data
          const records = {};
          existingRecord.records.forEach(record => {
            records[record.student] = record.status;
          });
          setAttendanceRecords(records);
          setMessage('Attendance already marked for this date. You can edit within 24 hours.');
        } else {
          // Reset to default (all present)
          const records = {};
          students.forEach(student => {
            records[student._id] = 'present';
          });
          setAttendanceRecords(records);
          setMessage('');
        }
      } catch (error) {
        console.error('Error checking existing attendance:', error);
        // Reset to default
        const records = {};
        students.forEach(student => {
          records[student._id] = 'present';
        });
        setAttendanceRecords(records);
      }
    };

    if (students.length > 0) {
      checkExistingAttendance();
    }
  }, [selectedClass, selectedSubject, selectedDate, students]);

  const handleAttendanceChange = (studentId, status) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass || !selectedSubject || !selectedDate) {
      setMessage('Please select class, subject, and date');
      return;
    }

    try {
      setSaving(true);
      setMessage('');

      const records = Object.entries(attendanceRecords).map(([studentId, status]) => ({
        student: studentId,
        status
      }));

      await axios.post('http://localhost:5000/api/attendance/mark', {
        class: selectedClass,
        subject: selectedSubject,
        date: selectedDate,
        records
      }, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });

      setMessage('Attendance saved successfully!');
    } catch (error) {
      console.error('Error saving attendance:', error);
      setMessage(error.response?.data?.error || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const getAvailableSubjects = () => {
    if (!selectedClass) return [];

    const classData = classes.find(cls => cls._id === selectedClass);
    if (!classData) return [];

    return classData.teacherAssignments
      ?.filter(ta => ta.teacher._id === user._id)
      ?.map(ta => ta.subject) || [];
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Mark Attendance</h2>

        {/* Selection Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Class *
            </label>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedSubject('');
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Choose a class</option>
              {classes.map(cls => (
                <option key={cls._id} value={cls._id}>
                  Class {cls.level} - Section {cls.section}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Subject *
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={!selectedClass}
              required
            >
              <option value="">Choose a subject</option>
              {getAvailableSubjects().map(subject => (
                <option key={subject._id} value={subject._id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date *
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>

        {/* Message Display */}
        {message && (
          <div className={`p-4 rounded-md mb-4 ${
            message.includes('successfully') ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
          }`}>
            {message}
          </div>
        )}

        {/* Students List */}
        {selectedClass && selectedSubject && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-800">
                Students ({students.length})
              </h3>
              <button
                onClick={handleSaveAttendance}
                disabled={saving || students.length === 0}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-600 mt-2">Loading students...</p>
              </div>
            ) : students.length > 0 ? (
              <div className="space-y-2">
                {students.map(student => (
                  <div key={student._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                        {student.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{student.name}</p>
                        <p className="text-sm text-gray-600">Roll: {student.rollNumber}</p>
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleAttendanceChange(student._id, 'present')}
                        className={`px-4 py-2 rounded-md text-sm font-medium ${
                          attendanceRecords[student._id] === 'present'
                            ? 'bg-green-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Present
                      </button>
                      <button
                        onClick={() => handleAttendanceChange(student._id, 'absent')}
                        className={`px-4 py-2 rounded-md text-sm font-medium ${
                          attendanceRecords[student._id] === 'absent'
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Absent
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No students found in this class
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceManagement;