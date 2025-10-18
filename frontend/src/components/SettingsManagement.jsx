import { useState, useEffect } from 'react';
import axios from 'axios';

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

  useEffect(() => {
    fetchSettings();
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
    { id: 'fees', label: 'Fees', icon: '💵' }
  ];

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-800">System Settings</h2>
        {message && (
          <div className={`px-4 py-2 rounded-md ${
            message.includes('successfully') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            {message}
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg shadow">
        {activeTab === 'school-info' && (
          <form onSubmit={handleSchoolInfoSubmit} className="p-6">
            <h3 className="text-xl font-semibold mb-4">School Information</h3>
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

            <div className="flex justify-end mt-6">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save School Information'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'academic-year' && (
          <form onSubmit={handleAcademicYearSubmit} className="p-6">
            <h3 className="text-xl font-semibold mb-4">Academic Year Configuration</h3>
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

            <div className="flex justify-end mt-6">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Academic Year'}
              </button>
            </div>
          </form>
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
      </div>
    </div>
  );
};

export default SettingsManagement;