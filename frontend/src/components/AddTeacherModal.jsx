import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';

const AddTeacherModal = ({ isOpen, onClose, onTeacherAdded }) => {
  // Function to generate teacher ID
  const generateTeacherId = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const selected = [];
    for (let i = 0; i < 4; i++) {
      selected.push(chars[Math.floor(Math.random() * chars.length)]);
    }
    return `JUFM-${selected.join('-')}`;
  };

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    teacherId: '',
    educationQualification: '',
    researchSubject: '',
    contactNumber: '',
    bio: '',
    subjects: '',
    experience: '',
    rank: '',
    researchProfileLinks: [{ title: '', url: '' }],
    socialLinks: {
      facebook: '',
      twitter: '',
      linkedin: '',
      youtube: ''
    }
  });

  const [profilePhoto, setProfilePhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [generatedTeacherId, setGeneratedTeacherId] = useState('');

  // Auto-generate teacher ID when modal opens
  useEffect(() => {
    if (isOpen && !isSubmitted && !formData.teacherId) {
      const newTeacherId = generateTeacherId();
      setGeneratedTeacherId(newTeacherId);
      setFormData(prev => ({
        ...prev,
        teacherId: newTeacherId
      }));
    }
  }, [isOpen, isSubmitted, formData.teacherId]);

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

  const handleSocialLinkChange = (platform, value) => {
    setFormData(prev => ({
      ...prev,
      socialLinks: {
        ...prev.socialLinks,
        [platform]: value
      }
    }));
  };

  const handleResearchLinkChange = (index, field, value) => {
    const updatedLinks = [...formData.researchProfileLinks];
    updatedLinks[index][field] = value;
    setFormData(prev => ({
      ...prev,
      researchProfileLinks: updatedLinks
    }));
  };

  const addResearchLink = () => {
    setFormData(prev => ({
      ...prev,
      researchProfileLinks: [...prev.researchProfileLinks, { title: '', url: '' }]
    }));
  };

  const removeResearchLink = (index) => {
    setFormData(prev => ({
      ...prev,
      researchProfileLinks: prev.researchProfileLinks.filter((_, i) => i !== index)
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!formData.password.trim()) newErrors.password = 'Password is required';
    if (!formData.teacherId.trim()) newErrors.teacherId = 'Teacher ID is required';
    if (!formData.educationQualification.trim()) newErrors.educationQualification = 'Education qualification is required';
    if (!formData.contactNumber.trim()) newErrors.contactNumber = 'Contact number is required';
    if (!formData.rank.trim()) newErrors.rank = 'Rank is required';

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (formData.password && formData.password.length < 5) {
      newErrors.password = 'Password must be at least 5 characters long';
    }

    // Teacher ID validation (required and must be in correct format)
    if (formData.teacherId.trim()) {
      const teacherIdRegex = /^JUFM-[A-Z]-[A-Z]-[A-Z]-[A-Z]$/;
      if (!teacherIdRegex.test(formData.teacherId)) {
        newErrors.teacherId = 'Teacher ID must be in format JUFM-{4 uppercase letters} (e.g., JUFM-A-B-C-D)';
      }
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

      // Add basic fields
      Object.keys(formData).forEach(key => {
        if (key === 'socialLinks') {
          submitData.append(key, JSON.stringify(formData[key]));
        } else if (key === 'researchProfileLinks') {
          submitData.append(key, JSON.stringify(formData[key]));
        } else if (key === 'subjects') {
          submitData.append(key, formData[key].split(',').map(s => s.trim()).join(','));
        } else if (key === 'teacherId' && formData[key].trim()) {
          submitData.append(key, formData[key]);
        } else if (key !== 'teacherId') {
          submitData.append(key, formData[key]);
        }
      });

      // Add profile photo if selected
      if (profilePhoto) {
        submitData.append('profilePhoto', profilePhoto);
      }

      const response = await axios.post('http://localhost:5000/api/teachers', submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      // Reset form
      setFormData({
        name: '',
        email: '',
        password: '',
        teacherId: '',
        educationQualification: '',
        researchSubject: '',
        contactNumber: '',
        bio: '',
        subjects: '',
        experience: '',
        rank: '',
        researchProfileLinks: [{ title: '', url: '' }],
        socialLinks: {
          facebook: '',
          twitter: '',
          linkedin: '',
          youtube: ''
        }
      });
      setProfilePhoto(null);
      setErrors({});
      setIsSubmitted(false);
      setGeneratedTeacherId('');

      // Set submitted state to disable fields
      setIsSubmitted(true);

      // Notify parent component
      if (onTeacherAdded) {
        onTeacherAdded(response.data);
      }

      // Show success message with credentials
      alert(`Teacher added successfully!\n\nLogin Credentials:\nEmail: ${formData.email}\nTeacher ID: ${generatedTeacherId}\n\nPlease share these credentials with the teacher.`);

      onClose();
    } catch (error) {
      console.error('Error adding teacher:', error);
      if (error.response?.data?.error) {
        alert(`Error: ${error.response.data.error}`);
      } else {
        alert('Failed to add teacher. Please try again.');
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
              className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              Add New Teacher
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
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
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
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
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
                    disabled={isSubmitted}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.password ? 'border-red-500' : isSubmitted ? 'border-gray-400 bg-gray-100' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                  {isSubmitted && (
                    <p className="text-green-600 text-xs mt-1">
                      Password has been set and cannot be changed after account creation.
                    </p>
                  )}
                  {!isSubmitted && (
                    <p className="text-xs text-gray-500 mt-1">
                      Enter a password (minimum 5 characters). Teachers can change it later.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Teacher ID *
                  </label>
                  <input
                    type="text"
                    name="teacherId"
                    value={formData.teacherId}
                    onChange={handleInputChange}
                    placeholder="JUFM-A-B-C-D"
                    disabled={isSubmitted}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.teacherId ? 'border-red-500' : isSubmitted ? 'border-gray-400 bg-gray-100' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.teacherId && <p className="text-red-500 text-xs mt-1">{errors.teacherId}</p>}
                  {isSubmitted ? (
                    <p className="text-green-600 text-xs mt-1">
                      Teacher ID has been set and cannot be changed after account creation.
                    </p>
                  ) : (
                    <p className="text-xs text-gray-500 mt-1">
                      Auto-generated. Format: JUFM-{`{4 uppercase letters}`}
                    </p>
                  )}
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
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Education Qualification *
                  </label>
                  <input
                    type="text"
                    name="educationQualification"
                    value={formData.educationQualification}
                    onChange={handleInputChange}
                    placeholder="e.g., PGCE, B.Ed., M.Sc. in Mathematics"
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.educationQualification ? 'border-red-500' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.educationQualification && <p className="text-red-500 text-xs mt-1">{errors.educationQualification}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Research Subject
                  </label>
                  <input
                    type="text"
                    name="researchSubject"
                    value={formData.researchSubject}
                    onChange={handleInputChange}
                    placeholder="e.g., Educational Psychology, Curriculum Development"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    name="experience"
                    value={formData.experience}
                    onChange={handleInputChange}
                    placeholder="e.g., 15"
                    min="0"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Rank *
                  </label>
                  <select
                    name="rank"
                    value={formData.rank}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 ${
                      errors.rank ? 'border-red-500' : 'border-gray-200'
                    }`}
                    required
                  >
                    <option value="">Select Rank</option>
                    <option value="Principal">Principal</option>
                    <option value="Vice Principal">Vice Principal</option>
                    <option value="Senior Teacher">Senior Teacher</option>
                    <option value="Assistant Teacher">Assistant Teacher</option>
                    <option value="Associate Teacher">Associate Teacher</option>
                  </select>
                  {errors.rank && <p className="text-red-500 text-xs mt-1">{errors.rank}</p>}
                </div>
              </div>

              {/* Bio */}
              <div className="mt-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Bio
                </label>
                <textarea
                  name="bio"
                  value={formData.bio}
                  onChange={handleInputChange}
                  rows={4}
                  placeholder="Brief biography of the teacher..."
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 resize-none"
                />
              </div>
            </motion.div>

            {/* Professional Links */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">🔬</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Professional Links</h3>
              </div>

              <div className="space-y-4">
                {formData.researchProfileLinks.map((link, index) => (
                  <motion.div
                    key={index}
                    className="flex gap-3 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl border border-indigo-200"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="flex-1">
                      <input
                        type="text"
                        placeholder="Title (e.g., LinkedIn, ResearchGate)"
                        value={link.title}
                        onChange={(e) => handleResearchLinkChange(index, 'title', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                      />
                    </div>
                    <div className="flex-1">
                      <input
                        type="url"
                        placeholder="URL"
                        value={link.url}
                        onChange={(e) => handleResearchLinkChange(index, 'url', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                      />
                    </div>
                    {formData.researchProfileLinks.length > 1 && (
                      <motion.button
                        type="button"
                        onClick={() => removeResearchLink(index)}
                        className="px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-300 transform hover:scale-105 shadow-lg"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        ✕
                      </motion.button>
                    )}
                  </motion.div>
                ))}
                <motion.button
                  type="button"
                  onClick={addResearchLink}
                  className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="flex items-center space-x-2">
                    <span>+</span>
                    <span>Add Professional Link</span>
                  </span>
                </motion.button>
              </div>
            </motion.div>

            {/* Social Media Links */}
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
                <h3 className="text-xl font-bold text-gray-800">Social Media Links</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center space-x-2">
                    <span className="text-blue-600">📘</span>
                    <span>Facebook</span>
                  </label>
                  <input
                    type="url"
                    value={formData.socialLinks.facebook}
                    onChange={(e) => handleSocialLinkChange('facebook', e.target.value)}
                    placeholder="https://facebook.com/username"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center space-x-2">
                    <span className="text-blue-400">🐦</span>
                    <span>Twitter</span>
                  </label>
                  <input
                    type="url"
                    value={formData.socialLinks.twitter}
                    onChange={(e) => handleSocialLinkChange('twitter', e.target.value)}
                    placeholder="https://twitter.com/username"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center space-x-2">
                    <span className="text-blue-700">💼</span>
                    <span>LinkedIn</span>
                  </label>
                  <input
                    type="url"
                    value={formData.socialLinks.linkedin}
                    onChange={(e) => handleSocialLinkChange('linkedin', e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center space-x-2">
                    <span className="text-red-500">📺</span>
                    <span>YouTube</span>
                  </label>
                  <input
                    type="url"
                    value={formData.socialLinks.youtube}
                    onChange={(e) => handleSocialLinkChange('youtube', e.target.value)}
                    placeholder="https://youtube.com/@channel"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                  />
                </div>
              </div>
            </motion.div>

            {/* Submit Buttons */}
            <motion.div
              className="flex justify-end space-x-4 pt-8 border-t border-gray-200/50"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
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
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Adding Teacher...</span>
                  </div>
                ) : (
                  'Add Teacher'
                )}
              </motion.button>
            </motion.div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddTeacherModal;