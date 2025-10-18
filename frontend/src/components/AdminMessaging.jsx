import { useState, useEffect } from 'react';
import axios from 'axios';

const AdminMessaging = () => {
  const [activeTab, setActiveTab] = useState('messages');
  const [messages, setMessages] = useState([]);
  const [bulkMessage, setBulkMessage] = useState({
    recipients: [],
    subject: '',
    content: '',
    messageType: 'general',
    sendEmail: false,
    sendSMS: false
  });
  const [availableRecipients, setAvailableRecipients] = useState({
    teachers: [],
    parents: [],
    students: [],
    all: []
  });
  const [loading, setLoading] = useState(false);
  const [alertResults, setAlertResults] = useState(null);

  useEffect(() => {
    fetchMessages();
    fetchRecipients();
  }, []);

  const fetchMessages = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/messages', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setMessages(response.data.messages);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const fetchRecipients = async () => {
    try {
      const types = ['teachers', 'parents', 'students', 'all'];
      const recipientsData = {};

      for (const type of types) {
        const response = await axios.get(`http://localhost:5000/api/messages/recipients/${type}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        recipientsData[type] = response.data;
      }

      setAvailableRecipients(recipientsData);
    } catch (error) {
      console.error('Error fetching recipients:', error);
    }
  };

  const sendBulkMessage = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post('http://localhost:5000/api/messages/bulk', bulkMessage, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      alert('Bulk message sent successfully!');
      setBulkMessage({
        recipients: [],
        subject: '',
        content: '',
        messageType: 'general',
        sendEmail: false,
        sendSMS: false
      });
      fetchMessages();
    } catch (error) {
      console.error('Error sending bulk message:', error);
      alert('Failed to send bulk message');
    } finally {
      setLoading(false);
    }
  };

  const sendAlert = async (type, data) => {
    setLoading(true);
    try {
      let endpoint = '';
      let payload = {};

      switch (type) {
        case 'notices':
          endpoint = `http://localhost:5000/api/messages/alerts/notices/${data.noticeId}`;
          payload = { targetAudience: data.targetAudience, sendEmail: data.sendEmail, sendSMS: data.sendSMS };
          break;
        case 'fees':
          endpoint = 'http://localhost:5000/api/messages/alerts/fees';
          payload = { feeIds: data.feeIds, customMessage: data.customMessage, sendEmail: data.sendEmail, sendSMS: data.sendSMS };
          break;
        case 'attendance':
          endpoint = 'http://localhost:5000/api/messages/alerts/attendance';
          payload = { classId: data.classId, date: data.date, customMessage: data.customMessage, sendEmail: data.sendEmail, sendSMS: data.sendSMS };
          break;
      }

      const response = await axios.post(endpoint, payload, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      setAlertResults(response.data);
      alert(`${type} alerts sent successfully!`);
      fetchMessages();
    } catch (error) {
      console.error(`Error sending ${type} alerts:`, error);
      alert(`Failed to send ${type} alerts`);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (messageId) => {
    try {
      await axios.put(`http://localhost:5000/api/messages/${messageId}/read`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      setMessages(messages.map(msg =>
        msg._id === messageId ? { ...msg, isRead: true, readAt: new Date() } : msg
      ));
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Admin Messaging Center</h2>
      </div>

      {/* Tabs */}
      <div className="flex space-x-4 mb-6 border-b">
        <button
          onClick={() => setActiveTab('messages')}
          className={`pb-2 px-4 ${activeTab === 'messages' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
        >
          All Messages
        </button>
        <button
          onClick={() => setActiveTab('bulk')}
          className={`pb-2 px-4 ${activeTab === 'bulk' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
        >
          Bulk Messaging
        </button>
        <button
          onClick={() => setActiveTab('alerts')}
          className={`pb-2 px-4 ${activeTab === 'alerts' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
        >
          Automated Alerts
        </button>
      </div>

      {/* Messages Tab */}
      {activeTab === 'messages' && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold mb-4">Message History</h3>
          {messages.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No messages found</div>
          ) : (
            messages.map(message => (
              <div
                key={message._id}
                className={`border rounded-lg p-4 ${!message.isRead ? 'bg-blue-50 border-blue-200' : 'bg-white'}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1">
                    <h4 className="font-semibold">{message.subject}</h4>
                    <p className="text-sm text-gray-600">
                      From: {message.sender.name} ({message.sender.role}) →
                      To: {message.receiver.name} ({message.receiver.role})
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-block px-2 py-1 text-xs rounded ${
                      message.messageType === 'urgent' ? 'bg-red-100 text-red-800' :
                      message.messageType === 'bulk' ? 'bg-purple-100 text-purple-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {message.messageType}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(message.createdAt).toLocaleString()}
                    </p>
                    {!message.isRead && (
                      <button
                        onClick={() => markAsRead(message._id)}
                        className="text-xs bg-blue-500 text-white px-2 py-1 rounded mt-1 hover:bg-blue-600"
                      >
                        Mark as Read
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-gray-700">{message.content}</p>
                {message.isBulk && (
                  <p className="text-sm text-purple-600 mt-2">
                    Bulk message sent to {message.bulkRecipients?.length || 0} recipients
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Bulk Messaging Tab */}
      {activeTab === 'bulk' && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Send Bulk Message</h3>
          <form onSubmit={sendBulkMessage} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Recipients *
              </label>
              <select
                multiple
                value={bulkMessage.recipients}
                onChange={(e) => setBulkMessage({
                  ...bulkMessage,
                  recipients: Array.from(e.target.selectedOptions, option => option.value)
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <optgroup label="Teachers">
                  {availableRecipients.teachers.map(teacher => (
                    <option key={teacher._id} value={teacher._id}>
                      {teacher.name} (Teacher)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Parents">
                  {availableRecipients.parents.map(parent => (
                    <option key={parent._id} value={parent._id}>
                      {parent.name} (Parent)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Students">
                  {availableRecipients.students.map(student => (
                    <option key={student._id} value={student._id}>
                      {student.name} (Student)
                    </option>
                  ))}
                </optgroup>
              </select>
              <p className="text-xs text-gray-500 mt-1">Hold Ctrl/Cmd to select multiple recipients</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Subject *
              </label>
              <input
                type="text"
                value={bulkMessage.subject}
                onChange={(e) => setBulkMessage({...bulkMessage, subject: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Message Type
              </label>
              <select
                value={bulkMessage.messageType}
                onChange={(e) => setBulkMessage({...bulkMessage, messageType: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="general">General</option>
                <option value="urgent">Urgent</option>
                <option value="bulk">Bulk</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Message *
              </label>
              <textarea
                value={bulkMessage.content}
                onChange={(e) => setBulkMessage({...bulkMessage, content: e.target.value})}
                rows={6}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="flex space-x-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={bulkMessage.sendEmail}
                  onChange={(e) => setBulkMessage({...bulkMessage, sendEmail: e.target.checked})}
                  className="mr-2"
                />
                Send via Email
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={bulkMessage.sendSMS}
                  onChange={(e) => setBulkMessage({...bulkMessage, sendSMS: e.target.checked})}
                  className="mr-2"
                />
                Send via SMS
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400"
            >
              {loading ? 'Sending...' : 'Send Bulk Message'}
            </button>
          </form>
        </div>
      )}

      {/* Automated Alerts Tab */}
      {activeTab === 'alerts' && (
        <div className="space-y-6">
          <h3 className="text-lg font-semibold mb-4">Automated Alert Systems</h3>

          {/* Notice Alerts */}
          <div className="border rounded-lg p-4">
            <h4 className="font-semibold mb-2">Notice Alerts</h4>
            <p className="text-sm text-gray-600 mb-4">Send alerts for important notices to selected audiences</p>
            <button
              onClick={() => sendAlert('notices', {
                noticeId: 'notice_id_here', // This would come from a notice selection
                targetAudience: 'all',
                sendEmail: true,
                sendSMS: false
              })}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              Send Notice Alerts
            </button>
          </div>

          {/* Fee Alerts */}
          <div className="border rounded-lg p-4">
            <h4 className="font-semibold mb-2">Fee Payment Reminders</h4>
            <p className="text-sm text-gray-600 mb-4">Send payment reminders for outstanding fees</p>
            <button
              onClick={() => sendAlert('fees', {
                feeIds: [], // This would come from fee selection
                customMessage: 'Please ensure timely payment of outstanding fees.',
                sendEmail: true,
                sendSMS: true
              })}
              className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
            >
              Send Fee Reminders
            </button>
          </div>

          {/* Attendance Alerts */}
          <div className="border rounded-lg p-4">
            <h4 className="font-semibold mb-2">Attendance Alerts</h4>
            <p className="text-sm text-gray-600 mb-4">Send alerts for student absences</p>
            <button
              onClick={() => sendAlert('attendance', {
                classId: 'class_id_here', // This would come from class selection
                date: new Date().toISOString().split('T')[0],
                customMessage: 'Your child was marked absent today.',
                sendEmail: true,
                sendSMS: false
              })}
              className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
            >
              Send Attendance Alerts
            </button>
          </div>

          {alertResults && (
            <div className="border rounded-lg p-4 bg-green-50">
              <h4 className="font-semibold text-green-800">Alert Results</h4>
              <p className="text-green-700">{alertResults.message}</p>
              {alertResults.recipientsCount && (
                <p className="text-sm text-green-600">Recipients: {alertResults.recipientsCount}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminMessaging;