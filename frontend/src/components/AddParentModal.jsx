import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';

const AddParentModal = ({ isOpen, onClose, onParentAdded }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    occupation: '',
    relationship: 'father',
    studentClass: '',
    studentName: '',
    additionalChildren: []
  });
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [showAdditional, setShowAdditional] = useState(false);
  const [additionalClass, setAdditionalClass] = useState('');
  const [additionalFilteredStudents, setAdditionalFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  useEffect(() => {
    // Filter students when class changes
    if (formData.studentClass) {
      // Map frontend class values to backend class values for comparison
      const classMapping = {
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

      const backendClassValue = classMapping[formData.studentClass] || formData.studentClass;
      const filtered = students.filter(student => student.class === backendClassValue);
      setFilteredStudents(filtered);

      // Clear student selection if not in filtered list
      if (formData.studentName) {
        const selectedStudent = filtered.find(student => student.user._id === formData.studentName);
        if (!selectedStudent) {
          setFormData(prev => ({ ...prev, studentName: '' }));
        }
      }
    } else {
      setFilteredStudents([]);
      setFormData(prev => ({ ...prev, studentName: '' }));
    }
  }, [formData.studentClass, formData.studentName, students]);

  useEffect(() => {
    // Filter additional students when additional class changes
    if (additionalClass) {
      // Map frontend class values to backend class values for comparison
      const classMapping = {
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

      const backendClassValue = classMapping[additionalClass] || additionalClass;
      const filtered = students.filter(student => student.class === backendClassValue);
      setAdditionalFilteredStudents(filtered);
    } else {
      setAdditionalFilteredStudents([]);
    }
  }, [additionalClass, students]);

  const fetchData = async () => {
    try {
      const [studentsRes, parentsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/students', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        axios.get('http://localhost:5000/api/parents', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        })
      ]);

      // Filter out students who are already assigned to parents
      const assignedStudentIds = new Set();
      parentsRes.data.forEach(parent => {
        if (parent.children) {
          parent.children.forEach(childId => assignedStudentIds.add(childId));
        }
      });

      const availableStudents = studentsRes.data.filter(student => {
        return !assignedStudentIds.has(student.user._id);
      });

      setStudents(availableStudents);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleAdditionalChildToggle = (studentId) => {
    setFormData(prev => ({
      ...prev,
      additionalChildren: prev.additionalChildren.includes(studentId)
        ? prev.additionalChildren.filter(id => id !== studentId)
        : [...prev.additionalChildren, studentId]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Combine primary and additional children
      const primaryChild = formData.studentName ? [formData.studentName] : [];
      const submitData = {
        ...formData,
        children: [...primaryChild, ...formData.additionalChildren]
      };
      delete submitData.studentClass;
      delete submitData.studentName;
      delete submitData.additionalChildren;

      const response = await axios.post('http://localhost:5000/api/parents', submitData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      onParentAdded(response.data);
      onClose();
      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '',
        address: '',
        occupation: '',
        relationship: 'father',
        studentClass: '',
        studentName: '',
        additionalChildren: []
      });
      setShowAdditional(false);
      setAdditionalClass('');
      alert('Parent created successfully!');
    } catch (error) {
      console.error('Error creating parent:', error);
      alert(`Failed to create parent: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };


  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-8">
          <div className="flex justify-between items-center mb-8">
            <motion.h2
              className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              Add New Parent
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
            {/* Basic Information */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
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
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Password *
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                    required
                    minLength={6}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Occupation
                  </label>
                  <input
                    type="text"
                    value={formData.occupation}
                    onChange={(e) => setFormData({...formData, occupation: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                    placeholder="e.g., Software Engineer, Teacher"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Relationship
                  </label>
                  <select
                    value={formData.relationship}
                    onChange={(e) => setFormData({...formData, relationship: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                  >
                    <option value="father">Father</option>
                    <option value="mother">Mother</option>
                    <option value="guardian">Guardian</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </motion.div>

            {/* Address Information */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">🏠</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Address Information</h3>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Address *
                </label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 resize-none"
                  required
                  placeholder="Full address"
                />
              </div>
            </motion.div>

            {/* Student Management */}
            <motion.div
              className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-white text-lg">👨‍🎓</span>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Student Management</h3>
              </div>

              {/* Primary Student Selection */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 mb-6">
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center space-x-2">
                  <span className="text-blue-500">🎯</span>
                  <span>Primary Student</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Student Class *
                    </label>
                    <select
                      value={formData.studentClass}
                      onChange={(e) => setFormData({...formData, studentClass: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                      required
                    >
                      <option value="">Select Class</option>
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
                      Student Name *
                    </label>
                    <select
                      value={formData.studentName}
                      onChange={(e) => setFormData({...formData, studentName: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300 disabled:bg-gray-100 disabled:cursor-not-allowed"
                      required
                      disabled={!formData.studentClass}
                    >
                      <option value="">
                        {formData.studentClass ? 'Select Student' : 'Select a class first'}
                      </option>
                      {filteredStudents.map((student) => (
                        <option key={student._id} value={student.user._id}>
                          {student.name} (Roll: {student.rollNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

             {/* Additional Students Section */}
             <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6">
               <div className="flex items-center justify-between mb-4">
                 <h4 className="text-lg font-semibold text-gray-800 flex items-center space-x-2">
                   <span className="text-green-500">➕</span>
                   <span>Add Students from Other Classes</span>
                 </h4>
                 <motion.button
                   type="button"
                   onClick={() => setShowAdditional(!showAdditional)}
                   className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-sm rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 shadow-lg"
                   whileHover={{ scale: 1.05 }}
                   whileTap={{ scale: 0.95 }}
                 >
                   {showAdditional ? 'Hide' : 'Show'} Additional Options
                 </motion.button>
               </div>

               {showAdditional && (
                 <motion.div
                   className="space-y-4"
                   initial={{ opacity: 0, height: 0 }}
                   animate={{ opacity: 1, height: 'auto' }}
                   exit={{ opacity: 0, height: 0 }}
                   transition={{ duration: 0.3 }}
                 >
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                       <label className="block text-sm font-semibold text-gray-700 mb-2">
                         Select Class for Additional Students
                       </label>
                       <select
                         value={additionalClass}
                         onChange={(e) => setAdditionalClass(e.target.value)}
                         className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-300"
                       >
                         <option value="">Select Class</option>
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
                   </div>

                   {additionalClass && (
                     <div>
                       <label className="block text-sm font-semibold text-gray-700 mb-3">
                         Select Additional Students
                       </label>
                       <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-xl p-4 bg-white/50 backdrop-blur-sm">
                         {additionalFilteredStudents.length === 0 ? (
                           <p className="text-gray-500 text-sm text-center py-4">No students available in this class.</p>
                         ) : (
                           <div className="grid grid-cols-1 gap-3">
                             {additionalFilteredStudents.map((student) => (
                               <motion.label
                                 key={student._id}
                                 className="flex items-center p-3 bg-white/80 rounded-xl hover:bg-white/90 transition-all duration-300 cursor-pointer"
                                 whileHover={{ scale: 1.02 }}
                               >
                                 <input
                                   type="checkbox"
                                   checked={formData.additionalChildren.includes(student.user._id)}
                                   onChange={() => handleAdditionalChildToggle(student.user._id)}
                                   className="mr-3 w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
                                 />
                                 <div className="flex items-center space-x-3">
                                   <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-400 rounded-lg flex items-center justify-center">
                                     <span className="text-white text-xs">👨‍🎓</span>
                                   </div>
                                   <div>
                                     <span className="text-sm font-medium text-gray-800">
                                       {student.name}
                                     </span>
                                     <p className="text-xs text-gray-600">
                                       Roll: {student.rollNumber}
                                     </p>
                                   </div>
                                 </div>
                               </motion.label>
                             ))}
                           </div>
                         )}
                       </div>
                     </div>
                   )}
                 </motion.div>
               )}
             </div>
           </motion.div>

            {/* Submit Buttons */}
            <motion.div
              className="flex justify-end space-x-4 pt-8 border-t border-gray-200/50"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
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
                disabled={loading}
                className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Creating...</span>
                  </div>
                ) : (
                  'Create Parent'
                )}
              </motion.button>
            </motion.div>
        </form>
      </div>
    </div>
    </div>
  );
};

export default AddParentModal;