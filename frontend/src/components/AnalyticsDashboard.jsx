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
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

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
      <motion.div
        className="flex justify-center items-center h-64"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          className="flex flex-col items-center space-y-4"
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <motion.div
            className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl"
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
            <span className="text-3xl text-white">📊</span>
          </motion.div>
          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <h3 className="text-xl font-bold text-gray-800 mb-2">Loading Analytics</h3>
            <p className="text-gray-600">Fetching your data...</p>
          </motion.div>
        </motion.div>
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div
        className="text-center p-8"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          className="bg-red-50 border-2 border-red-200 rounded-3xl p-8 max-w-md mx-auto shadow-xl"
          initial={{ y: 20 }}
          animate={{ y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <motion.div
            className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <span className="text-3xl text-white">⚠️</span>
          </motion.div>
          <h3 className="text-xl font-bold text-red-800 mb-4">Oops! Something went wrong</h3>
          <p className="text-red-600 mb-6">{error}</p>
          <motion.button
            onClick={fetchAnalyticsData}
            className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl hover:from-red-700 hover:to-red-800 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <span className="flex items-center space-x-2">
              <span>🔄</span>
              <span>Retry</span>
            </span>
          </motion.button>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="space-y-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <motion.div
        className="flex justify-between items-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <motion.h2
          className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          📊 Analytics & Reports Dashboard
        </motion.h2>
        <motion.div
          className="flex space-x-4"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          <motion.select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-6 py-3 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 bg-white/80 backdrop-blur-sm transition-all duration-300"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <option value="current_month">📅 Current Month</option>
            <option value="last_month">📅 Last Month</option>
            <option value="current_semester">📚 Current Semester</option>
            <option value="last_semester">📚 Last Semester</option>
            <option value="current_year">🎓 Current Year</option>
          </motion.select>
          <motion.select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-6 py-3 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 bg-white/80 backdrop-blur-sm transition-all duration-300"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <option value="all">🏫 All Classes</option>
            {classes.map(cls => (
              <option key={cls._id} value={cls._id}>🏫 Class {cls.level}</option>
            ))}
          </motion.select>
          <motion.button
            onClick={fetchAnalyticsData}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <span className="flex items-center space-x-2">
              <span>🔄</span>
              <span>Refresh</span>
            </span>
          </motion.button>
        </motion.div>
      </motion.div>

      {/* Overview Cards */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        {[
          {
            title: 'Total Students',
            value: analyticsData.overview.totalStudents || 0,
            color: 'blue',
            icon: '👨‍🎓',
            bgColor: 'from-blue-500 to-blue-600'
          },
          {
            title: 'Average Attendance',
            value: `${analyticsData.overview.averageAttendance || 0}%`,
            color: 'green',
            icon: '📊',
            bgColor: 'from-green-500 to-green-600'
          },
          {
            title: 'Fee Collection Rate',
            value: `${analyticsData.overview.feeCollectionRate || 0}%`,
            color: 'purple',
            icon: '💰',
            bgColor: 'from-purple-500 to-purple-600'
          },
          {
            title: 'Average GPA',
            value: analyticsData.overview.averageGPA || 0,
            color: 'orange',
            icon: '🎯',
            bgColor: 'from-orange-500 to-orange-600'
          }
        ].map((card, index) => (
          <motion.div
            key={card.title}
            className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 group"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.6 + index * 0.1, duration: 0.5 }}
            whileHover={{ y: -8, scale: 1.02 }}
          >
            <div className="flex items-center space-x-4 mb-4">
              <motion.div
                className={`w-14 h-14 bg-gradient-to-br ${card.bgColor} rounded-2xl flex items-center justify-center shadow-lg`}
                whileHover={{ scale: 1.1, rotate: 5 }}
              >
                <span className="text-2xl text-white">{card.icon}</span>
              </motion.div>
              <div>
                <h3 className="text-lg font-bold text-gray-800 group-hover:text-gray-600 transition-colors">{card.title}</h3>
              </div>
            </div>
            <motion.p
              className={`text-4xl font-bold text-${card.color}-600`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.8 + index * 0.1, type: 'spring', stiffness: 200 }}
            >
              {card.value}
            </motion.p>
            <div className="mt-4 h-1 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                className={`h-full bg-gradient-to-r ${card.bgColor} rounded-full`}
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ delay: 1 + index * 0.1, duration: 1 }}
              />
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Charts Grid */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-2 gap-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        {/* Attendance Trends */}
        <motion.div
          className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.8 }}
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center space-x-3 mb-6">
            <motion.div
              className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center"
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <span className="text-white text-lg">📈</span>
            </motion.div>
            <h3 className="text-2xl font-bold text-gray-800">Attendance Trends</h3>
          </div>
          <div className="h-80">
            <Line
              data={{
                labels: analyticsData.attendance.labels || [],
                datasets: [{
                  label: 'Attendance Rate (%)',
                  data: analyticsData.attendance.data || [],
                  borderColor: 'rgb(59, 130, 246)',
                  backgroundColor: 'rgba(59, 130, 246, 0.1)',
                  tension: 0.4,
                  pointBackgroundColor: 'rgb(59, 130, 246)',
                  pointBorderColor: '#ffffff',
                  pointBorderWidth: 2,
                  pointRadius: 6,
                  pointHoverRadius: 8,
                }]
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'top' },
                  title: { display: false }
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                      callback: function(value) {
                        return value + '%';
                      }
                    }
                  }
                },
                animation: {
                  duration: 2000,
                  easing: 'easeInOutQuart'
                }
              }}
            />
          </div>
        </motion.div>

        {/* Fee Payment Status */}
        <motion.div
          className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.9 }}
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center space-x-3 mb-6">
            <motion.div
              className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center"
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <span className="text-white text-lg">💰</span>
            </motion.div>
            <h3 className="text-2xl font-bold text-gray-800">Fee Payment Status</h3>
          </div>
          <div className="h-80 flex items-center justify-center">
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
                  ],
                  borderWidth: 3,
                  borderColor: '#ffffff',
                  hoverBorderWidth: 5,
                }]
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: {
                      padding: 20,
                      usePointStyle: true,
                      font: {
                        size: 14,
                        weight: 'bold'
                      }
                    }
                  }
                },
                animation: {
                  animateScale: true,
                  animateRotate: true,
                  duration: 2000,
                  easing: 'easeInOutQuart'
                }
              }}
            />
          </div>
        </motion.div>

        {/* Academic Performance by Class */}
        <motion.div
          className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1.0 }}
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center space-x-3 mb-6">
            <motion.div
              className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center"
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <span className="text-white text-lg">🎓</span>
            </motion.div>
            <h3 className="text-2xl font-bold text-gray-800">Academic Performance by Class</h3>
          </div>
          <div className="h-80">
            <Bar
              data={{
                labels: analyticsData.performance.labels || [],
                datasets: [{
                  label: 'Average GPA',
                  data: analyticsData.performance.data || [],
                  backgroundColor: 'rgba(168, 85, 247, 0.8)',
                  borderColor: 'rgb(168, 85, 247)',
                  borderWidth: 2,
                  borderRadius: 8,
                  borderSkipped: false,
                  hoverBackgroundColor: 'rgba(168, 85, 247, 1)',
                }]
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'top' }
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    max: 4.0,
                    ticks: {
                      stepSize: 0.5
                    }
                  }
                },
                animation: {
                  duration: 2000,
                  easing: 'easeInOutQuart',
                  delay: function(context) {
                    return context.dataIndex * 200;
                  }
                }
              }}
            />
          </div>
        </motion.div>

        {/* Student Distribution */}
        <motion.div
          className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1.1 }}
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center space-x-3 mb-6">
            <motion.div
              className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center"
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <span className="text-white text-lg">👥</span>
            </motion.div>
            <h3 className="text-2xl font-bold text-gray-800">Student Distribution by Class</h3>
          </div>
          <div className="h-80">
            <Bar
              data={{
                labels: analyticsData.overview.classDistribution?.labels || [],
                datasets: [{
                  label: 'Number of Students',
                  data: analyticsData.overview.classDistribution?.data || [],
                  backgroundColor: 'rgba(59, 130, 246, 0.8)',
                  borderColor: 'rgb(59, 130, 246)',
                  borderWidth: 2,
                  borderRadius: 8,
                  borderSkipped: false,
                  hoverBackgroundColor: 'rgba(59, 130, 246, 1)',
                }]
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'top' }
                },
                scales: {
                  y: { beginAtZero: true }
                },
                animation: {
                  duration: 2000,
                  easing: 'easeInOutQuart',
                  delay: function(context) {
                    return context.dataIndex * 200;
                  }
                }
              }}
            />
          </div>
        </motion.div>
      </motion.div>

      {/* Export Section */}
      <motion.div
        className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2 }}
      >
        <div className="flex items-center space-x-3 mb-6">
          <motion.div
            className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center"
            whileHover={{ scale: 1.1, rotate: 5 }}
          >
            <span className="text-white text-lg">📄</span>
          </motion.div>
          <h3 className="text-2xl font-bold text-gray-800">Export Reports</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { type: 'attendance', label: 'Attendance Report', icon: '📊', color: 'blue' },
            { type: 'fees', label: 'Fee Report', icon: '💰', color: 'green' },
            { type: 'performance', label: 'Performance Report', icon: '🎯', color: 'purple' },
            { type: 'comprehensive', label: 'Comprehensive Report', icon: '📋', color: 'orange' }
          ].map((report, index) => (
            <motion.button
              key={report.type}
              onClick={() => exportReport(report.type)}
              className={`px-6 py-4 bg-gradient-to-r from-${report.color}-600 to-${report.color}-700 text-white rounded-2xl hover:from-${report.color}-700 hover:to-${report.color}-800 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 text-center`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1.3 + index * 0.1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="flex flex-col items-center space-y-2">
                <span className="text-2xl">{report.icon}</span>
                <span className="font-bold text-sm">{report.label}</span>
              </div>
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Detailed Tables */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-2 gap-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.4 }}
      >
        {/* Top Performers */}
        <motion.div
          className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1.5 }}
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center space-x-3 mb-6">
            <motion.div
              className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center"
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <span className="text-white text-lg">🏆</span>
            </motion.div>
            <h3 className="text-2xl font-bold text-gray-800">Top Performers</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <th className="px-6 py-4 text-left font-bold text-gray-700">👨‍🎓 Student</th>
                  <th className="px-6 py-4 text-left font-bold text-gray-700">🏫 Class</th>
                  <th className="px-6 py-4 text-left font-bold text-gray-700">🎯 GPA</th>
                  <th className="px-6 py-4 text-left font-bold text-gray-700">🏅 Rank</th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.performance.topPerformers?.slice(0, 5).map((student, index) => (
                  <motion.tr
                    key={index}
                    className="border-t border-gray-100 hover:bg-gray-50/50 transition-colors"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.6 + index * 0.1 }}
                  >
                    <td className="px-6 py-4 font-medium text-gray-800">{student.name}</td>
                    <td className="px-6 py-4 text-gray-600">Class {student.class}</td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-bold">
                        {student.gpa}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-bold">
                        #{student.rank}
                      </span>
                    </td>
                  </motion.tr>
                )) || []}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Attendance Leaders */}
        <motion.div
          className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1.7 }}
          whileHover={{ scale: 1.02 }}
        >
          <div className="flex items-center space-x-3 mb-6">
            <motion.div
              className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center"
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <span className="text-white text-lg">📊</span>
            </motion.div>
            <h3 className="text-2xl font-bold text-gray-800">Attendance Leaders</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <th className="px-6 py-4 text-left font-bold text-gray-700">👨‍🎓 Student</th>
                  <th className="px-6 py-4 text-left font-bold text-gray-700">🏫 Class</th>
                  <th className="px-6 py-4 text-left font-bold text-gray-700">📈 Attendance %</th>
                  <th className="px-6 py-4 text-left font-bold text-gray-700">📊 Status</th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.attendance.leaders?.slice(0, 5).map((student, index) => (
                  <motion.tr
                    key={index}
                    className="border-t border-gray-100 hover:bg-gray-50/50 transition-colors"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.8 + index * 0.1 }}
                  >
                    <td className="px-6 py-4 font-medium text-gray-800">{student.name}</td>
                    <td className="px-6 py-4 text-gray-600">Class {student.class}</td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-bold">
                        {student.percentage}%
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        student.percentage >= 90 ? 'bg-green-100 text-green-800' :
                        student.percentage >= 75 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {student.percentage >= 90 ? '🏆 Excellent' :
                         student.percentage >= 75 ? '👍 Good' : '⚠️ Needs Improvement'}
                      </span>
                    </td>
                  </motion.tr>
                )) || []}
              </tbody>
            </table>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default AnalyticsDashboard;