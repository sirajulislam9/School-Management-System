import { useState, useEffect } from 'react';
import axios from 'axios';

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
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Add New Student</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Profile Photo */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Profile Photo (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setProfilePhoto(e.target.files[0])}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              <p className="text-xs text-gray-500 mt-1">
                Recommended: Square image, Max 5MB (JPG, PNG, GIF, WebP)
              </p>
              {profilePhoto && (
                <div className="mt-2 flex items-center space-x-2">
                  <img
                    src={URL.createObjectURL(profilePhoto)}
                    alt="Preview"
                    className="w-16 h-16 object-cover rounded-full border"
                  />
                  <span className="text-sm text-gray-600">{profilePhoto.name}</span>
                  <button
                    type="button"
                    onClick={() => setProfilePhoto(null)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  required
                />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.email ? 'border-red-500' : 'border-gray-300'
                  }`}
                  required
                />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.password ? 'border-red-500' : 'border-gray-300'
                  }`}
                  required
                />
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contact Number *
                </label>
                <input
                  type="tel"
                  name="contactNumber"
                  value={formData.contactNumber}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.contactNumber ? 'border-red-500' : 'border-gray-300'
                  }`}
                  required
                />
                {errors.contactNumber && <p className="text-red-500 text-xs mt-1">{errors.contactNumber}</p>}
              </div>
            </div>

            {/* Academic Information */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Class *
                </label>
                <select
                  name="class"
                  value={formData.class}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Section
                </label>
                <select
                  name="section"
                  value={formData.section}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                  <option value="D">Section D</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Roll Number *
                </label>
                <input
                  type="text"
                  name="rollNumber"
                  value={formData.rollNumber}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.rollNumber ? 'border-red-500' : 'border-gray-300'
                  }`}
                  required
                />
                {errors.rollNumber && <p className="text-red-500 text-xs mt-1">{errors.rollNumber}</p>}
              </div>
            </div>

            {/* Subject Selection */}
            {formData.class && subjects.length > 0 && (
              <div className="w-full">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subjects
                </label>
                <div className="space-y-2">
                  {subjects.map(subject => (
                    <label key={subject._id} className="flex items-center">
                      <input
                        type="checkbox"
                        value={subject._id}
                        checked={formData.subjects.includes(subject._id)}
                        onChange={handleSubjectChange}
                        className="mr-2"
                      />
                      {subject.name}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Generated Student ID */}
            {generatedId && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center">
                  <div className="text-blue-600 mr-2">🎓</div>
                  <div>
                    <h3 className="text-sm font-medium text-blue-800">Generated Student ID</h3>
                    <p className="text-lg font-bold text-blue-900">{generatedId}</p>
                    <p className="text-xs text-blue-600 mt-1">
                      This ID will be automatically assigned to the student
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Personal Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date of Birth *
                </label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.dateOfBirth ? 'border-red-500' : 'border-gray-300'
                  }`}
                  required
                />
                {errors.dateOfBirth && <p className="text-red-500 text-xs mt-1">{errors.dateOfBirth}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Gender
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Contact Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address
                </label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Student's residential address"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Parent Contact Number
                </label>
                <input
                  type="tel"
                  name="parentContact"
                  value={formData.parentContact}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Parent's contact number"
                />
              </div>
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-4 pt-6 border-t">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition duration-200"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition duration-200 disabled:opacity-50"
                disabled={loading}
              >
                {loading ? 'Adding Student...' : 'Add Student'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddStudentModal;