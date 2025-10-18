import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import io from 'socket.io-client';

const Messages = ({ userRole, userId }) => {
  const [messages, setMessages] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [newMessage, setNewMessage] = useState({
    receiver: '',
    subject: '',
    content: '',
    messageType: 'general'
  });
  const [showCompose, setShowCompose] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inbox');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    fetchMessages();
    fetchContacts();

    // Initialize socket connection
    socketRef.current = io('http://localhost:5000');
    socketRef.current.emit('authenticate', userId);

    // Listen for real-time events
    socketRef.current.on('newMessage', (message) => {
      setMessages(prev => [message, ...prev]);
    });

    socketRef.current.on('messageRead', (data) => {
      setMessages(prev => prev.map(msg =>
        msg._id === data.messageId ? { ...msg, isRead: true, readAt: data.readAt } : msg
      ));
    });

    socketRef.current.on('userTyping', (data) => {
      setTypingUser(data.senderName);
      setIsTyping(true);
    });

    socketRef.current.on('userStopTyping', () => {
      setIsTyping(false);
      setTypingUser(null);
    });

    socketRef.current.on('messageSent', (message) => {
      setMessages(prev => [message, ...prev]);
    });

    socketRef.current.on('messageError', (error) => {
      console.error('Message error:', error);
      alert('Failed to send message: ' + error.error);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [userId, fetchMessages, fetchContacts]);

  const fetchMessages = useCallback(async () => {
    try {
      let endpoint;
      if (userRole === 'parent') {
        endpoint = 'http://localhost:5000/api/parents/messages';
      } else if (userRole === 'teacher') {
        endpoint = `http://localhost:5000/api/teachers/${userId}/messages`;
      }

      const response = await axios.get(endpoint, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  }, [userRole, userId]);

  const fetchContacts = useCallback(async () => {
    try {
      let endpoint;
      if (userRole === 'parent') {
        // For parents, get teachers of their children
        endpoint = 'http://localhost:5000/api/parents/contacts';
      } else if (userRole === 'teacher') {
        // For teachers, get parents of their students
        endpoint = `http://localhost:5000/api/teachers/${userId}/parents`;
      }

      const response = await axios.get(endpoint, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setContacts(response.data);
    } catch (error) {
      console.error('Error fetching contacts:', error);
    }
  }, [userRole, userId]);

  const sendMessage = async (e) => {
    e.preventDefault();
    try {
      // Send via socket for real-time messaging
      if (socketRef.current) {
        socketRef.current.emit('sendMessage', {
          ...newMessage,
          sender: userId
        });
      } else {
        // Fallback to HTTP API
        let endpoint;
        if (userRole === 'parent') {
          endpoint = 'http://localhost:5000/api/parents/messages';
        } else if (userRole === 'teacher') {
          endpoint = `http://localhost:5000/api/teachers/${userId}/messages`;
        }

        await axios.post(endpoint, newMessage, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });

        fetchMessages();
      }

      setNewMessage({ receiver: '', subject: '', content: '', messageType: 'general' });
      setShowCompose(false);
      alert('Message sent successfully!');
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    }
  };

  const markAsRead = async (messageId) => {
    try {
      // Send via socket for real-time updates
      if (socketRef.current) {
        socketRef.current.emit('markAsRead', messageId);
      } else {
        // Fallback to HTTP API
        let endpoint;
        if (userRole === 'parent') {
          endpoint = `http://localhost:5000/api/parents/messages/${messageId}/read`;
        } else if (userRole === 'teacher') {
          endpoint = `http://localhost:5000/api/teachers/${userId}/messages/${messageId}/read`;
        }

        await axios.put(endpoint, {}, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
      }

      setMessages(messages.map(msg =>
        msg._id === messageId ? { ...msg, isRead: true, readAt: new Date() } : msg
      ));
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  };

  const handleTyping = () => {
    if (!socketRef.current || !newMessage.receiver) return;

    if (!isTyping) {
      socketRef.current.emit('typing', {
        receiverId: newMessage.receiver,
        senderName: 'You' // This should be the actual user name
      });
      setIsTyping(true);
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current.emit('stopTyping', {
        receiverId: newMessage.receiver
      });
      setIsTyping(false);
    }, 1000);
  };

  const filteredMessages = messages.filter(message => {
    if (activeTab === 'inbox') {
      return message.receiver._id === userId;
    } else if (activeTab === 'sent') {
      return message.sender._id === userId;
    }
    return true;
  });

  if (loading) return <div className="text-center py-8">Loading messages...</div>;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Messages</h2>
        <button
          onClick={() => setShowCompose(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          Compose Message
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-4 mb-6 border-b">
        <button
          onClick={() => setActiveTab('inbox')}
          className={`pb-2 px-4 ${activeTab === 'inbox' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
        >
          Inbox ({messages.filter(m => m.receiver._id === userId).length})
        </button>
        <button
          onClick={() => setActiveTab('sent')}
          className={`pb-2 px-4 ${activeTab === 'sent' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
        >
          Sent ({messages.filter(m => m.sender._id === userId).length})
        </button>
      </div>

      {/* Messages List */}
      <div className="space-y-4 mb-6">
        {filteredMessages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No messages found
          </div>
        ) : (
          filteredMessages.map(message => (
            <div
              key={message._id}
              className={`border rounded-lg p-4 cursor-pointer hover:shadow-md transition ${!message.isRead && message.receiver._id === userId ? 'bg-blue-50 border-blue-200' : 'bg-white'}`}
              onClick={() => !message.isRead && message.receiver._id === userId && markAsRead(message._id)}
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">{message.subject}</h3>
                  <p className="text-sm text-gray-600">
                    {activeTab === 'inbox' ? `From: ${message.sender.name}` : `To: ${message.receiver.name}`}
                  </p>
                </div>
                <div className="text-right">
                    <span className={`inline-block px-2 py-1 text-xs rounded ${message.messageType === 'urgent' ? 'bg-red-100 text-red-800' : message.messageType === 'attendance' ? 'bg-yellow-100 text-yellow-800' : message.messageType === 'fee' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                      {message.messageType}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(message.createdAt).toLocaleDateString()}
                    </p>
                    {message.isRead && message.readAt && (
                      <p className="text-xs text-green-600 mt-1">
                        Read {new Date(message.readAt).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
              </div>
              <p className="text-gray-700 line-clamp-2">{message.content}</p>
              {!message.isRead && message.receiver._id === userId && (
                <span className="inline-block w-2 h-2 bg-blue-500 rounded-full mt-2"></span>
              )}
            </div>
          ))
        )}
      </div>

      {/* Compose Message Modal */}
      {showCompose && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Compose Message</h3>
              <button
                onClick={() => setShowCompose(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={sendMessage} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  To *
                </label>
                <select
                  value={newMessage.receiver}
                  onChange={(e) => setNewMessage({...newMessage, receiver: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select recipient</option>
                  {contacts.map(contact => (
                    <option key={contact.user._id} value={contact.user._id}>
                      {contact.name} ({contact.relationship || 'Teacher'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subject *
                </label>
                <input
                  type="text"
                  value={newMessage.subject}
                  onChange={(e) => setNewMessage({...newMessage, subject: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message Type
                </label>
                <select
                  value={newMessage.messageType}
                  onChange={(e) => setNewMessage({...newMessage, messageType: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="general">General</option>
                  <option value="attendance">Attendance</option>
                  <option value="grades">Grades</option>
                  <option value="assignment">Assignment</option>
                  <option value="fee">Fee</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message *
                </label>
                <textarea
                  value={newMessage.content}
                  onChange={(e) => {
                    setNewMessage({...newMessage, content: e.target.value});
                    handleTyping(e);
                  }}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                {isTyping && typingUser && (
                  <p className="text-sm text-gray-500 mt-1">{typingUser} is typing...</p>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCompose(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Messages;