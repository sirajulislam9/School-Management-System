import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';

const AttendanceManagement = () => {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('mark');
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [monthlyReports, setMonthlyReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [biometricMode, setBiometricMode] = useState(false);
  const [originalAttendanceRecords, setOriginalAttendanceRecords] = useState({});
  const [hasChanges, setHasChanges] = useState(false);
  const [lastModified, setLastModified] = useState(null);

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

  // Fetch attendance history when viewing records
  useEffect(() => {
    const fetchAttendanceHistory = async () => {
      if (activeTab !== 'view' || !selectedClass || !selectedSubject) return;

      try {
        setLoading(true);
        const response = await axios.get('http://localhost:5000/api/attendance/teacher/classes', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
          params: { date: selectedDate }
        });

        const classAttendance = response.data.filter(att =>
          att.class._id === selectedClass && att.subject_id === selectedSubject
        );

        setAttendanceHistory(classAttendance);
      } catch (error) {
        console.error('Error fetching attendance history:', error);
        setAttendanceHistory([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendanceHistory();
  }, [activeTab, selectedClass, selectedSubject, selectedDate]);

  // Fetch monthly reports
  useEffect(() => {
    const fetchMonthlyReports = async () => {
      if (activeTab !== 'reports') return;

      try {
        setLoading(true);
        await axios.post('http://localhost:5000/api/attendance/generate-reports', {
          month: selectedMonth,
          year: selectedYear
        }, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });

        // Fetch the generated reports - Note: This endpoint returns CSV, we need to parse it
        const reportsRes = await axios.get('http://localhost:5000/api/attendance/export/csv', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
          params: { month: selectedMonth, year: selectedYear }
        });

        // Parse CSV data (simplified - in production you'd use a proper CSV parser)
        const csvData = reportsRes.data;
        const lines = csvData.split('\n').filter(line => line.trim());
        const headers = lines[0].split(',');
        const reports = lines.slice(1).map(line => {
          const values = line.split(',');
          return headers.reduce((obj, header, index) => {
            obj[header.toLowerCase().replace(/"/g, '').trim()] = values[index]?.replace(/"/g, '').trim();
            return obj;
          }, {});
        });

        setMonthlyReports(reports || []);
        setMessage('Monthly reports generated successfully');
      } catch (error) {
        console.error('Error fetching monthly reports:', error);
        setMonthlyReports([]);
        setMessage('Failed to generate reports');
      } finally {
        setLoading(false);
      }
    };

    fetchMonthlyReports();
  }, [activeTab, selectedMonth, selectedYear]);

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
          att.class._id === selectedClass && att.subject_id === selectedSubject
        );

        if (existingRecord) {
          // Initialize attendance records from existing data
          const records = {};
          existingRecord.records.forEach(record => {
            records[record.student] = record.status;
          });
          setAttendanceRecords(records);
          setOriginalAttendanceRecords({...records});
          setLastModified(existingRecord.updatedAt || existingRecord.createdAt);
          setHasChanges(false);
          setMessage('Attendance already marked for this date. You can edit within 24 hours.');
        } else {
          // Reset to default (all present)
          const records = {};
          students.forEach(student => {
            records[student._id] = 'present';
          });
          setAttendanceRecords(records);
          setOriginalAttendanceRecords({...records});
          setLastModified(null);
          setHasChanges(false);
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
    setAttendanceRecords(prev => {
      const newRecords = {
        ...prev,
        [studentId]: status
      };

      // Check if there are changes compared to original
      const hasAnyChanges = Object.keys(newRecords).some(studentId =>
        newRecords[studentId] !== originalAttendanceRecords[studentId]
      );
      setHasChanges(hasAnyChanges);

      return newRecords;
    });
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
      setOriginalAttendanceRecords({...attendanceRecords});
      setLastModified(new Date());
      setHasChanges(false);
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

  const generateQRCode = () => {
    if (!selectedClass || !selectedSubject || !selectedDate) {
      setMessage('Please select class, subject, and date first');
      return;
    }

    const qrData = JSON.stringify({
      class: selectedClass,
      subject: selectedSubject,
      date: selectedDate,
      teacher: user._id,
      type: 'attendance'
    });

    // In a real implementation, you'd use a QR code library
    setQrCode(qrData);
    setMessage('QR Code generated for attendance marking');
  };

  const exportReports = async (format) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/attendance/export/${format}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        params: { month: selectedMonth, year: selectedYear },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `attendance-reports-${selectedMonth}-${selectedYear}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting reports:', error);
      setMessage('Failed to export reports');
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="bg-white p-4 rounded-lg shadow-md">
        <div className="flex space-x-4 border-b">
          <button
            onClick={() => setActiveTab('mark')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'mark'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Mark Attendance
          </button>
          <button
            onClick={() => setActiveTab('view')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'view'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            View Records
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'reports'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Monthly Reports
          </button>
          <button
            onClick={() => setActiveTab('qr')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'qr'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            QR/Biometric
          </button>
        </div>
      </div>

      {/* Mark Attendance Tab */}
      {activeTab === 'mark' && (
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
            {lastModified && (
              <div className="mt-2 text-sm">
                Last modified: {new Date(lastModified).toLocaleString()}
                {hasChanges && (
                  <span className="ml-2 text-orange-600 font-medium">
                    • Unsaved changes detected
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Students List */}
        {selectedClass && selectedSubject && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">
                  Students ({students.length})
                </h3>
                {hasChanges && (
                  <p className="text-sm text-orange-600 mt-1">
                    ⚠️ You have unsaved changes
                  </p>
                )}
              </div>
              <button
                onClick={handleSaveAttendance}
                disabled={saving || students.length === 0}
                className={`px-6 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed ${
                  hasChanges
                    ? 'bg-orange-600 text-white hover:bg-orange-700'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {saving ? 'Saving...' : hasChanges ? 'Save Changes' : 'Save Attendance'}
              </button>
            </div>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-600 mt-2">Loading students...</p>
              </div>
            ) : students.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-gray-300 px-4 py-3 text-left text-sm font-semibold text-gray-700">
                        Student ID
                      </th>
                      <th className="border border-gray-300 px-4 py-3 text-left text-sm font-semibold text-gray-700">
                        Roll Number
                      </th>
                      <th className="border border-gray-300 px-4 py-3 text-left text-sm font-semibold text-gray-700">
                        Student Name
                      </th>
                      <th className="border border-gray-300 px-4 py-3 text-center text-sm font-semibold text-gray-700">
                        Attendance Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map(student => (
                      <tr key={student._id} className="hover:bg-gray-50">
                        <td className="border border-gray-300 px-4 py-3 text-sm text-gray-900">
                          {student._id}
                        </td>
                        <td className="border border-gray-300 px-4 py-3 text-sm text-gray-900">
                          {student.rollNumber || 'N/A'}
                        </td>
                        <td className="border border-gray-300 px-4 py-3 text-sm text-gray-900">
                          {student.name}
                        </td>
                        <td className="border border-gray-300 px-4 py-3 text-center">
                          <div className="flex justify-center space-x-2">
                            <button
                              onClick={() => handleAttendanceChange(student._id, 'present')}
                              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                                attendanceRecords[student._id] === 'present'
                                  ? 'bg-green-600 text-white'
                                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                              }`}
                            >
                              Present
                            </button>
                            <button
                              onClick={() => handleAttendanceChange(student._id, 'absent')}
                              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                                attendanceRecords[student._id] === 'absent'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                              }`}
                            >
                              Absent
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No students found in this class
              </div>
            )}
          </div>
        )}
        </div>
      )}

      {/* View Records Tab */}
      {activeTab === 'view' && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">View Attendance Records</h2>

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
              />
            </div>
          </div>

          {/* Attendance History */}
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600 mt-2">Loading attendance records...</p>
            </div>
          ) : attendanceHistory.length > 0 ? (
            <div className="space-y-4">
              {attendanceHistory.map(record => (
                <div key={record._id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">
                      {record.class?.name || 'Unknown Class'} - {record.subject?.name || 'Unknown Subject'}
                    </h3>
                    <span className="text-sm text-gray-600">
                      {new Date(record.date).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {record.records.map(att => (
                      <div key={att.student._id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm">
                            {att.student.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium">{att.student.name}</span>
                        </div>
                        <span className={`px-2 py-1 rounded text-sm ${
                          att.status === 'present'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {att.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No attendance records found for the selected date
            </div>
          )}
        </div>
      )}

      {/* Monthly Reports Tab */}
      {activeTab === 'reports' && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Monthly Attendance Reports</h2>

          {/* Month/Year Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Month
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(0, i).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Year
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Array.from({ length: 5 }, (_, i) => (
                  <option key={new Date().getFullYear() - i} value={new Date().getFullYear() - i}>
                    {new Date().getFullYear() - i}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Export Buttons */}
          <div className="flex space-x-4 mb-6">
            <button
              onClick={() => exportReports('csv')}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
            >
              Export CSV
            </button>
            <button
              onClick={() => exportReports('pdf')}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
            >
              Export PDF
            </button>
          </div>

          {/* Reports Display */}
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600 mt-2">Generating reports...</p>
            </div>
          ) : monthlyReports.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full table-auto">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-2 text-left">Student</th>
                    <th className="px-4 py-2 text-left">Subject</th>
                    <th className="px-4 py-2 text-center">Present</th>
                    <th className="px-4 py-2 text-center">Total Days</th>
                    <th className="px-4 py-2 text-center">Percentage</th>
                    <th className="px-4 py-2 text-center">Feedback</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyReports.map((report, index) => (
                    <tr key={index} className="border-t">
                      <td className="px-4 py-2">{report.student?.name || 'Unknown'}</td>
                      <td className="px-4 py-2">{report.subject?.name || 'Unknown'}</td>
                      <td className="px-4 py-2 text-center">{report.totalPresent}</td>
                      <td className="px-4 py-2 text-center">{report.totalDays}</td>
                      <td className="px-4 py-2 text-center">{report.percentage}%</td>
                      <td className="px-4 py-2 text-center">
                        <span className={`px-2 py-1 rounded text-sm ${
                          report.feedback === 'Outstanding' ? 'bg-green-100 text-green-800' :
                          report.feedback === 'Good' ? 'bg-blue-100 text-blue-800' :
                          report.feedback === 'Average' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {report.feedback}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No reports available for the selected month
            </div>
          )}
        </div>
      )}

      {/* QR/Biometric Tab */}
      {activeTab === 'qr' && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">QR Code & Biometric Attendance</h2>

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
              />
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center space-x-4 mb-6">
            <label className="flex items-center">
              <input
                type="radio"
                name="mode"
                checked={!biometricMode}
                onChange={() => setBiometricMode(false)}
                className="mr-2"
              />
              QR Code Mode
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="mode"
                checked={biometricMode}
                onChange={() => setBiometricMode(true)}
                className="mr-2"
              />
              Biometric Mode
            </label>
          </div>

          {/* Generate QR Code */}
          <div className="mb-6">
            <button
              onClick={generateQRCode}
              disabled={!selectedClass || !selectedSubject || !selectedDate}
              className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Generate {biometricMode ? 'Biometric Session' : 'QR Code'}
            </button>
          </div>

          {/* QR Code Display */}
          {qrCode && !biometricMode && (
            <div className="text-center">
              <div className="inline-block p-4 bg-gray-100 rounded-lg">
                <div className="w-48 h-48 bg-white border-2 border-gray-300 flex items-center justify-center">
                  <span className="text-gray-500">QR Code Placeholder</span>
                </div>
                <p className="mt-2 text-sm text-gray-600">
                  Students can scan this QR code to mark attendance
                </p>
              </div>
            </div>
          )}

          {/* Biometric Instructions */}
          {biometricMode && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold text-blue-800 mb-2">Biometric Attendance Instructions</h3>
              <ul className="text-blue-700 text-sm space-y-1">
                <li>• Ensure biometric device is connected and configured</li>
                <li>• Students will place their finger on the scanner</li>
                <li>• Attendance will be marked automatically upon successful verification</li>
                <li>• System will notify you of any verification failures</li>
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AttendanceManagement;