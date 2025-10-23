import { useState, useEffect } from 'react';
import axios from 'axios';
import { AnimatePresence } from 'framer-motion';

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

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 w-full max-w-lg max-h-[90vh] overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-red-600 via-pink-600 to-purple-700 p-6 text-white relative overflow-hidden">
                <div className="absolute inset-0 bg-black/10"></div>
                <div className="absolute -top-10 -right-10 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>
                <div className="relative z-10 flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <motion.div
                      className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm"
                      whileHover={{ scale: 1.1, rotate: 5 }}
                    >
                      <span className="text-2xl">🎉</span>
                    </motion.div>
                    <div>
                      <h3 className="text-xl font-bold">
                        {editingHoliday ? 'Edit Holiday' : 'Add New Holiday'}
                      </h3>
                      <p className="text-red-100 text-sm">
                        {editingHoliday ? 'Update holiday details' : 'Create a new holiday entry'}
                      </p>
                    </div>
                  </div>
                  <motion.button
                    onClick={onClose}
                    className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm hover:bg-white/30 transition-all duration-200"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <span className="text-white text-lg">✕</span>
                  </motion.button>
                </div>
              </div>

              {/* Form */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                  >
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Holiday Title *
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-200"
                      placeholder="e.g., Independence Day"
                      required
                    />
                  </motion.div>

                  <motion.div
                    className="grid grid-cols-2 gap-4"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                  >
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Start Date *
                      </label>
                      <input
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-200"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        End Date
                      </label>
                      <input
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                        min={formData.startDate}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-200"
                      />
                      <p className="text-xs text-gray-500 mt-1">Leave empty for single day</p>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Holiday Type
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({...formData, type: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-200"
                    >
                      <option value="other">Other</option>
                      <option value="government">Government</option>
                      <option value="school">School</option>
                      <option value="religious">Religious</option>
                    </select>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      rows="3"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white/50 backdrop-blur-sm transition-all duration-200 resize-none"
                      placeholder="Optional description..."
                    />
                  </motion.div>

                  <motion.div
                    className="flex items-center space-x-3 p-4 bg-gray-50/50 rounded-xl backdrop-blur-sm"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                  >
                    <input
                      type="checkbox"
                      id="isRecurring"
                      checked={formData.isRecurring}
                      onChange={(e) => setFormData({...formData, isRecurring: e.target.checked})}
                      className="w-4 h-4 text-red-600 bg-gray-100 border-gray-300 rounded focus:ring-red-500 focus:ring-2"
                    />
                    <label htmlFor="isRecurring" className="text-sm font-medium text-gray-700">
                      🔄 Recurring annually
                    </label>
                  </motion.div>

                  {/* Action Buttons */}
                  <motion.div
                    className="flex justify-end space-x-3 pt-6 border-t border-gray-100/50"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                  >
                    <motion.button
                      type="button"
                      onClick={onClose}
                      className="px-6 py-3 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50/80 backdrop-blur-sm transition-all duration-200 font-medium"
                      disabled={loading}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      Cancel
                    </motion.button>
                    <motion.button
                      type="submit"
                      className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl hover:from-red-700 hover:to-red-800 shadow-lg hover:shadow-xl transition-all duration-300 font-medium disabled:opacity-50"
                      disabled={loading}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {loading ? (
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Saving...</span>
                        </div>
                      ) : (
                        <span>{editingHoliday ? '✏️ Update Holiday' : '🎉 Add Holiday'}</span>
                      )}
                    </motion.button>
                  </motion.div>
                </form>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default AddHolidayModal;