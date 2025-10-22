import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const SettingsManagement = () => {
  const [activeTab, setActiveTab] = useState('school-info');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Form states for different tabs
  const [schoolInfo, setSchoolInfo] = useState({
    schoolName: '',
    schoolAddress: '',
    schoolPhone: '',
    schoolEmail: '',
    schoolWebsite: '',
    schoolLogo: ''
  });

  const [academicYear, setAcademicYear] = useState({
    currentAcademicYear: '',
    academicYearStart: '',
    academicYearEnd: ''
  });

  const [gradingSystem, setGradingSystem] = useState({
    gradingSystem: 'percentage',
    gradeScale: [],
    passingGrade: 40
  });

  const [currencySettings, setCurrencySettings] = useState({
    currency: 'USD',
    currencySymbol: '$',
    currencyPosition: 'before'
  });

  const [timezoneSettings, setTimezoneSettings] = useState({
    timezone: 'UTC',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24'
  });

  const [systemSettings, setSystemSettings] = useState({
    language: 'en',
    theme: 'light',
    maintenanceMode: false,
    emailNotifications: true,
    smsNotifications: false
  });

  const [feeSettings, setFeeSettings] = useState({
    feeReminderDays: 7,
    lateFeePercentage: 5
  });

  // Role management states
  const [roles, setRoles] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [roleForm, setRoleForm] = useState({
    name: '',
    description: '',
    permissions: []
  });
  const [adminForm, setAdminForm] = useState({
    name: '',
    email: '',
    password: '',
    role: '',
    phone: '',
    address: ''
  });
  const [permissions, setPermissions] = useState([]);

  useEffect(() => {
    fetchSettings();
    fetchRolesAndAdmins();

    // GSAP animations
    gsap.fromTo('.settings-card',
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

    gsap.fromTo('.settings-tab',
      {
        opacity: 0,
        x: -20,
        scale: 0.95
      },
      {
        opacity: 1,
        x: 0,
        scale: 1,
        duration: 0.6,
        stagger: 0.08,
        ease: 'back.out(1.7)',
        delay: 0.5
      }
    );
  }, []);

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/settings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = response.data;

      // Populate form states
      setSchoolInfo({
        schoolName: data.schoolName || '',
        schoolAddress: data.schoolAddress || '',
        schoolPhone: data.schoolPhone || '',
        schoolEmail: data.schoolEmail || '',
        schoolWebsite: data.schoolWebsite || '',
        schoolLogo: data.schoolLogo || ''
      });

      setAcademicYear({
        currentAcademicYear: data.currentAcademicYear || '',
        academicYearStart: data.academicYearStart ? new Date(data.academicYearStart).toISOString().slice(0, 10) : '',
        academicYearEnd: data.academicYearEnd ? new Date(data.academicYearEnd).toISOString().slice(0, 10) : ''
      });

      setGradingSystem({
        gradingSystem: data.gradingSystem || 'percentage',
        gradeScale: data.gradeScale || [],
        passingGrade: data.passingGrade || 40
      });

      setCurrencySettings({
        currency: data.currency || 'USD',
        currencySymbol: data.currencySymbol || '$',
        currencyPosition: data.currencyPosition || 'before'
      });

      setTimezoneSettings({
        timezone: data.timezone || 'UTC',
        dateFormat: data.dateFormat || 'DD/MM/YYYY',
        timeFormat: data.timeFormat || '24'
      });

      setSystemSettings({
        language: data.language || 'en',
        theme: data.theme || 'light',
        maintenanceMode: data.maintenanceMode || false,
        emailNotifications: data.emailNotifications !== false,
        smsNotifications: data.smsNotifications || false
      });

      setFeeSettings({
        feeReminderDays: data.feeReminderDays || 7,
        lateFeePercentage: data.lateFeePercentage || 5
      });

    } catch (error) {
      console.error('Error fetching settings:', error);
      setMessage('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (category, data) => {
    setSaving(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/settings/${category}`, data, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setMessage('Settings saved successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSchoolInfoSubmit = (e) => {
    e.preventDefault();
    saveSettings('schoolInfo', schoolInfo);
  };

  const handleAcademicYearSubmit = (e) => {
    e.preventDefault();
    saveSettings('academicYear', academicYear);
  };

  const handleGradingSubmit = (e) => {
    e.preventDefault();
    saveSettings('grading', gradingSystem);
  };

  const handleCurrencySubmit = (e) => {
    e.preventDefault();
    saveSettings('currency', currencySettings);
  };

  const handleTimezoneSubmit = (e) => {
    e.preventDefault();
    saveSettings('timezone', timezoneSettings);
  };

  const handleSystemSubmit = (e) => {
    e.preventDefault();
    saveSettings('system', systemSettings);
  };

  const handleFeeSubmit = (e) => {
    e.preventDefault();
    saveSettings('fees', feeSettings);
  };

  const fetchRolesAndAdmins = async () => {
    try {
      const token = localStorage.getItem('token');
      const [rolesRes, adminsRes, permissionsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/roles', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/users/admins', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/permissions', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      setRoles(rolesRes.data);
      setAdmins(adminsRes.data);
      setPermissions(permissionsRes.data);
    } catch (error) {
      console.error('Error fetching roles and admins:', error);
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/roles', roleForm, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setShowCreateRoleModal(false);
      setRoleForm({ name: '', description: '', permissions: [] });
      fetchRolesAndAdmins();
      setMessage('Role created successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error creating role:', error);
      setMessage('Failed to create role');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/users/admins', adminForm, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setShowCreateAdminModal(false);
      setAdminForm({ name: '', email: '', password: '', role: '', phone: '', address: '' });
      fetchRolesAndAdmins();
      setMessage('Admin created successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error creating admin:', error);
      setMessage('Failed to create admin');
    }
  };

  const togglePermission = (permissionId) => {
    setRoleForm(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(id => id !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  const addGradeScale = () => {
    setGradingSystem(prev => ({
      ...prev,
      gradeScale: [...prev.gradeScale, { grade: '', minScore: 0, maxScore: 0, description: '' }]
    }));
  };

  const updateGradeScale = (index, field, value) => {
    setGradingSystem(prev => ({
      ...prev,
      gradeScale: prev.gradeScale.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const removeGradeScale = (index) => {
    setGradingSystem(prev => ({
      ...prev,
      gradeScale: prev.gradeScale.filter((_, i) => i !== index)
    }));
  };

  const tabs = [
    { id: 'school-info', label: 'School Information', icon: '🏫' },
    { id: 'academic-year', label: 'Academic Year', icon: '📅' },
    { id: 'grading', label: 'Grading System', icon: '📊' },
    { id: 'currency', label: 'Currency', icon: '💰' },
    { id: 'timezone', label: 'Timezone', icon: '🌍' },
    { id: 'system', label: 'System', icon: '⚙️' },
    { id: 'fees', label: 'Fees', icon: '💵' },
    { id: 'roles', label: 'Role Management', icon: '👥' }
  ];

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">Loading settings...</div>
      </div>
    );
  }

  return (
    <motion.div
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-blue-400/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-purple-400/10 rounded-full blur-3xl"></div>
      </div>

      <div className="flex-1 relative z-10 p-4 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <motion.h2
              className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              ⚙️ System Settings
            </motion.h2>
            {message && (
              <motion.div
                className={`px-6 py-3 rounded-2xl shadow-lg backdrop-blur-xl border border-white/20 ${
                  message.includes('successfully')
                    ? 'bg-green-500/10 text-green-700 border-green-200/50'
                    : 'bg-red-500/10 text-red-700 border-red-200/50'
                }`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                {message}
              </motion.div>
            )}
          </div>

          {/* Tab Navigation */}
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-xl border border-white/20 p-2">
              <nav className="flex space-x-2">
                {tabs.map((tab, index) => (
                  <motion.button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`settings-tab flex-1 py-4 px-6 rounded-2xl font-medium text-sm transition-all duration-300 transform ${
                      activeTab === tab.id
                        ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg scale-105'
                        : 'text-gray-600 hover:text-gray-800 hover:bg-white/50 hover:shadow-md'
                    }`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1, duration: 0.3 }}
                    whileHover={{ scale: activeTab === tab.id ? 1.05 : 1.02 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <div className="flex items-center justify-center space-x-2">
                      <span className={`text-lg transition-transform duration-300 ${
                        activeTab === tab.id ? 'scale-110' : ''
                      }`}>
                        {tab.icon}
                      </span>
                      <span>{tab.label}</span>
                    </div>
                  </motion.button>
                ))}
              </nav>
            </div>
          </motion.div>

          {/* Tab Content */}
          <motion.div
            className="settings-card bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            {activeTab === 'school-info' && (
              <motion.form
                onSubmit={handleSchoolInfoSubmit}
                className="p-8"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 }}
              >
                <motion.h3
                  className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                >
                  🏫 School Information
                </motion.h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  School Name *
                </label>
                <input
                  type="text"
                  value={schoolInfo.schoolName}
                  onChange={(e) => setSchoolInfo({...schoolInfo, schoolName: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  School Email
                </label>
                <input
                  type="email"
                  value={schoolInfo.schoolEmail}
                  onChange={(e) => setSchoolInfo({...schoolInfo, schoolEmail: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  School Phone
                </label>
                <input
                  type="tel"
                  value={schoolInfo.schoolPhone}
                  onChange={(e) => setSchoolInfo({...schoolInfo, schoolPhone: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  School Website
                </label>
                <input
                  type="url"
                  value={schoolInfo.schoolWebsite}
                  onChange={(e) => setSchoolInfo({...schoolInfo, schoolWebsite: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://www.schoolwebsite.com"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  School Address *
                </label>
                <textarea
                  value={schoolInfo.schoolAddress}
                  onChange={(e) => setSchoolInfo({...schoolInfo, schoolAddress: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

                <div className="flex justify-end mt-8">
                  <motion.button
                    type="submit"
                    disabled={saving}
                    className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {saving ? '💾 Saving...' : '💾 Save School Information'}
                  </motion.button>
                </div>
              </motion.form>
            )}

            {activeTab === 'academic-year' && (
              <motion.form
                onSubmit={handleAcademicYearSubmit}
                className="p-8"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 }}
              >
                <motion.h3
                  className="text-2xl font-bold bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent mb-6"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                >
                  📅 Academic Year Configuration
                </motion.h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Academic Year *
                </label>
                <input
                  type="text"
                  value={academicYear.currentAcademicYear}
                  onChange={(e) => setAcademicYear({...academicYear, currentAcademicYear: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="2024-2025"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Academic Year Start *
                </label>
                <input
                  type="date"
                  value={academicYear.academicYearStart}
                  onChange={(e) => setAcademicYear({...academicYear, academicYearStart: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Academic Year End *
                </label>
                <input
                  type="date"
                  value={academicYear.academicYearEnd}
                  onChange={(e) => setAcademicYear({...academicYear, academicYearEnd: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

                <div className="flex justify-end mt-8">
                  <motion.button
                    type="submit"
                    disabled={saving}
                    className="px-8 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-2xl hover:from-green-700 hover:to-teal-700 disabled:opacity-50 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {saving ? '💾 Saving...' : '💾 Save Academic Year'}
                  </motion.button>
                </div>
              </motion.form>
            )}

        {activeTab === 'grading' && (
          <form onSubmit={handleGradingSubmit} className="p-6">
            <h3 className="text-xl font-semibold mb-4">Grading System</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Grading System *
                </label>
                <select
                  value={gradingSystem.gradingSystem}
                  onChange={(e) => setGradingSystem({...gradingSystem, gradingSystem: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="percentage">Percentage</option>
                  <option value="letter">Letter Grade</option>
                  <option value="gpa">GPA</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Passing Grade *
                </label>
                <input
                  type="number"
                  value={gradingSystem.passingGrade}
                  onChange={(e) => setGradingSystem({...gradingSystem, passingGrade: parseInt(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                  max="100"
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-lg font-medium">Grade Scale</h4>
                <button
                  type="button"
                  onClick={addGradeScale}
                  className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                >
                  + Add Grade
                </button>
              </div>

              <div className="space-y-2">
                {gradingSystem.gradeScale.map((grade, index) => (
                  <div key={index} className="flex items-center space-x-2 p-3 bg-gray-50 rounded">
                    <input
                      type="text"
                      placeholder="Grade (A, B, C)"
                      value={grade.grade}
                      onChange={(e) => updateGradeScale(index, 'grade', e.target.value)}
                      className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Min %"
                      value={grade.minScore}
                      onChange={(e) => updateGradeScale(index, 'minScore', parseInt(e.target.value))}
                      className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Max %"
                      value={grade.maxScore}
                      onChange={(e) => updateGradeScale(index, 'maxScore', parseInt(e.target.value))}
                      className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={grade.description}
                      onChange={(e) => updateGradeScale(index, 'description', e.target.value)}
                      className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeGradeScale(index)}
                      className="px-2 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Grading System'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'currency' && (
          <form onSubmit={handleCurrencySubmit} className="p-6">
            <h3 className="text-xl font-semibold mb-4">Currency Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Currency Code *
                </label>
                <select
                  value={currencySettings.currency}
                  onChange={(e) => setCurrencySettings({...currencySettings, currency: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="USD">USD - US Dollar</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="GBP">GBP - British Pound</option>
                  <option value="BDT">BDT - Bangladeshi Taka</option>
                  <option value="INR">INR - Indian Rupee</option>
                  <option value="PKR">PKR - Pakistani Rupee</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Currency Symbol *
                </label>
                <input
                  type="text"
                  value={currencySettings.currencySymbol}
                  onChange={(e) => setCurrencySettings({...currencySettings, currencySymbol: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Symbol Position *
                </label>
                <select
                  value={currencySettings.currencyPosition}
                  onChange={(e) => setCurrencySettings({...currencySettings, currencyPosition: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="before">Before amount ($100)</option>
                  <option value="after">After amount (100$)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Currency Settings'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'timezone' && (
          <form onSubmit={handleTimezoneSubmit} className="p-6">
            <h3 className="text-xl font-semibold mb-4">Timezone & Date/Time Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Timezone *
                </label>
                <select
                  value={timezoneSettings.timezone}
                  onChange={(e) => setTimezoneSettings({...timezoneSettings, timezone: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="UTC">UTC</option>
                  <option value="Asia/Dhaka">Asia/Dhaka (GMT+6)</option>
                  <option value="Asia/Kolkata">Asia/Kolkata (GMT+5:30)</option>
                  <option value="Asia/Karachi">Asia/Karachi (GMT+5)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date Format *
                </label>
                <select
                  value={timezoneSettings.dateFormat}
                  onChange={(e) => setTimezoneSettings({...timezoneSettings, dateFormat: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Time Format *
                </label>
                <select
                  value={timezoneSettings.timeFormat}
                  onChange={(e) => setTimezoneSettings({...timezoneSettings, timeFormat: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="12">12 Hour (AM/PM)</option>
                  <option value="24">24 Hour</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Timezone Settings'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'system' && (
          <form onSubmit={handleSystemSubmit} className="p-6">
            <h3 className="text-xl font-semibold mb-4">System Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Language *
                </label>
                <select
                  value={systemSettings.language}
                  onChange={(e) => setSystemSettings({...systemSettings, language: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="en">English</option>
                  <option value="bn">Bengali</option>
                  <option value="hi">Hindi</option>
                  <option value="ur">Urdu</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Theme *
                </label>
                <select
                  value={systemSettings.theme}
                  onChange={(e) => setSystemSettings({...systemSettings, theme: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="auto">Auto</option>
                </select>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="maintenanceMode"
                  checked={systemSettings.maintenanceMode}
                  onChange={(e) => setSystemSettings({...systemSettings, maintenanceMode: e.target.checked})}
                  className="mr-2"
                />
                <label htmlFor="maintenanceMode" className="text-sm font-medium text-gray-700">
                  Maintenance Mode
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="emailNotifications"
                  checked={systemSettings.emailNotifications}
                  onChange={(e) => setSystemSettings({...systemSettings, emailNotifications: e.target.checked})}
                  className="mr-2"
                />
                <label htmlFor="emailNotifications" className="text-sm font-medium text-gray-700">
                  Email Notifications
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="smsNotifications"
                  checked={systemSettings.smsNotifications}
                  onChange={(e) => setSystemSettings({...systemSettings, smsNotifications: e.target.checked})}
                  className="mr-2"
                />
                <label htmlFor="smsNotifications" className="text-sm font-medium text-gray-700">
                  SMS Notifications
                </label>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save System Settings'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'fees' && (
          <form onSubmit={handleFeeSubmit} className="p-6">
            <h3 className="text-xl font-semibold mb-4">Fee Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fee Reminder Days *
                </label>
                <input
                  type="number"
                  value={feeSettings.feeReminderDays}
                  onChange={(e) => setFeeSettings({...feeSettings, feeReminderDays: parseInt(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                  max="30"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Days before due date to send reminders</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Late Fee Percentage *
                </label>
                <input
                  type="number"
                  value={feeSettings.lateFeePercentage}
                  onChange={(e) => setFeeSettings({...feeSettings, lateFeePercentage: parseFloat(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                  max="50"
                  step="0.1"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Percentage charged on overdue fees</p>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Fee Settings'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'roles' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold">Role Management</h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => setShowCreateRoleModal(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  + Create Role
                </button>
                <button
                  onClick={() => setShowCreateAdminModal(true)}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  + Create Admin
                </button>
              </div>
            </div>

            {/* Roles List */}
            <div className="mb-8">
              <h4 className="text-lg font-medium mb-4">Existing Roles</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {roles.map(role => (
                  <div key={role._id} className="bg-white border border-gray-200 rounded-lg p-4">
                    <h5 className="font-semibold text-gray-800">{role.name}</h5>
                    <p className="text-sm text-gray-600 mt-1">{role.description}</p>
                    <div className="mt-2">
                      <span className="text-xs text-gray-500">Hierarchy: {role.hierarchy}</span>
                    </div>
                    <div className="mt-2">
                      <span className="text-xs text-gray-500">Permissions: {role.permissions?.length || 0}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Admins List */}
            <div>
              <h4 className="text-lg font-medium mb-4">Existing Admins</h4>
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white border border-gray-200">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Name</th>
                      <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Email</th>
                      <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Role</th>
                      <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.map(admin => (
                      <tr key={admin._id} className="border-t border-gray-200">
                        <td className="px-4 py-2 text-sm">{admin.name}</td>
                        <td className="px-4 py-2 text-sm">{admin.email}</td>
                        <td className="px-4 py-2 text-sm">{admin.role?.name || 'N/A'}</td>
                        <td className="px-4 py-2 text-sm">
                          <span className="px-2 py-1 text-xs rounded bg-green-100 text-green-800">Active</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Create Role Modal */}
        {showCreateRoleModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold mb-4">Create New Role</h3>
              <form onSubmit={handleCreateRole} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role Name *</label>
                  <input
                    type="text"
                    value={roleForm.name}
                    onChange={(e) => setRoleForm({...roleForm, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={roleForm.description}
                    onChange={(e) => setRoleForm({...roleForm, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
                  <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-md p-2">
                    {permissions.map(permission => (
                      <div key={permission._id} className="flex items-center mb-2">
                        <input
                          type="checkbox"
                          id={`perm-${permission._id}`}
                          checked={roleForm.permissions.includes(permission._id)}
                          onChange={() => togglePermission(permission._id)}
                          className="mr-2"
                        />
                        <label htmlFor={`perm-${permission._id}`} className="text-sm">
                          {permission.name} ({permission.resource} - {permission.action})
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateRoleModal(false);
                      setRoleForm({ name: '', description: '', permissions: [] });
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Create Role
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Create Admin Modal */}
        {showCreateAdminModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold mb-4">Create New Admin</h3>
              <form onSubmit={handleCreateAdmin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={adminForm.name}
                    onChange={(e) => setAdminForm({...adminForm, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    value={adminForm.email}
                    onChange={(e) => setAdminForm({...adminForm, email: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                  <input
                    type="password"
                    value={adminForm.password}
                    onChange={(e) => setAdminForm({...adminForm, password: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    minLength={6}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
                  <select
                    value={adminForm.role}
                    onChange={(e) => setAdminForm({...adminForm, role: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Role</option>
                    {roles.map(role => (
                      <option key={role._id} value={role._id}>{role.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={adminForm.phone}
                    onChange={(e) => setAdminForm({...adminForm, phone: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <textarea
                    value={adminForm.address}
                    onChange={(e) => setAdminForm({...adminForm, address: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateAdminModal(false);
                      setAdminForm({ name: '', email: '', password: '', role: '', phone: '', address: '' });
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Create Admin
                  </button>
                </div>
              </form>
            </div>
          </div>
            )}
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

export default SettingsManagement;