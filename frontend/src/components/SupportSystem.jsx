import { useState } from 'react';
import { motion } from 'framer-motion';
import SupportTickets from './SupportTickets';
import FAQManagement from './FAQManagement';

const SupportSystem = () => {
  const [activeTab, setActiveTab] = useState('tickets');

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <motion.div
        className="flex justify-between items-center"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2 }}
      >
        <motion.h2
          className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          Support & Helpdesk
        </motion.h2>
      </motion.div>

      {/* Tab Navigation */}
      <motion.div
        className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-xl border border-white/20"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <div className="border-b border-gray-200/50">
          <nav className="flex">
            <motion.button
              onClick={() => setActiveTab('tickets')}
              className={`px-8 py-4 text-sm font-medium border-b-2 transition-all duration-300 transform hover:scale-[1.02] ${
                activeTab === 'tickets'
                  ? 'border-blue-500 text-blue-600 bg-blue-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50/50'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="flex items-center space-x-2">
                <span>🎫</span>
                <span>Support Tickets</span>
              </span>
            </motion.button>
            <motion.button
              onClick={() => setActiveTab('faqs')}
              className={`px-8 py-4 text-sm font-medium border-b-2 transition-all duration-300 transform hover:scale-[1.02] ${
                activeTab === 'faqs'
                  ? 'border-green-500 text-green-600 bg-green-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50/50'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="flex items-center space-x-2">
                <span>❓</span>
                <span>FAQ Management</span>
              </span>
            </motion.button>
          </nav>
        </div>

        <motion.div
          className="p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          {activeTab === 'tickets' && <SupportTickets />}
          {activeTab === 'faqs' && <FAQManagement />}
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default SupportSystem;