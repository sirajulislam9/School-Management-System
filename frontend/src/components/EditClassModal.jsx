import { useState, useEffect } from 'react';
import axios from 'axios';

const EditClassModal = ({ isOpen, onClose, onClassUpdated, classData }) => {
  const [className, setClassName] = useState('');
  const [level, setLevel] = useState('');
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const classLevels = [
    'Reception', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6',
    'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'
  ];

  useEffect(() => {
    if (classData) {
      setClassName(classData.name || '');
      setLevel(classData.level || '');
      if (classData.subjects) {
        setSelectedSubjects(classData.subjects.map(sub => sub.name));
      }
    }
  }, [classData]);

  useEffect(() => {
    if (level) {
      fetchSubjectsForLevel(level);
    } else {
      setAvailableSubjects([]);
    }
  }, [level]);

  const fetchSubjectsForLevel = async (selectedLevel) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/subjects/predefined/${selectedLevel}`);
      setAvailableSubjects(response.data);
    } catch (err) {
      console.error('Error fetching subjects:', err);
      setAvailableSubjects([]);
    }
  };

  const handleSubjectToggle = (subjectName) => {
    setSelectedSubjects(prev =>
      prev.includes(subjectName)
        ? prev.filter(name => name !== subjectName)
        : [...prev, subjectName]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!className.trim()) {
      setError('Class name is required');
      return;
    }
    if (!level) {
      setError('Class level is required');
      return;
    }
    if (selectedSubjects.length === 0) {
      setError('At least one subject must be selected');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Get subject IDs from available subjects
      const subjectIds = availableSubjects
        .filter(sub => selectedSubjects.includes(sub.name))
        .map(sub => sub._id);

      const response = await axios.put(`http://localhost:5000/api/classes/${classData._id}`, {
        name: className.trim(),
        level,
        subjects: subjectIds
      });

      console.log('Class updated:', response.data);
      onClassUpdated && onClassUpdated(response.data);
      onClose();
    } catch (err) {
      console.error('Error updating class:', err);
      setError(err.response?.data?.error || 'Failed to update class');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !classData) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">Edit Class</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="className" className="block text-sm font-medium text-gray-700 mb-2">
              Class Name
            </label>
            <input
              type="text"
              id="className"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter class name (e.g., Science Class)"
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="level" className="block text-sm font-medium text-gray-700 mb-2">
              Class Level
            </label>
            <select
              id="level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Select class level</option>
              {classLevels.map(lvl => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </div>

          {availableSubjects.length > 0 && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Subjects (Main subjects are required)
              </label>
              <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-md p-2">
                {availableSubjects.map(subject => (
                  <div key={subject.name} className="flex items-center mb-2">
                    <input
                      type="checkbox"
                      id={subject.name}
                      checked={selectedSubjects.includes(subject.name)}
                      onChange={() => handleSubjectToggle(subject.name)}
                      disabled={subject.type === 'main'}
                      className="mr-2"
                    />
                    <label htmlFor={subject.name} className="text-sm">
                      {subject.name} {subject.type === 'main' ? '(Required)' : '(Optional)'}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition duration-200"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition duration-200 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Updating...' : 'Update Class'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditClassModal;