import { useState, useEffect } from 'react';
import axios from 'axios';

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
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Add New Teacher</h2>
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
                  disabled={isSubmitted}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.password ? 'border-red-500' : isSubmitted ? 'border-gray-400 bg-gray-100' : 'border-gray-300'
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
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teacher ID *
                </label>
                <input
                  type="text"
                  name="teacherId"
                  value={formData.teacherId}
                  onChange={handleInputChange}
                  placeholder="JUFM-A-B-C-D"
                  disabled={isSubmitted}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.teacherId ? 'border-red-500' : isSubmitted ? 'border-gray-400 bg-gray-100' : 'border-gray-300'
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Education Qualification *
                </label>
                <input
                  type="text"
                  name="educationQualification"
                  value={formData.educationQualification}
                  onChange={handleInputChange}
                  placeholder="e.g., PGCE, B.Ed., M.Sc. in Mathematics"
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.educationQualification ? 'border-red-500' : 'border-gray-300'
                  }`}
                  required
                />
                {errors.educationQualification && <p className="text-red-500 text-xs mt-1">{errors.educationQualification}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Research Subject
                </label>
                <input
                  type="text"
                  name="researchSubject"
                  value={formData.researchSubject}
                  onChange={handleInputChange}
                  placeholder="e.g., Educational Psychology, Curriculum Development"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subjects (Optional - for reference only)
                </label>
                <input
                  type="text"
                  name="subjects"
                  value={formData.subjects}
                  onChange={handleInputChange}
                  placeholder="e.g., English, Mathematics, Science, History"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Teachers will be assigned to classes by their Teacher ID, not by subjects
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Years of Experience
                </label>
                <input
                  type="number"
                  name="experience"
                  value={formData.experience}
                  onChange={handleInputChange}
                  placeholder="e.g., 15"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rank *
                </label>
                <select
                  name="rank"
                  value={formData.rank}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.rank ? 'border-red-500' : 'border-gray-300'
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
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bio
              </label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleInputChange}
                rows={3}
                placeholder="Brief biography of the teacher..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Research Profile Links */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Professional Links
              </label>
              {formData.researchProfileLinks.map((link, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Title (e.g., LinkedIn, ResearchGate)"
                    value={link.title}
                    onChange={(e) => handleResearchLinkChange(index, 'title', e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="url"
                    placeholder="URL"
                    value={link.url}
                    onChange={(e) => handleResearchLinkChange(index, 'url', e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {formData.researchProfileLinks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeResearchLink(index)}
                      className="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addResearchLink}
                className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 text-sm"
              >
                + Add Professional Link
              </button>
            </div>

            {/* Social Media Links */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Social Media Links
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Facebook</label>
                  <input
                    type="url"
                    value={formData.socialLinks.facebook}
                    onChange={(e) => handleSocialLinkChange('facebook', e.target.value)}
                    placeholder="https://facebook.com/username"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Twitter</label>
                  <input
                    type="url"
                    value={formData.socialLinks.twitter}
                    onChange={(e) => handleSocialLinkChange('twitter', e.target.value)}
                    placeholder="https://twitter.com/username"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">LinkedIn</label>
                  <input
                    type="url"
                    value={formData.socialLinks.linkedin}
                    onChange={(e) => handleSocialLinkChange('linkedin', e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">YouTube</label>
                  <input
                    type="url"
                    value={formData.socialLinks.youtube}
                    onChange={(e) => handleSocialLinkChange('youtube', e.target.value)}
                    placeholder="https://youtube.com/@channel"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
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
                {loading ? 'Adding Teacher...' : 'Add Teacher'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddTeacherModal;