import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';

const EditStudentModal = ({ isOpen, onClose, student, onStudentUpdated }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    class: 'reception',
    section: 'A',
    rollNumber: '',
    dateOfBirth: '',
    gender: 'Male',
    address: '',
    contactNumber: '',
    parentContact: '',
    isActive: true
  });

  const [profilePhoto, setProfilePhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);

  // Map class values to subject level format
  const getSubjectLevel = (classValue) => {
    console.log('DEBUG: getSubjectLevel called with:', classValue);
    const classMap = {
      'reception': 'Reception',
      'year1': 'Year 1',
      'year2': 'Year 2',
      'year3': 'Year 3',
      'year4': 'Year 4',
      'year5': 'Year 5',
      'year6': 'Year 6',
      'year7': 'Year 7',
      'year8': 'Year 8',
      'year9': 'Year 9',
      'year10': 'Year 10',
      'year11': 'Year 11',
      'year12': 'Year 12',
      'year13': 'Year 13'
    };
    const result = classMap[classValue] || classValue;
    console.log('DEBUG: getSubjectLevel result:', result);
    return result;
  };

  // Map class values to backend enum format
  const getBackendClassValue = (classValue) => {
    const classMap = {
      'reception': 'Reception',
      'year1': 'Year 1',
      'year2': 'Year 2',
      'year3': 'Year 3',
      'year4': 'Year 4',
      'year5': 'Year 5',
      'year6': 'Year 6',
      'year7': 'Year 7',
      'year8': 'Year 8',
      'year9': 'Year 9',
      'year10': 'Year 10',
      'year11': 'Year 11',
      'year12': 'Year 12',
      'year13': 'Year 13'
    };
    return classMap[classValue] || classValue;
  };

  const fetchSubjects = async (classLevel) => {
    if (!classLevel) return;

    console.log('DEBUG: fetchSubjects called with classLevel:', classLevel);
    setSubjectsLoading(true);
    try {
      const level = getSubjectLevel(classLevel);
      console.log('DEBUG: Fetching subjects for level:', level);
      const response = await axios.get(`http://localhost:5000/api/subjects/class/${level}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      setAvailableSubjects(response.data);
      console.log('DEBUG: Fetched subjects:', response.data);
    } catch (error) {
      console.error('Error fetching subjects:', error);
      setAvailableSubjects([]);
    } finally {
      setSubjectsLoading(false);
    }
  };

  useEffect(() => {
    if (student) {
      const classLevel = student.class || 'reception';
      setFormData({
        name: student.name || '',
        email: student.email || '',
        class: classLevel,
        section: student.section || 'A',
        rollNumber: student.rollNumber || '',
        dateOfBirth: student.dateOfBirth ? new Date(student.dateOfBirth).toISOString().split('T')[0] : '',
        gender: student.gender || 'Male',
        address: student.address || '',
        contactNumber: student.contactNumber || '',
        parentContact: student.parentContact || '',
        isActive: student.isActive !== undefined ? student.isActive : true
      });

      // Initialize selected subjects
      if (student.subjects && student.subjects.length > 0) {
        setSelectedSubjects(student.subjects
          .filter(s => s.subject && s.subject._id) // Filter out null subjects
          .map(s => ({
            subject: s.subject._id,
            paper: s.paper || null
          })));
      } else {
        setSelectedSubjects([]);
      }

      // Fetch available subjects for the class
      fetchSubjects(classLevel);
    }
  }, [student]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // If class changes, fetch new subjects and reset selected subjects
    if (name === 'class') {
      fetchSubjects(value);
      setSelectedSubjects([]);
    }

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubjectToggle = (subjectId, paper = null) => {
    setSelectedSubjects(prev => {
      const existingIndex = prev.findIndex(s => s.subject === subjectId && s.paper === paper);

      if (existingIndex >= 0) {
        // Remove if already selected
        return prev.filter((_, index) => index !== existingIndex);
      } else {
        // Add if not selected
        return [...prev, { subject: subjectId, paper }];
      }
    });

    // Clear subjects error
    if (errors.subjects) {
      setErrors(prev => ({
        ...prev,
        subjects: ''
      }));
    }
  };

  const isSubjectSelected = (subjectId, paper = null) => {
    return selectedSubjects.some(s => s.subject === subjectId && s.paper === paper);
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!formData.rollNumber.trim()) newErrors.rollNumber = 'Roll number is required';
    if (!formData.dateOfBirth) newErrors.dateOfBirth = 'Date of birth is required';
    if (!formData.contactNumber.trim()) newErrors.contactNumber = 'Contact number is required';

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Roll number validation
    if (formData.rollNumber && !/^\d+$/.test(formData.rollNumber)) {
      newErrors.rollNumber = 'Roll number must be numeric';
    }

    // Subjects validation
    if (selectedSubjects.length === 0) {
      newErrors.subjects = 'At least one subject must be selected';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const submitData = new FormData();

      // Add all form fields
      Object.keys(formData).forEach(key => {
        if (key === 'isActive') {
          submitData.append(key, formData[key].toString());
        } else if (key === 'class') {
          // Convert frontend class value to backend enum format
          submitData.append(key, getBackendClassValue(formData[key]));
        } else {
          submitData.append(key, formData[key]);
        }
      });

      // Add subjects
      selectedSubjects.forEach((subject, index) => {
        submitData.append(`subjects[${index}][subject]`, subject.subject);
        if (subject.paper) {
          submitData.append(`subjects[${index}][paper]`, subject.paper);
        }
      });

      // Add profile photo if selected
      if (profilePhoto) {
        submitData.append('profilePhoto', profilePhoto);
      }

      const response = await axios.put(`http://localhost:5000/api/students/${student._id}`, submitData, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      // Show success message first
      alert('Student updated successfully!');

      // Notify parent component
      if (onStudentUpdated) {
        onStudentUpdated(response.data);
      }

      onClose();
    } catch (error) {
      console.error('Error updating student:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      if (error.response?.data?.error) {
        alert(`Error: ${error.response.data.error}`);
      } else if (error.response?.data) {
        alert(`Server Error: ${JSON.stringify(error.response.data)}`);
      } else {
        alert('Failed to update student. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 max-w-5xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-8">
          <div className="flex justify-between items-center mb-8">
            <motion.h2
              className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              Edit Student
            </motion.h2>
            <motion.button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-3xl hover:bg-gray-100 rounded-full p-2 transition-all duration-300"
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
            >
              ×
            </motion.button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Profile Photo */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">📸</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Profile Photo</h3>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Upload Profile Photo (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProfilePhoto(e.target.files[0])}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-6 file:rounded-2xl file:border-0 file:text-sm file:font-semibold file:bg-gradient-to-r file:from-green-50 file:to-emerald-50 file:text-green-700 hover:file:from-green-100 hover:file:to-emerald-100 transition-all duration-300"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Recommended: Square image, Max 5MB (JPG, PNG, GIF, WebP)
                </p>
                {profilePhoto && (
                  <motion.div
                    className="mt-4 flex items-center space-x-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl border border-green-200"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <img
                      src={URL.createObjectURL(profilePhoto)}
                      alt="Preview"
                      className="w-16 h-16 object-cover rounded-2xl border-2 border-white shadow-lg"
                    />
                    <div className="flex-1">
                      <span className="text-sm font-medium text-gray-800">{profilePhoto.name}</span>
                      <p className="text-xs text-gray-600">{(profilePhoto.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <motion.button
                      type="button"
                      onClick={() => setProfilePhoto(null)}
                      className="w-8 h-8 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-all duration-300 flex items-center justify-center"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      ✕
                    </motion.button>
                  </motion.div>
                )}
              </div>
            </motion.div>

            {/* Basic Information */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">👤</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Basic Information</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.name ? 'border-red-500' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.email ? 'border-red-500' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Contact Number *
                  </label>
                  <input
                    type="tel"
                    name="contactNumber"
                    value={formData.contactNumber}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.contactNumber ? 'border-red-500' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.contactNumber && <p className="text-red-500 text-xs mt-1">{errors.contactNumber}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Student ID
                  </label>
                  <input
                    type="text"
                    value={student?.studentId || ''}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-100 cursor-not-allowed text-gray-500"
                    disabled
                  />
                  <p className="text-xs text-gray-500 mt-1">Student ID cannot be changed</p>
                </div>
              </div>
            </motion.div>

            {/* Academic Information */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">🎓</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Academic Information</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Class *
                  </label>
                  <select
                    name="class"
                    value={formData.class}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                    required
                  >
                    <option value="reception">Reception</option>
                    <option value="year1">Year 1</option>
                    <option value="year2">Year 2</option>
                    <option value="year3">Year 3</option>
                    <option value="year4">Year 4</option>
                    <option value="year5">Year 5</option>
                    <option value="year6">Year 6</option>
                    <option value="year7">Year 7</option>
                    <option value="year8">Year 8</option>
                    <option value="year9">Year 9</option>
                    <option value="year10">Year 10</option>
                    <option value="year11">Year 11</option>
                    <option value="year12">Year 12</option>
                    <option value="year13">Year 13</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Section
                  </label>
                  <select
                    name="section"
                    value={formData.section}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                    <option value="D">Section D</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Roll Number *
                  </label>
                  <input
                    type="text"
                    name="rollNumber"
                    value={formData.rollNumber}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.rollNumber ? 'border-red-500' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.rollNumber && <p className="text-red-500 text-xs mt-1">{errors.rollNumber}</p>}
                </div>
              </div>
            </motion.div>

            {/* Subject Selection */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">📚</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Subject Selection</h3>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Subjects *
                </label>
                {subjectsLoading ? (
                  <div className="flex items-center space-x-3 p-4 bg-blue-50 rounded-xl border border-blue-200">
                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm text-blue-700">Loading subjects...</span>
                  </div>
                ) : availableSubjects.length === 0 ? (
                  <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="text-sm text-gray-500">No subjects available for this class</span>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-80 overflow-y-auto border border-gray-200 rounded-xl p-4 bg-white/50 backdrop-blur-sm">
                    {availableSubjects.map((subject) => {
                      const isSSCOrHSC = formData.class === 'year12' || formData.class === 'year13';
                      const hasPapers = subject.papers;

                      if (isSSCOrHSC && hasPapers) {
                        // For SSC/HSC subjects with papers, show both options
                        return (
                          <motion.div
                            key={subject._id}
                            className="space-y-2 p-3 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-200"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.3 }}
                          >
                            <div className="font-medium text-sm text-gray-800">{subject.name.replace(' 1st Paper', '').replace(' 2nd Paper', '')}</div>
                            <div className="flex space-x-6 ml-4">
                              <label className="flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={isSubjectSelected(subject._id, '1st')}
                                  onChange={() => handleSubjectToggle(subject._id, '1st')}
                                  className="mr-3 w-4 h-4 text-indigo-600 bg-gray-100 border-gray-300 rounded focus:ring-indigo-500 focus:ring-2"
                                />
                                <span className="text-sm font-medium text-gray-700">1st Paper</span>
                              </label>
                              <label className="flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={isSubjectSelected(subject._id, '2nd')}
                                  onChange={() => handleSubjectToggle(subject._id, '2nd')}
                                  className="mr-3 w-4 h-4 text-indigo-600 bg-gray-100 border-gray-300 rounded focus:ring-indigo-500 focus:ring-2"
                                />
                                <span className="text-sm font-medium text-gray-700">2nd Paper</span>
                              </label>
                            </div>
                          </motion.div>
                        );
                      } else {
                        // For regular subjects
                        return (
                          <motion.label
                            key={subject._id}
                            className="flex items-center p-3 bg-white/80 rounded-xl hover:bg-white/90 transition-all duration-300 cursor-pointer border border-gray-100"
                            whileHover={{ scale: 1.02 }}
                          >
                            <input
                              type="checkbox"
                              checked={isSubjectSelected(subject._id)}
                              onChange={() => handleSubjectToggle(subject._id)}
                              className="mr-3 w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 focus:ring-2"
                            />
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-blue-400 rounded-lg flex items-center justify-center">
                                <span className="text-white text-xs">📖</span>
                              </div>
                              <div>
                                <span className="text-sm font-medium text-gray-800">{subject.name}</span>
                                {subject.type === 'optional' && (
                                  <span className="text-xs text-orange-600 ml-2 font-medium">(Optional)</span>
                                )}
                              </div>
                            </div>
                          </motion.label>
                        );
                      }
                    })}
                  </div>
                )}
                {errors.subjects && <p className="text-red-500 text-xs mt-2">{errors.subjects}</p>}
                <p className="text-xs text-gray-500 mt-3 bg-blue-50 p-3 rounded-xl border border-blue-200">
                  Select subjects for this student. For SSC/HSC, choose specific papers where applicable.
                </p>
              </div>
            </motion.div>

            {/* Personal Information */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">🌐</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Personal Information</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Date of Birth *
                  </label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.dateOfBirth ? 'border-red-500' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.dateOfBirth && <p className="text-red-500 text-xs mt-1">{errors.dateOfBirth}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Contact Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Address
                  </label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 resize-none"
                    placeholder="Student's residential address"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Parent Contact Number
                  </label>
                  <input
                    type="tel"
                    name="parentContact"
                    value={formData.parentContact}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                    placeholder="Parent's contact number"
                  />
                </div>
              </div>
            </motion.div>

            {/* Account Status */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">⚙️</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Account Settings</h3>
              </div>

              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-800 mb-1">Account Status</h4>
                    <p className="text-xs text-gray-600">Control whether this student account is active</p>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`text-sm font-medium ${formData.isActive ? 'text-green-600' : 'text-red-600'}`}>
                      {formData.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={formData.isActive}
                        onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                    </label>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-3 bg-white/50 p-3 rounded-xl">
                  Deactivate account instead of deleting (records cannot be permanently deleted for data integrity)
                </p>
              </div>
            </motion.div>

            {/* Submit Buttons */}
            <motion.div
              className="flex justify-end space-x-4 pt-8 border-t border-gray-200/50"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 }}
            >
              <motion.button
                type="button"
                onClick={onClose}
                className="px-8 py-3 bg-gradient-to-r from-gray-200 to-gray-300 text-gray-700 rounded-2xl hover:from-gray-300 hover:to-gray-400 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={loading}
              >
                Cancel
              </motion.button>
              <motion.button
                type="submit"
                className="px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-2xl hover:from-green-700 hover:to-emerald-700 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Updating Student...</span>
                  </div>
                ) : (
                  'Update Student'
                )}
              </motion.button>
            </motion.div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditStudentModal;