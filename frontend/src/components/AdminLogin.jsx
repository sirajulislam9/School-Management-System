import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContextValue';
import { useNavigate } from 'react-router-dom';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const loggedInUser = await login({ email, password });
      console.log('Logged in user:', loggedInUser);

      // Check if the logged-in user is an admin using the returned data
      if (['Super Admin', 'Admin', 'Librarian', 'Driver', 'Accountant'].includes(loggedInUser?.role)) {
        navigate('/admin');
      } else {
        console.log('Access denied, role:', loggedInUser?.role);
        alert('Access denied. This login is for administrators only.');
      }

    } catch (err) {
      console.error('Admin login failed:', err);
      alert(`Login failed: ${err.message || 'Please check your credentials.'}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
            <span className="text-3xl text-white">👑</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Admin Portal</h1>
          <p className="text-gray-600">Administrator, Librarian, Driver & Accountant Login</p>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-lg shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Admin Email or User ID
              </label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition duration-200"
                placeholder="admin@school.com or user ID"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition duration-200"
                placeholder="Enter admin password"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-300 transform hover:scale-105 shadow-lg"
            >
              🔐 Login as Administrator
            </button>
          </form>

          {/* Back to Main Login */}
          <div className="mt-6 text-center">
            <button
              onClick={() => navigate('/')}
              className="text-red-600 hover:text-red-800 font-medium transition duration-200"
            >
              ← Back to Main Portal
            </button>
          </div>

          {/* Admin Info */}
          <div className="mt-6 p-4 bg-red-50 rounded-lg border border-red-200">
            <h3 className="font-semibold text-red-800 mb-2">Administrator Access</h3>
            <ul className="text-sm text-red-700 space-y-1">
              <li>• Manage school notices and announcements</li>
              <li>• Publish news and updates</li>
              <li>• Monitor system statistics</li>
              <li>• Administer user accounts and roles</li>
              <li>• Manage fee collection and payments</li>
              <li>• Access to all system settings</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-gray-500 text-sm">
          <p>School Management System - Admin Portal</p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;