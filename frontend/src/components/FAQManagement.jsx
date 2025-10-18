import { useState, useEffect } from 'react';
import axios from 'axios';

const FAQManagement = () => {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingFaq, setEditingFaq] = useState(null);
  const [filterCategory, setFilterCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Form states
  const [faqForm, setFaqForm] = useState({
    question: '',
    answer: '',
    category: 'general',
    tags: '',
    isPublished: true,
    order: 0
  });

  useEffect(() => {
    fetchFAQs();
  }, []);

  const fetchFAQs = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/support/faqs/admin', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setFaqs(response.data);
    } catch (error) {
      console.error('Error fetching FAQs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingFaq
        ? `http://localhost:5000/api/support/faqs/${editingFaq._id}`
        : 'http://localhost:5000/api/support/faqs';

      const method = editingFaq ? 'put' : 'post';

      const response = await axios[method](url, faqForm, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (editingFaq) {
        setFaqs(faqs.map(faq => faq._id === editingFaq._id ? response.data : faq));
      } else {
        setFaqs([response.data, ...faqs]);
      }

      resetForm();
    } catch (error) {
      console.error('Error saving FAQ:', error);
      alert('Failed to save FAQ. Please try again.');
    }
  };

  const handleDelete = async (faqId) => {
    if (!window.confirm('Are you sure you want to delete this FAQ?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/support/faqs/${faqId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setFaqs(faqs.filter(faq => faq._id !== faqId));
    } catch (error) {
      console.error('Error deleting FAQ:', error);
      alert('Failed to delete FAQ. Please try again.');
    }
  };

  const handleEdit = (faq) => {
    setFaqForm({
      question: faq.question,
      answer: faq.answer,
      category: faq.category,
      tags: faq.tags ? faq.tags.join(', ') : '',
      isPublished: faq.isPublished,
      order: faq.order || 0
    });
    setEditingFaq(faq);
    setShowCreateForm(true);
  };

  const resetForm = () => {
    setFaqForm({
      question: '',
      answer: '',
      category: 'general',
      tags: '',
      isPublished: true,
      order: 0
    });
    setEditingFaq(null);
    setShowCreateForm(false);
  };

  const filteredFAQs = faqs.filter(faq => {
    if (filterCategory && faq.category !== filterCategory) return false;
    if (searchTerm && !faq.question.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !faq.answer.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  if (loading) return <div className="text-center py-8">Loading FAQs...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">FAQ Management</h2>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
        >
          + Add FAQ
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search questions and answers..."
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">All Categories</option>
              <option value="technical">Technical</option>
              <option value="academic">Academic</option>
              <option value="administrative">Administrative</option>
              <option value="billing">Billing</option>
              <option value="general">General</option>
            </select>
          </div>
          <button
            onClick={() => { setSearchTerm(''); setFilterCategory(''); }}
            className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* FAQ List */}
      <div className="space-y-4">
        {filteredFAQs.map(faq => (
          <div key={faq._id} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2">{faq.question}</h3>
                <p className="text-gray-600 mb-3 line-clamp-3">{faq.answer}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    faq.category === 'technical' ? 'bg-blue-100 text-blue-800' :
                    faq.category === 'academic' ? 'bg-green-100 text-green-800' :
                    faq.category === 'administrative' ? 'bg-purple-100 text-purple-800' :
                    faq.category === 'billing' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {faq.category}
                  </span>
                  {faq.isPublished ? (
                    <span className="px-2 py-1 rounded text-xs bg-green-100 text-green-800">
                      Published
                    </span>
                  ) : (
                    <span className="px-2 py-1 rounded text-xs bg-gray-100 text-gray-800">
                      Draft
                    </span>
                  )}
                  {faq.tags && faq.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {faq.tags.slice(0, 3).map(tag => (
                        <span key={tag} className="px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">
                          #{tag}
                        </span>
                      ))}
                      {faq.tags.length > 3 && (
                        <span className="text-xs text-gray-500">+{faq.tags.length - 3} more</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-2 ml-4">
                <button
                  onClick={() => handleEdit(faq)}
                  className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition duration-200"
                  title="Edit FAQ"
                >
                  ✏️ Edit
                </button>
                <button
                  onClick={() => handleDelete(faq._id)}
                  className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition duration-200"
                  title="Delete FAQ"
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
            <div className="text-xs text-gray-500 border-t pt-2">
              <span>Views: {faq.viewCount}</span>
              <span className="ml-4">Helpful: {faq.helpfulCount}</span>
              <span className="ml-4">Order: {faq.order}</span>
            </div>
          </div>
        ))}

        {filteredFAQs.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
            <div className="text-4xl mb-4">❓</div>
            <h3 className="text-xl font-bold text-gray-600 mb-2">No FAQs found</h3>
            <p className="text-gray-500 text-sm max-w-xs mx-auto mb-4">
              {faqs.length === 0 ? 'Create your first FAQ to help users.' : 'Try adjusting your search criteria.'}
            </p>
            {faqs.length === 0 && (
              <button
                onClick={() => setShowCreateForm(true)}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200"
              >
                Add First FAQ
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create/Edit FAQ Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">{editingFaq ? 'Edit FAQ' : 'Create New FAQ'}</h3>
              <button
                onClick={resetForm}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question *</label>
                <input
                  type="text"
                  value={faqForm.question}
                  onChange={(e) => setFaqForm({...faqForm, question: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Answer *</label>
                <textarea
                  value={faqForm.answer}
                  onChange={(e) => setFaqForm({...faqForm, answer: e.target.value})}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select
                    value={faqForm.category}
                    onChange={(e) => setFaqForm({...faqForm, category: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="general">General</option>
                    <option value="technical">Technical</option>
                    <option value="academic">Academic</option>
                    <option value="administrative">Administrative</option>
                    <option value="billing">Billing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Order</label>
                  <input
                    type="number"
                    value={faqForm.order}
                    onChange={(e) => setFaqForm({...faqForm, order: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    min="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={faqForm.tags}
                  onChange={(e) => setFaqForm({...faqForm, tags: e.target.value})}
                  placeholder="login, password, account"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isPublished"
                  checked={faqForm.isPublished}
                  onChange={(e) => setFaqForm({...faqForm, isPublished: e.target.checked})}
                  className="mr-2"
                />
                <label htmlFor="isPublished" className="text-sm font-medium text-gray-700">
                  Publish this FAQ
                </label>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                  {editingFaq ? 'Update FAQ' : 'Create FAQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FAQManagement;