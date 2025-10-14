import { useState, useEffect } from 'react';
import axios from 'axios';

const EditRoutineModal = ({ isOpen, onClose, routine, onRoutineUpdated, classes, subjects }) => {
  const [formData, setFormData] = useState({
    class: '',
    section: 'A',
    dayOfWeek: 'Monday',
    period: 1,
    startTime: '09:00',
    endTime: '09:45',
    subject: '',
    teacher: '',
    room: ''
  });

  const [filteredSubjects, setFilteredSubjects] = useState([]);
  const [availableTeachers, setAvailableTeachers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (routine) {
      setFormData({
        class: routine.classLevel || '',
        section: routine.section || 'A',
        dayOfWeek: routine.dayOfWeek || 'Monday',
        period: routine.period || 1,
        startTime: routine.startTime || '09:00',
        endTime: routine.endTime || '09:45',
        subject: routine.subject?._id || '',
        teacher: routine.teacher?._id || '',
        room: routine.room || ''
      });
    }
  }, [routine]);

  // Filter subjects based on selected class
  useEffect(() => {
    if (formData.class && subjects.length > 0) {
      const applicableSubjects = subjects.filter(subject =>
        subject.applicableClassLevels && subject.applicableClassLevels.includes(formData.class)
      );
      setFilteredSubjects(applicableSubjects);
    } else {
      setFilteredSubjects([]);
    }
  }, [formData.class, subjects]);

  // Fetch available teachers when class, section, and subject change
  useEffect(() => {
    const fetchAvailableTeachers = async () => {
      const { class: selectedClass, section, subject } = formData;
      if (selectedClass && section && subject) {
        try {
          const response = await axios.get(`http://localhost:5000/api/routines/available-teachers?classLevel=${selectedClass}&section=${section}&subject=${subject}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          setAvailableTeachers(response.data);
        } catch (err) {
          console.error('Error fetching available teachers:', err);
          setAvailableTeachers([]);
        }
      } else {
        setAvailableTeachers([]);
      }
    };

    fetchAvailableTeachers();
  }, [formData.class, formData.section, formData.subject]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePeriodChange = (period) => {
    const periodNum = parseInt(period);

    // Calculate start time based on period with break after 4th period
    const periodTimes = {
      1: { start: '09:00', end: '09:45' },
      2: { start: '09:46', end: '10:30' },
      3: { start: '10:31', end: '11:15' },
      4: { start: '11:16', end: '12:00' },
      5: { start: '12:46', end: '13:30' }, // After 45-minute break
      6: { start: '13:31', end: '14:15' }  // After period 5
    };

    const times = periodTimes[periodNum] || { start: '09:00', end: '09:45' };

    setFormData(prev => ({
      ...prev,
      period: periodNum,
      startTime: times.start,
      endTime: times.end
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate required fields
    if (!formData.class || !formData.section || !formData.subject || !formData.teacher || !formData.room) {
      alert('Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.put(`http://localhost:5000/api/routines/${routine._id}`, formData, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      // Notify parent component
      if (onRoutineUpdated) {
        onRoutineUpdated(response.data);
      }

      onClose();
      alert('Routine updated successfully!');
    } catch (error) {
      console.error('Error updating routine:', error);
      if (error.response?.data?.error) {
        alert(`Error: ${error.response.data.error}`);
      } else {
        alert('Failed to update routine. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Edit Routine</h2>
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
                  Class *
                </label>
                <select
                  name="class"
                  value={formData.class}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select Class</option>
                  {classes?.map(cls => (
                    <option key={cls._id} value={cls.level}>{cls.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Section *
                </label>
                <select
                  name="section"
                  value={formData.section}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                  <option value="D">Section D</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Day of Week *
                </label>
                <select
                  name="dayOfWeek"
                  value={formData.dayOfWeek}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Period *
                </label>
                <select
                  name="period"
                  value={formData.period}
                  onChange={(e) => handlePeriodChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  {[1,2,3,4,5,6].map(period => (
                    <option key={period} value={period}>Period {period}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Times auto-adjust for 45-minute break after period 4
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subject *
                </label>
                <select
                  name="subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  disabled={!formData.class}
                >
                  <option value="">
                    {formData.class ? 'Select Subject' : 'Select a class first'}
                  </option>
                  {filteredSubjects.map(subject => (
                    <option key={subject._id} value={subject._id}>{subject.name}</option>
                  ))}
                </select>
                {formData.class && filteredSubjects.length === 0 && (
                  <p className="text-sm text-gray-500 mt-1">
                    No subjects available for this class. Please seed subjects first.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teacher *
                </label>
                <select
                  name="teacher"
                  value={formData.teacher}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  disabled={!formData.class || !formData.subject}
                >
                  <option value="">
                    {formData.class && formData.subject ? 'Select Teacher' : 'Select class and subject first'}
                  </option>
                  {availableTeachers.length > 0 ? availableTeachers.map(teacher => (
                    <option key={teacher._id} value={teacher._id}>{teacher.name}</option>
                  )) : (
                    <option value="" disabled>No teachers available for this subject</option>
                  )}
                </select>
                {formData.class && formData.subject && availableTeachers.length === 0 && (
                  <p className="text-sm text-gray-500 mt-1">
                    No teachers are appointed for this subject. Please appoint teachers first.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Room *
                </label>
                <input
                  type="text"
                  name="room"
                  value={formData.room}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Room 101"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Time *
                </label>
                <input
                  type="time"
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Time *
                </label>
                <input
                  type="time"
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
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
                {loading ? 'Updating Routine...' : 'Update Routine'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditRoutineModal;