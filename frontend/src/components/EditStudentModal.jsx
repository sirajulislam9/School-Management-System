import { useState, useEffect } from 'react';
import axios from 'axios';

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
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Edit Student</h2>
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Student ID
                </label>
                <input
                  type="text"
                  value={student?.studentId || ''}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  disabled
                />
                <p className="text-xs text-gray-500 mt-1">Student ID cannot be changed</p>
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
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Subjects *
              </label>
              {subjectsLoading ? (
                <div className="text-sm text-gray-500">Loading subjects...</div>
              ) : availableSubjects.length === 0 ? (
                <div className="text-sm text-gray-500">No subjects available for this class</div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-3">
                  {availableSubjects.map((subject) => {
                    const isSSCOrHSC = formData.class === 'year12' || formData.class === 'year13';
                    const hasPapers = subject.papers;

                    if (isSSCOrHSC && hasPapers) {
                      // For SSC/HSC subjects with papers, show both options
                      return (
                        <div key={subject._id} className="space-y-1">
                          <div className="font-medium text-sm">{subject.name.replace(' 1st Paper', '').replace(' 2nd Paper', '')}</div>
                          <div className="flex space-x-4 ml-4">
                            <label className="flex items-center">
                              <input
                                type="checkbox"
                                checked={isSubjectSelected(subject._id, '1st')}
                                onChange={() => handleSubjectToggle(subject._id, '1st')}
                                className="mr-2"
                              />
                              <span className="text-sm">1st Paper</span>
                            </label>
                            <label className="flex items-center">
                              <input
                                type="checkbox"
                                checked={isSubjectSelected(subject._id, '2nd')}
                                onChange={() => handleSubjectToggle(subject._id, '2nd')}
                                className="mr-2"
                              />
                              <span className="text-sm">2nd Paper</span>
                            </label>
                          </div>
                        </div>
                      );
                    } else {
                      // For regular subjects
                      return (
                        <label key={subject._id} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={isSubjectSelected(subject._id)}
                            onChange={() => handleSubjectToggle(subject._id)}
                            className="mr-2"
                          />
                          <span className="text-sm">{subject.name}</span>
                          {subject.type === 'optional' && (
                            <span className="text-xs text-gray-500 ml-2">(Optional)</span>
                          )}
                        </label>
                      );
                    }
                  })}
                </div>
              )}
              {errors.subjects && <p className="text-red-500 text-xs mt-1">{errors.subjects}</p>}
              <p className="text-xs text-gray-500 mt-1">
                Select subjects for this student. For SSC/HSC, choose specific papers where applicable.
              </p>
            </div>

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

            {/* Account Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Account Status
              </label>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700">Account is active</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Deactivate account instead of deleting (records cannot be permanently deleted)
              </p>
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
                {loading ? 'Updating Student...' : 'Update Student'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditStudentModal;