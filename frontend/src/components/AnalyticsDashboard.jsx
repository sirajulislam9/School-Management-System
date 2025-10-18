import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const AnalyticsDashboard = () => {
  const [analyticsData, setAnalyticsData] = useState({
    attendance: {},
    fees: {},
    performance: {},
    overview: {}
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('current_month');
  const [selectedClass, setSelectedClass] = useState('all');
  const [classes, setClasses] = useState([]);

  useEffect(() => {
    fetchAnalyticsData();
    fetchClasses();
  }, [selectedPeriod, selectedClass]);

  const fetchClasses = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/classes', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setClasses(response.data);
    } catch (err) {
      console.error('Error fetching classes:', err);
    }
  };

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      // Fetch attendance analytics
      const attendanceResponse = await axios.get('http://localhost:5000/api/analytics/attendance', {
        headers: { Authorization: `Bearer ${token}` },
        params: { period: selectedPeriod, class: selectedClass }
      });

      // Fetch fee analytics
      const feesResponse = await axios.get('http://localhost:5000/api/analytics/fees', {
        headers: { Authorization: `Bearer ${token}` },
        params: { period: selectedPeriod, class: selectedClass }
      });

      // Fetch performance analytics
      const performanceResponse = await axios.get('http://localhost:5000/api/analytics/performance', {
        headers: { Authorization: `Bearer ${token}` },
        params: { period: selectedPeriod, class: selectedClass }
      });

      // Fetch overview statistics
      const overviewResponse = await axios.get('http://localhost:5000/api/analytics/overview', {
        headers: { Authorization: `Bearer ${token}` },
        params: { period: selectedPeriod, class: selectedClass }
      });

      setAnalyticsData({
        attendance: attendanceResponse.data,
        fees: feesResponse.data,
        performance: performanceResponse.data,
        overview: overviewResponse.data
      });
    } catch (err) {
      console.error('Error fetching analytics data:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async (type) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/analytics/export/${type}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        params: { period: selectedPeriod, class: selectedClass },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}-report-${selectedPeriod}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Error exporting report:', err);
      alert('Failed to export report');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-500 p-8">
        <p>{error}</p>
        <button
          onClick={fetchAnalyticsData}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">Analytics & Reports Dashboard</h2>
        <div className="flex space-x-4">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="current_month">Current Month</option>
            <option value="last_month">Last Month</option>
            <option value="current_semester">Current Semester</option>
            <option value="last_semester">Last Semester</option>
            <option value="current_year">Current Year</option>
          </select>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Classes</option>
            {classes.map(cls => (
              <option key={cls._id} value={cls._id}>Class {cls.level}</option>
            ))}
          </select>
          <button
            onClick={fetchAnalyticsData}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-800">Total Students</h3>
          <p className="text-3xl font-bold text-blue-600">{analyticsData.overview.totalStudents || 0}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-800">Average Attendance</h3>
          <p className="text-3xl font-bold text-green-600">{analyticsData.overview.averageAttendance || 0}%</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-800">Fee Collection Rate</h3>
          <p className="text-3xl font-bold text-purple-600">{analyticsData.overview.feeCollectionRate || 0}%</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-800">Average GPA</h3>
          <p className="text-3xl font-bold text-orange-600">{analyticsData.overview.averageGPA || 0}</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Attendance Trends */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">Attendance Trends</h3>
          <Line
            data={{
              labels: analyticsData.attendance.labels || [],
              datasets: [{
                label: 'Attendance Rate (%)',
                data: analyticsData.attendance.data || [],
                borderColor: 'rgb(59, 130, 246)',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.4
              }]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { position: 'top' },
                title: { display: false }
              },
              scales: {
                y: { beginAtZero: true, max: 100 }
              }
            }}
          />
        </div>

        {/* Fee Payment Status */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">Fee Payment Status</h3>
          <Doughnut
            data={{
              labels: ['Paid', 'Pending', 'Overdue'],
              datasets: [{
                data: [
                  analyticsData.fees.paid || 0,
                  analyticsData.fees.pending || 0,
                  analyticsData.fees.overdue || 0
                ],
                backgroundColor: [
                  'rgb(34, 197, 94)',
                  'rgb(251, 191, 36)',
                  'rgb(239, 68, 68)'
                ]
              }]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { position: 'bottom' }
              }
            }}
          />
        </div>

        {/* Academic Performance by Class */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">Academic Performance by Class</h3>
          <Bar
            data={{
              labels: analyticsData.performance.labels || [],
              datasets: [{
                label: 'Average GPA',
                data: analyticsData.performance.data || [],
                backgroundColor: 'rgba(168, 85, 247, 0.6)',
                borderColor: 'rgb(168, 85, 247)',
                borderWidth: 1
              }]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { position: 'top' }
              },
              scales: {
                y: { beginAtZero: true, max: 4.0 }
              }
            }}
          />
        </div>

        {/* Student Distribution */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">Student Distribution by Class</h3>
          <Bar
            data={{
              labels: analyticsData.overview.classDistribution?.labels || [],
              datasets: [{
                label: 'Number of Students',
                data: analyticsData.overview.classDistribution?.data || [],
                backgroundColor: 'rgba(59, 130, 246, 0.6)',
                borderColor: 'rgb(59, 130, 246)',
                borderWidth: 1
              }]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { position: 'top' }
              },
              scales: {
                y: { beginAtZero: true }
              }
            }}
          />
        </div>
      </div>

      {/* Export Section */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-xl font-semibold mb-4">Export Reports</h3>
        <div className="flex space-x-4">
          <button
            onClick={() => exportReport('attendance')}
            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Export Attendance Report
          </button>
          <button
            onClick={() => exportReport('fees')}
            className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Export Fee Report
          </button>
          <button
            onClick={() => exportReport('performance')}
            className="px-6 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            Export Performance Report
          </button>
          <button
            onClick={() => exportReport('comprehensive')}
            className="px-6 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
          >
            Export Comprehensive Report
          </button>
        </div>
      </div>

      {/* Detailed Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Performers */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">Top Performers</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-2 text-left">Student</th>
                  <th className="px-4 py-2 text-left">Class</th>
                  <th className="px-4 py-2 text-left">GPA</th>
                  <th className="px-4 py-2 text-left">Rank</th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.performance.topPerformers?.slice(0, 5).map((student, index) => (
                  <tr key={index} className="border-t">
                    <td className="px-4 py-2">{student.name}</td>
                    <td className="px-4 py-2">Class {student.class}</td>
                    <td className="px-4 py-2">{student.gpa}</td>
                    <td className="px-4 py-2">{student.rank}</td>
                  </tr>
                )) || []}
              </tbody>
            </table>
          </div>
        </div>

        {/* Attendance Leaders */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">Attendance Leaders</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-2 text-left">Student</th>
                  <th className="px-4 py-2 text-left">Class</th>
                  <th className="px-4 py-2 text-left">Attendance %</th>
                  <th className="px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.attendance.leaders?.slice(0, 5).map((student, index) => (
                  <tr key={index} className="border-t">
                    <td className="px-4 py-2">{student.name}</td>
                    <td className="px-4 py-2">Class {student.class}</td>
                    <td className="px-4 py-2">{student.percentage}%</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-1 rounded text-xs ${
                        student.percentage >= 90 ? 'bg-green-100 text-green-800' :
                        student.percentage >= 75 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {student.percentage >= 90 ? 'Excellent' :
                         student.percentage >= 75 ? 'Good' : 'Needs Improvement'}
                      </span>
                    </td>
                  </tr>
                )) || []}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;