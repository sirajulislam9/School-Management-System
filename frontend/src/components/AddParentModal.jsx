import { useState, useEffect } from 'react';
import axios from 'axios';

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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Add New Parent</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password *
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                required
                minLength={6}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Occupation
              </label>
              <input
                type="text"
                value={formData.occupation}
                onChange={(e) => setFormData({...formData, occupation: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="e.g., Software Engineer, Teacher"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Relationship
              </label>
              <select
                value={formData.relationship}
                onChange={(e) => setFormData({...formData, relationship: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="father">Father</option>
                <option value="mother">Mother</option>
                <option value="guardian">Guardian</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address *
            </label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({...formData, address: e.target.value})}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              required
              placeholder="Full address"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">
                 Student Class *
               </label>
               <select
                 value={formData.studentClass}
                 onChange={(e) => setFormData({...formData, studentClass: e.target.value})}
                 className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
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
               <label className="block text-sm font-medium text-gray-700 mb-1">
                 Student Name *
               </label>
               <select
                 value={formData.studentName}
                 onChange={(e) => setFormData({...formData, studentName: e.target.value})}
                 className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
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

           {/* Additional Students Section */}
           <div className="border-t pt-4">
             <div className="flex items-center justify-between mb-4">
               <h4 className="text-md font-semibold">Add Students from Other Classes</h4>
               <button
                 type="button"
                 onClick={() => setShowAdditional(!showAdditional)}
                 className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
               >
                 {showAdditional ? 'Hide' : 'Show'} Additional Options
               </button>
             </div>

             {showAdditional && (
               <div className="space-y-4">
                 <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">
                     Select Class for Additional Students
                   </label>
                   <select
                     value={additionalClass}
                     onChange={(e) => setAdditionalClass(e.target.value)}
                     className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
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

                 {additionalClass && (
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-2">
                       Select Additional Students
                     </label>
                     <div className="max-h-32 overflow-y-auto border border-gray-300 rounded-md p-3">
                       {additionalFilteredStudents.length === 0 ? (
                         <p className="text-gray-500 text-sm">No students in this class.</p>
                       ) : (
                         <div className="grid grid-cols-1 gap-2">
                           {additionalFilteredStudents.map((student) => (
                             <label key={student._id} className="flex items-center">
                               <input
                                 type="checkbox"
                                 checked={formData.additionalChildren.includes(student.user._id)}
                                 onChange={() => handleAdditionalChildToggle(student.user._id)}
                                 className="mr-2"
                               />
                               <span className="text-sm">
                                 {student.name} (Roll: {student.rollNumber})
                               </span>
                             </label>
                           ))}
                         </div>
                       )}
                     </div>
                   </div>
                 )}
               </div>
             )}
           </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Parent'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddParentModal;