import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';

const AttendanceManagement = () => {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('mark');
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedClassLevel, setSelectedClassLevel] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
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
  const [classSchedule, setClassSchedule] = useState(null);
  const [nextClassSchedule, setNextClassSchedule] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());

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


  // Update current time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(timer);
  }, []);

  // Fetch class schedule for time validation and next class
  useEffect(() => {
    const fetchClassSchedules = async () => {
      if (!user._id) return;

      try {
        // Fetch all routines for this teacher
        const response = await axios.get('http://localhost:5000/api/routines', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
          params: {
            teacher: user._id
          }
        });

        const allRoutines = response.data || [];
        const now = new Date();

        // Find current class schedule (if selected)
        if (selectedClassLevel && selectedSection && selectedSubject) {
          const currentSchedule = allRoutines.find(routine =>
            routine.classLevel === selectedClassLevel &&
            routine.section === selectedSection &&
            routine.subject._id === selectedSubject
          );
          setClassSchedule(currentSchedule || null);
        } else {
          setClassSchedule(null);
        }

        // Find next upcoming class
        const today = new Date().toISOString().split('T')[0];
        const upcomingRoutines = allRoutines
          .filter(routine => {
            const routineDate = new Date(routine.date || today);
            const routineStartTime = routine.startTime;
            const [hours, minutes] = routineStartTime.split(':').map(Number);

            const routineDateTime = new Date(routineDate);
            routineDateTime.setHours(hours, minutes, 0, 0);

            return routineDateTime > now;
          })
          .sort((a, b) => {
            const aDateTime = new Date(a.date || today);
            const [aHours, aMinutes] = a.startTime.split(':').map(Number);
            aDateTime.setHours(aHours, aMinutes, 0, 0);

            const bDateTime = new Date(b.date || today);
            const [bHours, bMinutes] = b.startTime.split(':').map(Number);
            bDateTime.setHours(bHours, bMinutes, 0, 0);

            return aDateTime - bDateTime;
          });

        setNextClassSchedule(upcomingRoutines[0] || null);

      } catch (error) {
        console.error('Error fetching class schedules:', error);
        setClassSchedule(null);
        setNextClassSchedule(null);
      }
    };

    fetchClassSchedules();
  }, [selectedClassLevel, selectedSection, selectedSubject, user._id]);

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
  }, [activeTab, selectedClass, selectedSubject, selectedDate, selectedClassLevel, selectedSection]);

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

  // Fetch students when class level, section, and subject are selected
  useEffect(() => {
    const fetchStudents = async () => {
      if (!selectedClassLevel || !selectedSection || !selectedSubject) {
        setStudents([]);
        return;
      }

      try {
        setLoading(true);
        const response = await axios.get(`http://localhost:5000/api/students?class=${selectedClassLevel}&section=${selectedSection}`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        setStudents(response.data || []);
      } catch (error) {
        console.error('Error fetching students:', error);
        setStudents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, [selectedClassLevel, selectedSection, selectedSubject]);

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

    // Check if attendance can be modified (only within 24 hours of marking)
    if (lastModified) {
      const timeDiff = new Date() - new Date(lastModified);
      const hoursDiff = timeDiff / (1000 * 60 * 60);
      if (hoursDiff > 24) {
        setMessage('Attendance cannot be modified after 24 hours');
        return;
      }
    }

    // Check if trying to mark attendance for future dates
    const selectedDateObj = new Date(selectedDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDateObj.setHours(0, 0, 0, 0);

    if (selectedDateObj > today) {
      setMessage('Cannot mark attendance for future dates');
      return;
    }

    // Check if trying to mark attendance for dates more than 1 day ago
    const oneDayAgo = new Date(today);
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    if (selectedDateObj < oneDayAgo) {
      setMessage('Cannot mark attendance for dates more than 1 day ago');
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
    if (!selectedClassLevel || !selectedSection) return [];

    const classData = classes.find(cls =>
      cls.level === selectedClassLevel && cls.section === selectedSection
    );
    if (!classData) return [];

    return classData.teacherAssignments
      ?.filter(ta => ta.teacher._id === user._id)
      ?.map(ta => ta.subject) || [];
  };

  const generateQRCode = () => {
    if (!selectedClass || !selectedSubject || !selectedDate) {
      setMessage('Please select class level, section, subject, and date first');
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
        <div className="flex space-x-4 border-b border-blue-100">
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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Class Level *
            </label>
            <select
              value={selectedClassLevel}
              onChange={(e) => {
                setSelectedClassLevel(e.target.value);
                setSelectedSection('');
                setSelectedClass('');
                setSelectedSubject('');
                setStudents([]);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Choose class level</option>
              {[...new Set(classes.map(cls => cls.level))].sort().map(level => (
                <option key={level} value={level}>
                  Class {level}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Section *
            </label>
            <select
              value={selectedSection}
              onChange={(e) => {
                setSelectedSection(e.target.value);
                setSelectedClass('');
                setSelectedSubject('');
                setStudents([]);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={!selectedClassLevel}
              required
            >
              <option value="">Choose section</option>
              {classes
                .filter(cls => cls.level === selectedClassLevel)
                .map(cls => cls.section)
                .filter((section, index, arr) => arr.indexOf(section) === index)
                .sort()
                .map(section => (
                  <option key={section} value={section}>
                    Section {section}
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
              onChange={(e) => {
                setSelectedSubject(e.target.value);
                // Find the class ID based on level and section
                const classData = classes.find(cls =>
                  cls.level === selectedClassLevel && cls.section === selectedSection
                );
                if (classData) {
                  setSelectedClass(classData._id);
                }
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={!selectedClassLevel || !selectedSection}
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

        {/* Schedule Information and Next Class */}
        <div className="mb-6 space-y-4">
          {/* Current Class Schedule Info */}
          {classSchedule && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">📚</span>
                </div>
                <div>
                  <h4 className="text-lg font-bold text-blue-800">Current Class Schedule</h4>
                  <p className="text-blue-600 text-sm">Selected class timing information</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white/80 p-4 rounded-xl border border-blue-100">
                  <div className="text-sm text-blue-600 font-medium">Subject</div>
                  <div className="text-lg font-bold text-blue-800">{classSchedule.subject?.name || 'N/A'}</div>
                </div>
                <div className="bg-white/80 p-4 rounded-xl border border-blue-100">
                  <div className="text-sm text-blue-600 font-medium">Period</div>
                  <div className="text-lg font-bold text-blue-800">{classSchedule.period}</div>
                </div>
                <div className="bg-white/80 p-4 rounded-xl border border-blue-100">
                  <div className="text-sm text-blue-600 font-medium">Time</div>
                  <div className="text-lg font-bold text-blue-800">{classSchedule.startTime} - {classSchedule.endTime}</div>
                </div>
              </div>
            </div>
          )}

          {/* Next Class Information */}
          {nextClassSchedule && (
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">⏭️</span>
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-bold text-green-800">Next Class</h4>
                  <p className="text-green-600 text-sm">Your upcoming teaching session</p>
                </div>
                <div className="text-right">
                  {(() => {
                    const nextClassDateTime = new Date(nextClassSchedule.date || new Date());
                    const [hours, minutes] = nextClassSchedule.startTime.split(':').map(Number);
                    nextClassDateTime.setHours(hours, minutes, 0, 0);

                    const timeUntilNext = nextClassDateTime - currentTime;
                    const hoursUntil = Math.floor(timeUntilNext / (1000 * 60 * 60));
                    const minutesUntil = Math.floor((timeUntilNext % (1000 * 60 * 60)) / (1000 * 60));

                    return (
                      <div className="text-green-700 font-medium">
                        {hoursUntil > 0 ? `${hoursUntil}h ${minutesUntil}m` : `${minutesUntil}m`} away
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white/80 p-4 rounded-xl border border-green-100">
                  <div className="text-sm text-green-600 font-medium">Subject</div>
                  <div className="text-lg font-bold text-green-800">{nextClassSchedule.subject?.name || 'N/A'}</div>
                </div>
                <div className="bg-white/80 p-4 rounded-xl border border-green-100">
                  <div className="text-sm text-green-600 font-medium">Class</div>
                  <div className="text-lg font-bold text-green-800">Class {nextClassSchedule.classLevel}</div>
                </div>
                <div className="bg-white/80 p-4 rounded-xl border border-green-100">
                  <div className="text-sm text-green-600 font-medium">Section</div>
                  <div className="text-lg font-bold text-green-800">Section {nextClassSchedule.section}</div>
                </div>
                <div className="bg-white/80 p-4 rounded-xl border border-green-100">
                  <div className="text-sm text-green-600 font-medium">Time</div>
                  <div className="text-lg font-bold text-green-800">{nextClassSchedule.startTime}</div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="text-sm text-green-600">
                  Period {nextClassSchedule.period} • Room {nextClassSchedule.room}
                </div>
                <button
                  onClick={() => {
                    setSelectedClassLevel(nextClassSchedule.classLevel);
                    setSelectedSection(nextClassSchedule.section);
                    setSelectedSubject(nextClassSchedule.subject._id);
                    // Find the class ID
                    const classData = classes.find(cls =>
                      cls.level === nextClassSchedule.classLevel && cls.section === nextClassSchedule.section
                    );
                    if (classData) {
                      setSelectedClass(classData._id);
                    }
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  Switch to This Class
                </button>
              </div>
            </div>
          )}

          {/* Time-based validation for current selection */}
          {selectedClassLevel && selectedSection && selectedSubject && (() => {
            const selectedDateObj = new Date(selectedDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            selectedDateObj.setHours(0, 0, 0, 0);

            const isToday = selectedDateObj.getTime() === today.getTime();

            if (isToday && classSchedule) {
              const [startHour, startMinute] = classSchedule.startTime.split(':').map(Number);
              const classStartTime = new Date();
              classStartTime.setHours(startHour, startMinute, 0, 0);

              const timeUntilClass = classStartTime - currentTime;
              const minutesUntilClass = Math.floor(timeUntilClass / (1000 * 60));

              if (minutesUntilClass > 30) {
                return (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                        <span className="text-white text-lg">⏰</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-lg font-bold text-yellow-800">Attendance Not Yet Available</h4>
                        <p className="text-yellow-700">
                          Today's attendance for {classSchedule.subject?.name || 'this subject'} will be available at {classSchedule.startTime}
                        </p>
                        <p className="text-yellow-600 text-sm mt-1">
                          Class starts in {minutesUntilClass} minutes
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }
            }

            return null;
          })()}
        </div>

        {/* Students List */}
        {selectedClassLevel && selectedSection && selectedSubject && (() => {
          const selectedDateObj = new Date(selectedDate);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          selectedDateObj.setHours(0, 0, 0, 0);

          const isToday = selectedDateObj.getTime() === today.getTime();
          const canShowStudents = !isToday || !classSchedule || (() => {
            const currentTime = new Date();
            const [startHour, startMinute] = classSchedule.startTime.split(':').map(Number);
            const classStartTime = new Date();
            classStartTime.setHours(startHour, startMinute, 0, 0);
            return currentTime >= classStartTime;
          })();

          return canShowStudents ? (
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
                            {student.studentId}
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
          ) : (
            <div className="text-center py-16 bg-white/90 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
              <div className="w-24 h-24 bg-gradient-to-br from-gray-400 to-gray-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                <span className="text-4xl">⏰</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-600 mb-3">Attendance Not Available Yet</h3>
              <p className="text-gray-500 text-lg max-w-md mx-auto">
                Today's attendance marking will be available at {classSchedule?.startTime || 'class start time'}.
              </p>
              <div className="mt-6 text-6xl">📚</div>
            </div>
          );
        })()}
        </div>
      )}

      {/* View Records Tab */}
      {activeTab === 'view' && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">View Attendance Records</h2>

          {/* Selection Controls */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Class Level *
              </label>
              <select
                value={selectedClassLevel}
                onChange={(e) => {
                  setSelectedClassLevel(e.target.value);
                  setSelectedSection('');
                  setSelectedClass('');
                  setSelectedSubject('');
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose class level</option>
                {[...new Set(classes.map(cls => cls.level))].sort().map(level => (
                  <option key={level} value={level}>
                    Class {level}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Section *
              </label>
              <select
                value={selectedSection}
                onChange={(e) => {
                  setSelectedSection(e.target.value);
                  setSelectedClass('');
                  setSelectedSubject('');
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={!selectedClassLevel}
              >
                <option value="">Choose section</option>
                {classes
                  .filter(cls => cls.level === selectedClassLevel)
                  .map(cls => cls.section)
                  .filter((section, index, arr) => arr.indexOf(section) === index)
                  .sort()
                  .map(section => (
                    <option key={section} value={section}>
                      Section {section}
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
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  // Find the class ID based on level and section
                  const classData = classes.find(cls =>
                    cls.level === selectedClassLevel && cls.section === selectedSection
                  );
                  if (classData) {
                    setSelectedClass(classData._id);
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={!selectedClassLevel || !selectedSection}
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Class Level *
              </label>
              <select
                value={selectedClassLevel}
                onChange={(e) => {
                  setSelectedClassLevel(e.target.value);
                  setSelectedSection('');
                  setSelectedClass('');
                  setSelectedSubject('');
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose class level</option>
                {[...new Set(classes.map(cls => cls.level))].sort().map(level => (
                  <option key={level} value={level}>
                    Class {level}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Section *
              </label>
              <select
                value={selectedSection}
                onChange={(e) => {
                  setSelectedSection(e.target.value);
                  setSelectedClass('');
                  setSelectedSubject('');
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={!selectedClassLevel}
              >
                <option value="">Choose section</option>
                {classes
                  .filter(cls => cls.level === selectedClassLevel)
                  .map(cls => cls.section)
                  .filter((section, index, arr) => arr.indexOf(section) === index)
                  .sort()
                  .map(section => (
                    <option key={section} value={section}>
                      Section {section}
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
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  // Find the class ID based on level and section
                  const classData = classes.find(cls =>
                    cls.level === selectedClassLevel && cls.section === selectedSection
                  );
                  if (classData) {
                    setSelectedClass(classData._id);
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={!selectedClassLevel || !selectedSection}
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