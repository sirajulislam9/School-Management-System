import { useState } from 'react';
import SupportTickets from './SupportTickets';
import FAQManagement from './FAQManagement';

const SupportSystem = () => {
  const [activeTab, setActiveTab] = useState('tickets');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Support & Helpdesk</h2>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex">
            <button
              onClick={() => setActiveTab('tickets')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'tickets'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              🎫 Support Tickets
            </button>
            <button
              onClick={() => setActiveTab('faqs')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'faqs'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              ❓ FAQ Management
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'tickets' && <SupportTickets />}
          {activeTab === 'faqs' && <FAQManagement />}
        </div>
      </div>
    </div>
  );
};

export default SupportSystem;