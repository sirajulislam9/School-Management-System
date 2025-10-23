import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';

const AddStudentModal = ({ isOpen, onClose, onStudentAdded }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    class: '1',
    section: 'A',
    rollNumber: '',
    dateOfBirth: '',
    gender: 'Male',
    address: '',
    contactNumber: '',
    parentContact: '',
    subjects: []
  });

  const [profilePhoto, setProfilePhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [generatedId, setGeneratedId] = useState('');
  const [subjects, setSubjects] = useState([]);

  // Map class levels from student format to subject format (consistent with AddClassModal)
  const mapClassLevel = (classLevel) => {
    console.log('DEBUG: mapClassLevel called with:', classLevel);
    // Use the same class levels as defined in AddClassModal.jsx
    const classLevels = [
      'Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6',
      'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'
    ];

    // If the classLevel is already in the correct format, return it
    if (classLevels.includes(classLevel)) {
      console.log('DEBUG: mapClassLevel result (already correct):', classLevel);
      return classLevel;
    }

    // Handle lowercase format (from form)
    const lowerMapping = {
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

    const result = lowerMapping[classLevel] || classLevel;
    console.log('DEBUG: mapClassLevel result:', result);
    return result;
  };

  // Map class levels to backend format for student creation
  const mapClassToBackend = (classLevel) => {
    console.log('DEBUG: mapClassToBackend called with:', classLevel);
    const mapping = {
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
    const result = mapping[classLevel] || classLevel;
    console.log('DEBUG: mapClassToBackend result:', result);
    return result;
  };

  // Generate student ID and fetch subjects when class changes
  useEffect(() => {
    console.log('DEBUG: useEffect triggered for class change:', formData.class);
    const generateStudentId = async () => {
      try {
        const backendClass = mapClassToBackend(formData.class);
        console.log('DEBUG: Fetching next ID for backend class:', backendClass);
        const response = await axios.get(`http://localhost:5000/api/students/next-id/${backendClass}`);
        setGeneratedId(response.data.studentId);
        console.log('DEBUG: Generated ID:', response.data.studentId);
      } catch (error) {
        console.error('Error generating student ID:', error);
        const classPrefix = mapClassToBackend(formData.class).replace(' ', '');
        setGeneratedId(`${classPrefix}-001`);
        console.log('DEBUG: Fallback ID generated:', `${classPrefix}-001`);
      }
    };

    const fetchSubjects = async () => {
      try {
        const mappedLevel = mapClassLevel(formData.class);
        console.log('DEBUG: Fetching subjects for mapped level:', mappedLevel);
        const response = await axios.get(`http://localhost:5000/api/subjects/class/${mappedLevel}`);
        setSubjects(response.data);
        console.log('DEBUG: Fetched subjects:', response.data);
      } catch (err) {
        console.error('Failed to fetch subjects:', err);
        setSubjects([]);
      }
    };

    if (formData.class) {
      generateStudentId();
      fetchSubjects();
    } else {
      setSubjects([]);
    }
  }, [formData.class]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubjectChange = (e) => {
    const { value, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      subjects: checked
        ? [...prev.subjects, value]
        : prev.subjects.filter(s => s !== value)
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!formData.password.trim()) newErrors.password = 'Password is required';
    if (!formData.rollNumber.trim()) newErrors.rollNumber = 'Roll number is required';
    if (!formData.dateOfBirth) newErrors.dateOfBirth = 'Date of birth is required';
    if (!formData.contactNumber.trim()) newErrors.contactNumber = 'Contact number is required';

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (formData.password && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
    }

    // Roll number validation
    if (formData.rollNumber && !/^\d+$/.test(formData.rollNumber)) {
      newErrors.rollNumber = 'Roll number must be numeric';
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
        if (key === 'subjects') {
          // Send subjects as JSON array
          submitData.append('subjects', JSON.stringify(
            formData.subjects.map(subjectId => ({ subject: subjectId, paper: '1st' }))
          ));
        } else if (key === 'class') {
          submitData.append(key, mapClassToBackend(formData[key]));
        } else {
          submitData.append(key, formData[key]);
        }
      });

      // Add profile photo if selected
      if (profilePhoto) {
        submitData.append('profilePhoto', profilePhoto);
      }

      const response = await axios.post('http://localhost:5000/api/students', submitData, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      // Reset form
      setFormData({
        name: '',
        email: '',
        password: '',
        class: 'reception',
        section: 'A',
        rollNumber: '',
        dateOfBirth: '',
        gender: 'Male',
        address: '',
        contactNumber: '',
        parentContact: '',
        subjects: []
      });
      setProfilePhoto(null);
      setGeneratedId('');
      setSubjects([]);
      setErrors({});

      // Notify parent component
      if (onStudentAdded) {
        onStudentAdded(response.data);
      }

      onClose();
      alert('Student added successfully');
    } catch (error) {
      console.error('Error adding student:', error);
      if (error.response?.data?.error) {
        alert(`Error: ${error.response.data.error}`);
      } else {
        alert('Failed to add student. Please try again.');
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
              Add New Student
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
                    Password *
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.password ? 'border-red-500' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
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
            {formData.class && subjects.length > 0 && (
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

                <div className="space-y-3 max-h-60 overflow-y-auto border border-gray-200 rounded-xl p-4 bg-white/50 backdrop-blur-sm">
                  {subjects.map((subject, index) => (
                    <motion.label
                      key={subject._id}
                      className="flex items-center p-3 bg-white/80 rounded-xl hover:bg-white/90 transition-all duration-300 cursor-pointer"
                      whileHover={{ scale: 1.02 }}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <input
                        type="checkbox"
                        value={subject._id}
                        checked={formData.subjects.includes(subject._id)}
                        onChange={handleSubjectChange}
                        className="mr-3 w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 focus:ring-2"
                      />
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-blue-400 rounded-lg flex items-center justify-center">
                          <span className="text-white text-xs">📖</span>
                        </div>
                        <span className="text-sm font-medium text-gray-800">{subject.name}</span>
                      </div>
                    </motion.label>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Generated Student ID */}
            {generatedId && (
              <motion.div
                className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 }}
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-2xl">🎓</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-blue-800 mb-1">Generated Student ID</h3>
                    <p className="text-2xl font-bold text-blue-900 mb-2">{generatedId}</p>
                    <p className="text-sm text-blue-600">
                      This ID will be automatically assigned to the student
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Personal Information */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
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
                    <span>Adding Student...</span>
                  </div>
                ) : (
                  'Add Student'
                )}
              </motion.button>
            </motion.div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddStudentModal;