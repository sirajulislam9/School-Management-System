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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Attendance for {selectedChild?.name}</h2>
          <p className="text-sm text-gray-600 mt-1">Track your child's daily attendance</p>
        </div>
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 w-full sm:w-auto">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm hover:shadow-md transition-all duration-200"
          >
            {monthNames.map((month, index) => (
              <option key={index} value={index + 1}>{month}</option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm hover:shadow-md transition-all duration-200"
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
        <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-gray-800 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {monthNames[selectedMonth - 1]} {selectedYear}
            </h3>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Live Attendance</span>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="relative">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
                <div className="absolute inset-0 rounded-full border-4 border-purple-200 border-t-purple-600 animate-spin mx-auto" style={{animationDirection: 'reverse', animationDuration: '1.5s'}}></div>
              </div>
              <p className="text-gray-600 mt-4 font-medium">Loading attendance data...</p>
            </div>
          ) : (
            <>
              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2 sm:gap-3 mb-6">
                {weekDays.map(day => (
                  <div key={day} className="text-center font-bold text-gray-700 py-2 sm:py-3 text-xs sm:text-sm bg-gradient-to-b from-gray-50 to-gray-100 rounded-lg sm:rounded-xl shadow-sm">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2 sm:gap-3">
                {calendarDays.map((dayData, index) => {
                  const isToday = dayData && dayData.date.toDateString() === new Date().toDateString();
                  const attendanceStatus = dayData ? getAttendanceStatus(dayData.attendance) : null;

                  return (
                    <div
                      key={index}
                      className={`relative h-16 sm:h-20 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center text-xs sm:text-sm transition-all duration-300 transform hover:scale-105 hover:shadow-lg group ${
                        dayData
                          ? `cursor-pointer ${
                              isToday
                                ? 'ring-2 ring-blue-400 ring-offset-2 shadow-xl'
                                : 'hover:bg-gradient-to-br hover:from-white hover:to-gray-50'
                            }`
                          : ''
                      } ${attendanceStatus ? attendanceStatus.color : 'bg-gray-50/50'}`}
                    >
                      {dayData ? (
                        <>
                          {/* Day number with enhanced styling */}
                          <div className={`font-bold text-base sm:text-lg mb-1 transition-colors duration-200 ${
                            isToday
                              ? 'text-blue-600'
                              : attendanceStatus?.status === 'present'
                                ? 'text-green-700'
                                : attendanceStatus?.status === 'absent'
                                  ? 'text-red-700'
                                  : 'text-gray-600'
                          }`}>
                            {dayData.day}
                          </div>

                          {/* Attendance status badge */}
                          <div className={`text-xs px-2 sm:px-3 py-1 rounded-full font-medium shadow-sm transition-all duration-200 ${
                            attendanceStatus?.status === 'present'
                              ? 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border border-green-200'
                              : attendanceStatus?.status === 'absent'
                                ? 'bg-gradient-to-r from-red-100 to-rose-100 text-red-800 border border-red-200'
                                : 'bg-gradient-to-r from-gray-100 to-slate-100 text-gray-700 border border-gray-200'
                          }`}>
                            {attendanceStatus?.text}
                          </div>

                          {/* Today indicator */}
                          {isToday && (
                            <div className="absolute -top-1 -right-1 w-2 h-2 sm:w-3 sm:h-3 bg-blue-500 rounded-full border-2 border-white shadow-md animate-pulse"></div>
                          )}

                          {/* Hover effect overlay */}
                          <div className="absolute inset-0 rounded-xl sm:rounded-2xl bg-gradient-to-br from-blue-400/0 to-purple-400/0 group-hover:from-blue-400/10 group-hover:to-purple-400/10 transition-all duration-300"></div>
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Enhanced Legend */}
              <div className="mt-8 p-6 bg-gradient-to-r from-gray-50 to-blue-50 rounded-2xl border border-gray-100">
                <h4 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <span className="mr-2">📊</span>
                  Attendance Legend
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex items-center p-3 bg-white/70 rounded-xl shadow-sm border border-green-100">
                    <div className="w-5 h-5 bg-gradient-to-r from-green-100 to-emerald-100 border-2 border-green-300 rounded-lg mr-3 shadow-sm"></div>
                    <div>
                      <div className="font-semibold text-green-800 text-sm">Present</div>
                      <div className="text-xs text-green-600">Student was in class</div>
                    </div>
                  </div>
                  <div className="flex items-center p-3 bg-white/70 rounded-xl shadow-sm border border-red-100">
                    <div className="w-5 h-5 bg-gradient-to-r from-red-100 to-rose-100 border-2 border-red-300 rounded-lg mr-3 shadow-sm"></div>
                    <div>
                      <div className="font-semibold text-red-800 text-sm">Absent</div>
                      <div className="text-xs text-red-600">Student missed class</div>
                    </div>
                  </div>
                  <div className="flex items-center p-3 bg-white/70 rounded-xl shadow-sm border border-gray-100">
                    <div className="w-5 h-5 bg-gradient-to-r from-gray-100 to-slate-100 border-2 border-gray-300 rounded-lg mr-3 shadow-sm"></div>
                    <div>
                      <div className="font-semibold text-gray-700 text-sm">No Record</div>
                      <div className="text-xs text-gray-600">No attendance data</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Enhanced Summary Statistics */}
              <div className="mt-8">
                <h4 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                  <span className="mr-2">📈</span>
                  Monthly Summary
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="relative bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100 shadow-lg hover:shadow-xl transition-all duration-300 group">
                    <div className="absolute -top-3 -right-3 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                      <span className="text-white text-sm">✓</span>
                    </div>
                    <div className="text-center">
                      <div className="text-4xl font-bold text-green-600 mb-2 group-hover:scale-110 transition-transform duration-300">
                        {attendanceData.filter(record => {
                          const studentRecord = record.records.find(r => r.student === selectedChild?.user._id);
                          return studentRecord && studentRecord.status === 'present';
                        }).length}
                      </div>
                      <div className="text-sm font-medium text-green-700 mb-1">Days Present</div>
                      <div className="text-xs text-green-600">Excellent attendance record</div>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br from-green-400/0 to-emerald-400/0 group-hover:from-green-400/5 group-hover:to-emerald-400/5 rounded-2xl transition-all duration-300"></div>
                  </div>

                  <div className="relative bg-gradient-to-br from-red-50 to-rose-50 p-6 rounded-2xl border border-red-100 shadow-lg hover:shadow-xl transition-all duration-300 group">
                    <div className="absolute -top-3 -right-3 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center shadow-lg">
                      <span className="text-white text-sm">✗</span>
                    </div>
                    <div className="text-center">
                      <div className="text-4xl font-bold text-red-600 mb-2 group-hover:scale-110 transition-transform duration-300">
                        {attendanceData.filter(record => {
                          const studentRecord = record.records.find(r => r.student === selectedChild?.user._id);
                          return studentRecord && studentRecord.status === 'absent';
                        }).length}
                      </div>
                      <div className="text-sm font-medium text-red-700 mb-1">Days Absent</div>
                      <div className="text-xs text-red-600">Days missed this month</div>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br from-red-400/0 to-rose-400/0 group-hover:from-red-400/5 group-hover:to-rose-400/5 rounded-2xl transition-all duration-300"></div>
                  </div>

                  <div className="relative bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100 shadow-lg hover:shadow-xl transition-all duration-300 group">
                    <div className="absolute -top-3 -right-3 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center shadow-lg">
                      <span className="text-white text-sm">%</span>
                    </div>
                    <div className="text-center">
                      <div className="text-4xl font-bold text-blue-600 mb-2 group-hover:scale-110 transition-transform duration-300">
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
                      <div className="text-sm font-medium text-blue-700 mb-1">Attendance Rate</div>
                      <div className="text-xs text-blue-600">Overall performance</div>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-400/0 to-indigo-400/0 group-hover:from-blue-400/5 group-hover:to-indigo-400/5 rounded-2xl transition-all duration-300"></div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-6 p-4 bg-gradient-to-r from-gray-50 to-blue-50 rounded-2xl border border-gray-100">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Monthly Progress</span>
                    <span className="text-sm font-bold text-blue-600">
                      {(() => {
                        const present = attendanceData.filter(record => {
                          const studentRecord = record.records.find(r => r.student === selectedChild?.user._id);
                          return studentRecord && studentRecord.status === 'present';
                        }).length;
                        const total = attendanceData.filter(record => {
                          return record.records.some(r => r.student === selectedChild?.user._id);
                        }).length;
                        return total > 0 ? Math.round((present / total) * 100) : 0;
                      })()}% Complete
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-1000 ease-out"
                      style={{
                        width: `${(() => {
                          const present = attendanceData.filter(record => {
                            const studentRecord = record.records.find(r => r.student === selectedChild?.user._id);
                            return studentRecord && studentRecord.status === 'present';
                          }).length;
                          const total = attendanceData.filter(record => {
                            return record.records.some(r => r.student === selectedChild?.user._id);
                          }).length;
                          return total > 0 ? Math.round((present / total) * 100) : 0;
                        })()}%`
                      }}
                    ></div>
                  </div>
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