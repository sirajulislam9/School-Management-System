import { useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';

const EditHeroSliderForm = ({ slider, onBack, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: slider?.title || '',
    text: slider?.text || '',
    order: slider?.order || 0,
    active: slider?.active ?? true,
    buttons: slider?.buttons || []
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(
    slider?.image ? `http://localhost:5000/api/hero-sliders/image/${slider.image.filename}` : null
  );
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target.result);
      reader.readAsDataURL(file);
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

  const validateForm = () => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.text.trim()) newErrors.text = 'Text is required';
    if (formData.order < 0) newErrors.order = 'Order must be non-negative';

    // Validate buttons
    formData.buttons.forEach((btn, index) => {
      if (btn.text.trim() && !btn.link.trim()) {
        newErrors[`button_${index}_link`] = 'Link is required if text is provided';
      }
      if (!btn.text.trim() && btn.link.trim()) {
        newErrors[`button_${index}_text`] = 'Text is required if link is provided';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('title', formData.title.trim());
      formDataToSend.append('text', formData.text.trim());
      formDataToSend.append('order', formData.order);
      formDataToSend.append('active', formData.active.toString());
      formDataToSend.append('buttons', JSON.stringify(
        formData.buttons.filter(btn => btn.text.trim() && btn.link.trim())
      ));

      if (selectedImage) {
        formDataToSend.append('image', selectedImage);
      }

      await axios.put(`http://localhost:5000/api/hero-sliders/${slider._id}`, formDataToSend, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      // Refresh hero sliders
      const slidersResponse = await axios.get('http://localhost:5000/api/hero-sliders/admin', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      // Update parent state if needed
      window.dispatchEvent(new CustomEvent('heroSlidersUpdated', { detail: slidersResponse.data }));

      alert('Hero slider updated successfully!');
      onSuccess();
    } catch (error) {
      console.error('Error updating hero slider:', error);
      alert(`Failed to update hero slider: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="space-y-6"
    >
      <div className="flex items-center mb-6">
        <motion.button
          onClick={onBack}
          className="mr-4 text-blue-600 hover:text-blue-800 flex items-center space-x-2"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <span>←</span>
          <span>Back</span>
        </motion.button>
        <motion.h2
          className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          Edit Hero Slider
        </motion.h2>
      </div>

      <motion.form
        onSubmit={handleSubmit}
        className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column */}
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all duration-200 ${
                  errors.title
                    ? 'border-red-300 focus:ring-red-500 bg-red-50'
                    : 'border-gray-200 focus:ring-blue-500 bg-white/50 backdrop-blur-sm'
                }`}
                placeholder="Enter slider title"
              />
              {errors.title && (
                <p className="text-red-500 text-sm mt-1">{errors.title}</p>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Text *
              </label>
              <textarea
                rows={4}
                value={formData.text}
                onChange={(e) => setFormData(prev => ({ ...prev, text: e.target.value }))}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all duration-200 resize-none ${
                  errors.text
                    ? 'border-red-300 focus:ring-red-500 bg-red-50'
                    : 'border-gray-200 focus:ring-blue-500 bg-white/50 backdrop-blur-sm'
                }`}
                placeholder="Enter slider description text"
              />
              {errors.text && (
                <p className="text-red-500 text-sm mt-1">{errors.text}</p>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 }}
            >
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Order
              </label>
              <input
                type="number"
                value={formData.order}
                onChange={(e) => setFormData(prev => ({ ...prev, order: parseInt(e.target.value) || 0 }))}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all duration-200 ${
                  errors.order
                    ? 'border-red-300 focus:ring-red-500 bg-red-50'
                    : 'border-gray-200 focus:ring-blue-500 bg-white/50 backdrop-blur-sm'
                }`}
                min="0"
              />
              {errors.order && (
                <p className="text-red-500 text-sm mt-1">{errors.order}</p>
              )}
            </motion.div>

            <motion.div
              className="flex items-center space-x-3"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 }}
            >
              <input
                type="checkbox"
                id="active"
                checked={formData.active}
                onChange={(e) => setFormData(prev => ({ ...prev, active: e.target.checked }))}
                className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
              />
              <label htmlFor="active" className="text-sm font-semibold text-gray-700">
                Active Slider
              </label>
            </motion.div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Image (Optional - leave empty to keep current)
              </label>
              <div className="space-y-3">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-gradient-to-r file:from-blue-500 file:to-blue-600 file:text-white hover:file:from-blue-600 hover:file:to-blue-700 transition-all duration-200"
                />
                {imagePreview && (
                  <motion.div
                    className="relative w-full h-48 rounded-xl overflow-hidden shadow-lg"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedImage(null);
                        setImagePreview(slider?.image ? `http://localhost:5000/api/hero-sliders/image/${slider.image.filename}` : null);
                      }}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600 transition-colors"
                    >
                      ×
                    </button>
                  </motion.div>
                )}
              </div>
            </motion.div>

            {/* Buttons Section */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Buttons (Optional)
              </label>
              <div className="space-y-3">
                {formData.buttons.map((button, index) => (
                  <motion.div
                    key={index}
                    className="flex items-center space-x-2 p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    <div className="flex-1 space-y-2">
                      <input
                        type="text"
                        placeholder="Button Text"
                        value={button.text}
                        onChange={(e) => updateButton(index, 'text', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 text-sm ${
                          errors[`button_${index}_text`]
                            ? 'border-red-300 focus:ring-red-500 bg-red-50'
                            : 'border-gray-200 focus:ring-blue-500 bg-white'
                        }`}
                      />
                      <input
                        type="text"
                        placeholder="Button Link"
                        value={button.link}
                        onChange={(e) => updateButton(index, 'link', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 text-sm ${
                          errors[`button_${index}_link`]
                            ? 'border-red-300 focus:ring-red-500 bg-red-50'
                            : 'border-gray-200 focus:ring-blue-500 bg-white'
                        }`}
                      />
                      <input
                        type="text"
                        placeholder="CSS Class (optional)"
                        value={button.cssClass}
                        onChange={(e) => updateButton(index, 'cssClass', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                      />
                    </div>
                    <motion.button
                      type="button"
                      onClick={() => removeButton(index)}
                      className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      🗑️
                    </motion.button>
                  </motion.div>
                ))}
                <motion.button
                  type="button"
                  onClick={addButton}
                  className="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 transform hover:scale-[1.02]"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  + Add Button
                </motion.button>
              </div>
            </motion.div>
          </div>
        </div>

        <motion.div
          className="flex justify-end space-x-4 mt-8 pt-6 border-t border-gray-100"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <motion.button
            type="button"
            onClick={onBack}
            className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-all duration-200"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            disabled={loading}
          >
            Cancel
          </motion.button>
          <motion.button
            type="submit"
            className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            disabled={loading}
          >
            {loading ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Updating...</span>
              </div>
            ) : (
              'Update Hero Slider'
            )}
          </motion.button>
        </motion.div>
      </motion.form>
    </motion.div>
  );
};

export default EditHeroSliderForm;