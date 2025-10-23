import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';

const AddNoticeModal = ({ isOpen, onClose, onNoticeAdded, onNoticeUpdated, editingNotice }) => {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    type: 'academic',
    pinned: false,
    scheduledDate: '',
    published: true
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingNotice) {
      setFormData({
        title: editingNotice.title || '',
        content: editingNotice.content || '',
        type: editingNotice.type || 'academic',
        pinned: editingNotice.pinned || false,
        scheduledDate: editingNotice.scheduledDate ? new Date(editingNotice.scheduledDate).toISOString().slice(0, 16) : '',
        published: editingNotice.published ?? true
      });
      setSelectedFiles([]);
    } else {
      setFormData({
        title: '',
        content: '',
        type: 'academic',
        pinned: false,
        scheduledDate: '',
        published: true
      });
      setSelectedFiles([]);
    }
  }, [editingNotice]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formDataToSend = new FormData();

      // Add form fields
      formDataToSend.append('title', formData.title);
      formDataToSend.append('content', formData.content);
      formDataToSend.append('type', formData.type);
      formDataToSend.append('pinned', formData.pinned.toString());
      formDataToSend.append('published', formData.published.toString());

      // Add scheduled date if provided
      if (formData.scheduledDate) {
        formDataToSend.append('scheduledDate', formData.scheduledDate);
      }

      // Add files only for new notices or if new files are selected
      if (!editingNotice || selectedFiles.length > 0) {
        selectedFiles.forEach((file) => {
          formDataToSend.append('attachments', file);
        });
      }

      const url = editingNotice
        ? `http://localhost:5000/api/notices/${editingNotice._id}`
        : 'http://localhost:5000/api/notices';

      const method = editingNotice ? 'put' : 'post';

      const response = await axios[method](url, formDataToSend, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      if (editingNotice) {
        onNoticeUpdated(response.data);
      } else {
        onNoticeAdded(response.data);
      }

      onClose();
    } catch (error) {
      console.error('Error saving notice:', error);
      alert(`Failed to save notice: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">{editingNotice ? 'Edit Notice' : 'Add New Notice'}</h2>
              <p className="text-blue-100 mt-1">Create or update important announcements</p>
            </div>
            <motion.button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <span className="text-2xl">✕</span>
            </motion.button>
          </div>
        </div>

        {/* Form */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Notice Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                placeholder="Enter notice title..."
                required
              />
            </div>

            {/* Content */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Notice Content *
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({...formData, content: e.target.value})}
                rows={6}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all resize-vertical"
                placeholder="Write your notice content here..."
                required
              />
            </div>

            {/* Type and Publishing Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Notice Type
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                >
                  <option value="general">📢 General</option>
                  <option value="administrative">⚖️ Administrative</option>
                  <option value="academic">🎓 Academic</option>
                  <option value="teacher">👨‍🏫 Teacher</option>
                  <option value="parent">👨‍👩‍👧‍👦 Parent</option>
                  <option value="student">📚 Student</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Publishing Options
                </label>
                <div className="space-y-3">
                  <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                    <input
                      type="radio"
                      name="publish-option"
                      checked={formData.published && !formData.scheduledDate}
                      onChange={() => setFormData({...formData, published: true, scheduledDate: ''})}
                      className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="font-medium text-gray-800">Publish immediately</span>
                      <p className="text-sm text-gray-600">Make this notice visible right away</p>
                    </div>
                  </label>
                  <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                    <input
                      type="radio"
                      name="publish-option"
                      checked={!formData.published && formData.scheduledDate !== undefined}
                      onChange={() => setFormData({...formData, published: false, scheduledDate: formData.scheduledDate || ''})}
                      className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-medium text-gray-800">Schedule for later</span>
                  </label>
                  <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                    <input
                      type="radio"
                      name="publish-option"
                      checked={!formData.published && !formData.scheduledDate}
                      onChange={() => setFormData({...formData, published: false, scheduledDate: ''})}
                      className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-medium text-gray-800">Save as draft</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Scheduled Date */}
            {(!formData.published && formData.scheduledDate !== undefined) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Scheduled Date & Time *
                </label>
                <input
                  type="datetime-local"
                  value={formData.scheduledDate || ''}
                  onChange={(e) => setFormData({...formData, scheduledDate: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                  min={new Date().toISOString().slice(0, 16)}
                  required={!formData.published}
                />
              </motion.div>
            )}

            {/* Additional Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center space-x-3 p-4 bg-red-50 rounded-xl">
                <input
                  type="checkbox"
                  id="pinned"
                  checked={formData.pinned}
                  onChange={(e) => setFormData({...formData, pinned: e.target.checked})}
                  className="w-5 h-5 text-red-600 focus:ring-red-500 rounded"
                />
                <div>
                  <label htmlFor="pinned" className="font-medium text-red-800 cursor-pointer">
                    📌 Pin this notice
                  </label>
                  <p className="text-sm text-red-600">Keep it at the top of the list</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Attachments (Optional)
                </label>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp"
                  onChange={handleFileSelect}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition-all"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Supported: PDF, Word documents, Images (Max 10MB each)
                </p>
              </div>
            </div>

            {/* Selected Files */}
            {selectedFiles.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-blue-50 rounded-xl p-4"
              >
                <h4 className="text-sm font-semibold text-blue-800 mb-3">Selected Files:</h4>
                <div className="space-y-2">
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between bg-white p-3 rounded-lg shadow-sm">
                      <div className="flex items-center space-x-3">
                        <span className="text-blue-500 text-lg">📎</span>
                        <div>
                          <p className="font-medium text-gray-800 text-sm">{file.name}</p>
                          <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50 transition-colors"
                      >
                        <span className="text-lg">✕</span>
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-100">
              <motion.button
                type="button"
                onClick={onClose}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all duration-200 font-medium"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={loading}
              >
                Cancel
              </motion.button>
              <motion.button
                type="submit"
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Saving...</span>
                  </div>
                ) : (
                  editingNotice ? 'Update Notice' : 'Create Notice'
                )}
              </motion.button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default AddNoticeModal;