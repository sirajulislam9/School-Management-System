import { useState, useEffect } from 'react';
import axios from 'axios';
import RichTextEditor from './RichTextEditor';
import { motion } from 'framer-motion';

const AddNewsModal = ({ isOpen, onClose, onNewsAdded, onNewsUpdated, editingNews }) => {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    richContent: '',
    type: 'general',
    tags: '',
    published: false,
    layout: 'single',
    scheduledDate: ''
  });
  const [selectedFeaturedImage, setSelectedFeaturedImage] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingNews) {
      setFormData({
        title: editingNews.title || '',
        content: editingNews.content || '',
        richContent: editingNews.richContent || '',
        type: editingNews.type || 'general',
        tags: editingNews.tags ? editingNews.tags.join(', ') : '',
        published: editingNews.published ?? false,
        layout: editingNews.layout || 'single',
        scheduledDate: editingNews.scheduledDate ? new Date(editingNews.scheduledDate).toISOString().slice(0, 16) : ''
      });
      setSelectedFeaturedImage(null);
    } else {
      setFormData({
        title: '',
        content: '',
        richContent: '',
        type: 'general',
        tags: '',
        published: false,
        layout: 'single',
        scheduledDate: ''
      });
      setSelectedFeaturedImage(null);
    }
  }, [editingNews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formDataToSend = new FormData();

      // Add form fields
      formDataToSend.append('title', formData.title);
      formDataToSend.append('content', formData.content);
      formDataToSend.append('richContent', formData.richContent);
      formDataToSend.append('type', formData.type);
      formDataToSend.append('tags', formData.tags.split(',').map(tag => tag.trim()).join(','));
      formDataToSend.append('published', formData.published.toString());
      formDataToSend.append('layout', formData.layout);

      // Add scheduled date if provided
      if (formData.scheduledDate) {
        formDataToSend.append('scheduledDate', formData.scheduledDate);
      }

      // Add featured image if selected
      if (selectedFeaturedImage) {
        formDataToSend.append('featuredImage', selectedFeaturedImage);
      }

      const url = editingNews
        ? `http://localhost:5000/api/news/${editingNews._id}`
        : 'http://localhost:5000/api/news';

      const method = editingNews ? 'put' : 'post';

      const response = await axios[method](url, formDataToSend, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      if (editingNews) {
        onNewsUpdated(response.data);
      } else {
        onNewsAdded(response.data);
      }

      onClose();
    } catch (error) {
      console.error('Error saving news:', error);
      alert(`Failed to save news: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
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
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 p-6 text-white">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">{editingNews ? 'Edit News' : 'Add New News'}</h2>
              <p className="text-green-100 mt-1">Create or update news articles</p>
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
                News Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                placeholder="Enter news title..."
                required
              />
            </div>

            {/* Rich Content */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                News Content *
              </label>
              <RichTextEditor
                value={formData.richContent}
                onChange={(richContent) => setFormData({...formData, richContent, content: richContent.replace(/<[^>]*>/g, '')})}
                placeholder="Write your news article here..."
              />
            </div>

            {/* Type, Layout, Tags */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  News Type
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                >
                  <option value="general">📢 General</option>
                  <option value="academic">🎓 Academic</option>
                  <option value="event">📅 Event</option>
                  <option value="achievement">🏆 Achievement</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Layout
                </label>
                <select
                  value={formData.layout}
                  onChange={(e) => setFormData({...formData, layout: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                >
                  <option value="single">Single Column</option>
                  <option value="two-column">Two Columns</option>
                  <option value="three-column">Three Columns</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({...formData, tags: e.target.value})}
                  placeholder="school, event, achievement"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                />
              </div>
            </div>

            {/* Publishing Options */}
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
                    className="w-4 h-4 text-green-600 focus:ring-green-500"
                  />
                  <div>
                    <span className="font-medium text-gray-800">Publish immediately</span>
                    <p className="text-sm text-gray-600">Make this news visible right away</p>
                  </div>
                </label>
                <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="radio"
                    name="publish-option"
                    checked={!formData.published && formData.scheduledDate !== undefined}
                    onChange={() => setFormData({...formData, published: false, scheduledDate: formData.scheduledDate || ''})}
                    className="w-4 h-4 text-green-600 focus:ring-green-500"
                  />
                  <span className="font-medium text-gray-800">Schedule for later</span>
                </label>
                <label className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="radio"
                    name="publish-option"
                    checked={!formData.published && !formData.scheduledDate}
                    onChange={() => setFormData({...formData, published: false, scheduledDate: ''})}
                    className="w-4 h-4 text-green-600 focus:ring-green-500"
                  />
                  <span className="font-medium text-gray-800">Save as draft</span>
                </label>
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
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                  min={new Date().toISOString().slice(0, 16)}
                  required={!formData.published}
                />
              </motion.div>
            )}

            {/* Featured Image */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Featured Image (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setSelectedFeaturedImage(e.target.files[0])}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100 transition-all"
              />
              <p className="text-xs text-gray-500 mt-1">
                Recommended: 1200x600px, Max 5MB (JPG, PNG, GIF, WebP)
              </p>
              {selectedFeaturedImage && (
                <div className="mt-2 flex items-center space-x-2">
                  <img
                    src={URL.createObjectURL(selectedFeaturedImage)}
                    alt="Preview"
                    className="w-20 h-12 object-cover rounded border"
                  />
                  <span className="text-sm text-gray-600">{selectedFeaturedImage.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedFeaturedImage(null)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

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
                className="px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl"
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
                  editingNews ? 'Update News' : 'Create News'
                )}
              </motion.button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default AddNewsModal;