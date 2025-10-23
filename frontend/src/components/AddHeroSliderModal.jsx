import { useState, useEffect } from 'react';
import axios from 'axios';

const AddHeroSliderModal = ({ isOpen, onClose, onHeroSliderAdded, onHeroSliderUpdated, editingHeroSlider }) => {
  const [formData, setFormData] = useState({
    title: '',
    text: '',
    buttons: [],
    order: 0,
    active: true
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingHeroSlider) {
      setFormData({
        title: editingHeroSlider.title || '',
        text: editingHeroSlider.text || '',
        buttons: editingHeroSlider.buttons || [],
        order: editingHeroSlider.order || 0,
        active: editingHeroSlider.active ?? true
      });
      setSelectedImage(null);
    } else {
      setFormData({
        title: '',
        text: '',
        buttons: [],
        order: 0,
        active: true
      });
      setSelectedImage(null);
    }
  }, [editingHeroSlider]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formDataToSend = new FormData();

      // Add form fields
      formDataToSend.append('title', formData.title);
      formDataToSend.append('text', formData.text);
      formDataToSend.append('buttons', JSON.stringify(formData.buttons));
      formDataToSend.append('order', formData.order.toString());
      formDataToSend.append('active', formData.active.toString());

      // Add image if selected
      if (selectedImage) {
        formDataToSend.append('image', selectedImage);
      }

      const url = editingHeroSlider
        ? `http://localhost:5000/api/hero-sliders/${editingHeroSlider._id}`
        : 'http://localhost:5000/api/hero-sliders';

      const method = editingHeroSlider ? 'put' : 'post';

      const response = await axios[method](url, formDataToSend, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      if (editingHeroSlider) {
        onHeroSliderUpdated(response.data);
      } else {
        onHeroSliderAdded(response.data);
      }

      onClose();
    } catch (error) {
      console.error('Error saving hero slider:', error);
      alert(`Failed to save hero slider: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addButton = () => {
    setFormData(prev => ({
      ...prev,
      buttons: [...prev.buttons, { text: '', link: '', cssClass: '' }]
    }));
  };

  const updateButton = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      buttons: prev.buttons.map((btn, i) =>
        i === index ? { ...btn, [field]: value } : btn
      )
    }));
  };

  const removeButton = (index) => {
    setFormData(prev => ({
      ...prev,
      buttons: prev.buttons.filter((_, i) => i !== index)
    }));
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
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 p-6 text-white">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">{editingHeroSlider ? 'Edit Hero Slider' : 'Add New Hero Slider'}</h2>
              <p className="text-blue-100 mt-1">Create or update homepage banner content</p>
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
                Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                placeholder="Enter slider title..."
                required
              />
            </div>

            {/* Text */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Text *
              </label>
              <textarea
                value={formData.text}
                onChange={(e) => setFormData({...formData, text: e.target.value})}
                rows={4}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all resize-vertical"
                placeholder="Enter slider text..."
                required
              />
            </div>

            {/* Image */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Background Image (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setSelectedImage(e.target.files[0])}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition-all"
              />
              <p className="text-xs text-gray-500 mt-1">
                Recommended: 1920x1080px, Max 5MB (JPG, PNG, GIF, WebP)
              </p>
              {selectedImage && (
                <div className="mt-2 flex items-center space-x-2">
                  <img
                    src={URL.createObjectURL(selectedImage)}
                    alt="Preview"
                    className="w-20 h-12 object-cover rounded border"
                  />
                  <span className="text-sm text-gray-600">{selectedImage.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedImage(null)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {/* Buttons */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Call-to-Action Buttons (Optional)
              </label>
              <div className="space-y-3">
                {formData.buttons.map((button, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center space-x-2 p-4 bg-gray-50 rounded-xl"
                  >
                    <div className="flex-1 grid grid-cols-3 gap-3">
                      <input
                        type="text"
                        placeholder="Button Text"
                        value={button.text}
                        onChange={(e) => updateButton(index, 'text', e.target.value)}
                        className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Button Link"
                        value={button.link}
                        onChange={(e) => updateButton(index, 'link', e.target.value)}
                        className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="CSS Class (optional)"
                        value={button.cssClass}
                        onChange={(e) => updateButton(index, 'cssClass', e.target.value)}
                        className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    </div>
                    <motion.button
                      type="button"
                      onClick={() => removeButton(index)}
                      className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <span className="text-sm">✕</span>
                    </motion.button>
                  </motion.div>
                ))}
                <motion.button
                  type="button"
                  onClick={addButton}
                  className="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 font-medium"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  + Add Button
                </motion.button>
              </div>
            </div>

            {/* Order and Active */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Display Order
                </label>
                <input
                  type="number"
                  value={formData.order}
                  onChange={(e) => setFormData({...formData, order: parseInt(e.target.value) || 0})}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50/50 backdrop-blur-sm transition-all"
                  min="0"
                />
              </div>

              <div className="flex items-center space-x-3 p-4 bg-blue-50 rounded-xl">
                <input
                  type="checkbox"
                  id="hero-active"
                  checked={formData.active}
                  onChange={(e) => setFormData({...formData, active: e.target.checked})}
                  className="w-5 h-5 text-blue-600 focus:ring-blue-500 rounded"
                />
                <div>
                  <label htmlFor="hero-active" className="font-medium text-blue-800 cursor-pointer">
                    Active Slider
                  </label>
                  <p className="text-sm text-blue-600">Show this slider on homepage</p>
                </div>
              </div>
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
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl hover:from-blue-700 hover:to-cyan-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl"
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
                  editingHeroSlider ? 'Update Hero Slider' : 'Create Hero Slider'
                )}
              </motion.button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default AddHeroSliderModal;