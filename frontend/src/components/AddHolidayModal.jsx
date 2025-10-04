import { useState, useEffect } from 'react';
import axios from 'axios';

const AddHolidayModal = ({ isOpen, onClose, onHolidayAdded, editingHoliday, onHolidayUpdated }) => {
  const [formData, setFormData] = useState({
    title: '',
    startDate: '',
    endDate: '',
    type: 'other',
    description: '',
    isRecurring: false
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingHoliday) {
      setFormData({
        title: editingHoliday.title || '',
        startDate: editingHoliday.startDate ? new Date(editingHoliday.startDate).toISOString().split('T')[0] : '',
        endDate: editingHoliday.endDate ? new Date(editingHoliday.endDate).toISOString().split('T')[0] : '',
        type: editingHoliday.type || 'other',
        description: editingHoliday.description || '',
        isRecurring: editingHoliday.isRecurring || false
      });
    } else {
      setFormData({
        title: '',
        startDate: '',
        endDate: '',
        type: 'other',
        description: '',
        isRecurring: false
      });
    }
  }, [editingHoliday]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const holidayData = {
        title: formData.title,
        startDate: formData.startDate,
        ...(formData.endDate ? { endDate: formData.endDate } : { endDate: formData.startDate }), // If no end date, use start date
        type: formData.type,
        description: formData.description,
        isRecurring: formData.isRecurring
      };

      if (editingHoliday) {
        // Update existing holiday
        const response = await axios.put(
          `http://localhost:5000/api/holidays/${editingHoliday._id}`,
          holidayData,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
        onHolidayUpdated(response.data);
      } else {
        // Create new holiday
        const response = await axios.post(
          'http://localhost:5000/api/holidays',
          holidayData,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
        onHolidayAdded(response.data);
      }

      onClose();
    } catch (error) {
      console.error('Error saving holiday:', error);
      alert('Failed to save holiday: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800">
            {editingHoliday ? 'Edit Holiday' : 'Add New Holiday'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-xl"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="e.g., Independence Day"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date
              </label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                min={formData.startDate}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <p className="text-xs text-gray-500 mt-1">Leave empty for single day</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({...formData, type: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="other">Other</option>
              <option value="government">Government</option>
              <option value="school">School</option>
              <option value="religious">Religious</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Optional description..."
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="isRecurring"
              checked={formData.isRecurring}
              onChange={(e) => setFormData({...formData, isRecurring: e.target.checked})}
              className="mr-2"
            />
            <label htmlFor="isRecurring" className="text-sm text-gray-700">
              Recurring annually
            </label>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Saving...' : (editingHoliday ? 'Update Holiday' : 'Add Holiday')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddHolidayModal;