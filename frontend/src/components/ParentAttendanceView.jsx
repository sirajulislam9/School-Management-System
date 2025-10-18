import { useState, useEffect } from 'react';
import axios from 'axios';

const ParentAttendanceView = ({ selectedChild }) => {
  const [attendanceData, setAttendanceData] = useState([]);
  const [monthlyReports, setMonthlyReports] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('calendar'); // 'calendar' or 'reports'

  // Fetch attendance data for the selected child and month
  const fetchAttendance = async () => {
    if (!selectedChild) return;

    try {
      setLoading(true);
      const response = await axios.get(`http://localhost:5000/api/attendance/${selectedChild.user._id}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        params: { month: selectedMonth, year: selectedYear }
      });
      setAttendanceData(response.data);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch monthly reports for the selected child
  const fetchMonthlyReports = async () => {
    if (!selectedChild) return;

    try {
      const response = await axios.get(`http://localhost:5000/api/attendance/report/${selectedChild.user._id}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        params: { month: selectedMonth, year: selectedYear }
      });
      setMonthlyReports(response.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  useEffect(() => {
    fetchAttendance();
    fetchMonthlyReports();
  }, [selectedChild, selectedMonth, selectedYear]);

  // Generate calendar days
  const generateCalendarDays = () => {
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const firstDayOfMonth = new Date(selectedYear, selectedMonth - 1, 1).getDay();
    const days = [];

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(null);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(selectedYear, selectedMonth - 1, day);
      const attendanceRecord = attendanceData.find(record => {
        const recordDate = new Date(record.date);
        return recordDate.toDateString() === date.toDateString();
      });

      days.push({
        day,
        date,
        attendance: attendanceRecord
      });
    }

    return days;
  };

  const calendarDays = generateCalendarDays();
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const getAttendanceStatus = (attendance) => {
    if (!attendance || !attendance.records || attendance.records.length === 0) {
      return { status: 'no-record', color: 'bg-gray-100', text: 'No Record' };
    }

    const studentRecord = attendance.records.find(record => record.student === selectedChild.user._id);
    if (!studentRecord) {
      return { status: 'no-record', color: 'bg-gray-100', text: 'No Record' };
    }

    if (studentRecord.status === 'present') {
      return { status: 'present', color: 'bg-green-100', text: 'Present' };
    } else {
      return { status: 'absent', color: 'bg-red-100', text: 'Absent' };
    }
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6">
      {/* Header with Month/Year Selection */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Attendance for {selectedChild?.name}</h2>
        <div className="flex space-x-4">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {monthNames.map((month, index) => (
              <option key={index} value={index + 1}>{month}</option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('calendar')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'calendar'
              ? 'bg-white text-gray-800 shadow-sm'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          📅 Calendar View
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'reports'
              ? 'bg-white text-gray-800 shadow-sm'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          📊 Monthly Reports
        </button>
      </div>

      {/* Calendar View */}
      {activeTab === 'calendar' && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            {monthNames[selectedMonth - 1]} {selectedYear}
          </h3>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600 mt-2">Loading attendance...</p>
            </div>
          ) : (
            <>
              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2 mb-4">
                {weekDays.map(day => (
                  <div key={day} className="text-center font-bold text-gray-700 py-2">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {calendarDays.map((dayData, index) => (
                  <div
                    key={index}
                    className={`h-16 border rounded-lg flex flex-col items-center justify-center text-sm ${
                      dayData ? 'hover:bg-gray-50' : ''
                    }`}
                  >
                    {dayData ? (
                      <>
                        <div className="font-semibold text-gray-800">{dayData.day}</div>
                        <div className={`text-xs px-2 py-1 rounded mt-1 ${getAttendanceStatus(dayData.attendance).color}`}>
                          {getAttendanceStatus(dayData.attendance).text}
                        </div>
                      </>
                    ) : null}
                  </div>
                ))}
              </div>

              {/* Legend */}
              <div className="mt-6 flex flex-wrap gap-4 text-sm">
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-green-100 border border-green-300 rounded mr-2"></div>
                  <span>Present</span>
                </div>
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-red-100 border border-red-300 rounded mr-2"></div>
                  <span>Absent</span>
                </div>
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-gray-100 border border-gray-300 rounded mr-2"></div>
                  <span>No Record</span>
                </div>
              </div>

              {/* Summary */}
              <div className="mt-6 grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {attendanceData.filter(record => {
                      const studentRecord = record.records.find(r => r.student === selectedChild?.user._id);
                      return studentRecord && studentRecord.status === 'present';
                    }).length}
                  </div>
                  <div className="text-sm text-gray-600">Days Present</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {attendanceData.filter(record => {
                      const studentRecord = record.records.find(r => r.student === selectedChild?.user._id);
                      return studentRecord && studentRecord.status === 'absent';
                    }).length}
                  </div>
                  <div className="text-sm text-gray-600">Days Absent</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {(() => {
                      const present = attendanceData.filter(record => {
                        const studentRecord = record.records.find(r => r.student === selectedChild?.user._id);
                        return studentRecord && studentRecord.status === 'present';
                      }).length;
                      const total = attendanceData.filter(record => {
                        return record.records.some(r => r.student === selectedChild?.user._id);
                      }).length;
                      return total > 0 ? Math.round((present / total) * 100) : 0;
                    })()}%
                  </div>
                  <div className="text-sm text-gray-600">Attendance Rate</div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Monthly Reports View */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {monthlyReports.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border-2 border-dashed border-gray-300">
              <div className="text-5xl mb-4">📊</div>
              <h3 className="text-xl font-bold text-gray-600 mb-2">No Monthly Reports Yet</h3>
              <p className="text-gray-500 text-sm max-w-xs mx-auto">
                Monthly attendance reports will be generated at the end of each month.
              </p>
            </div>
          ) : (
            monthlyReports.map(report => (
              <div key={`${report.subject}-${report.month}-${report.year}`} className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">{report.subject?.name || 'Unknown Subject'}</h3>
                    <p className="text-sm text-gray-600">
                      {monthNames[report.month - 1]} {report.year}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className={`text-2xl font-bold px-3 py-1 rounded ${
                      report.feedback === 'Outstanding' ? 'bg-green-100 text-green-800' :
                      report.feedback === 'Good' ? 'bg-blue-100 text-blue-800' :
                      report.feedback === 'Average' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {report.feedback}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{report.totalPresent}</div>
                    <div className="text-sm text-gray-600">Days Present</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">{report.totalAbsent}</div>
                    <div className="text-sm text-gray-600">Days Absent</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{report.workingDays}</div>
                    <div className="text-sm text-gray-600">Working Days</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">{report.percentage}%</div>
                    <div className="text-sm text-gray-600">Attendance %</div>
                  </div>
                </div>
                {report.summary && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-700">{report.summary}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default ParentAttendanceView;