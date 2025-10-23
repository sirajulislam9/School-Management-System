import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import AddFAQForm from './AddFAQForm';
import EditFAQForm from './EditFAQForm';

const FAQManagement = () => {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('list');
  const [selectedFaq, setSelectedFaq] = useState(null);
  const [filterCategory, setFilterCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');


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
    setSelectedFaq(faq);
    setActiveSection('edit-faq');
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
        <motion.button
          onClick={() => setActiveSection('add-faq')}
          className="bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <span className="flex items-center space-x-2">
            <span>+</span>
            <span>Add FAQ</span>
          </span>
        </motion.button>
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
                onClick={() => setActiveSection('add-faq')}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200"
              >
                Add First FAQ
              </button>
            )}
          </div>
        )}
      </div>

      {activeSection === 'add-faq' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                Add New FAQ
              </h3>
              <button
                onClick={() => setActiveSection('list')}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ✕
              </button>
            </div>
            <AddFAQForm onBack={() => setActiveSection('list')} onSuccess={() => setActiveSection('list')} />
          </div>
        </div>
      )}
      {activeSection === 'edit-faq' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                Edit FAQ
              </h3>
              <button
                onClick={() => setActiveSection('list')}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ✕
              </button>
            </div>
            <EditFAQForm faq={selectedFaq} onBack={() => setActiveSection('list')} onSuccess={() => setActiveSection('list')} />
          </div>
        </div>
      )}
    </div>
  );
};

export default FAQManagement;