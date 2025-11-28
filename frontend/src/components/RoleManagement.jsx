import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AuthContext } from '../context/AuthContextValue';

gsap.registerPlugin(ScrollTrigger);

const RoleManagement = () => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [users, setUsers] = useState([]);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: ''
  });
  const [generatedCode, setGeneratedCode] = useState('');

  useEffect(() => {
    fetchUsers();

    // GSAP animations
    gsap.fromTo('.role-card',
      {
        opacity: 0,
        y: 30,
        scale: 0.95
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.8,
        stagger: 0.15,
        ease: 'back.out(1.7)',
        delay: 0.2
      }
    );

    gsap.fromTo('.role-button',
      {
        opacity: 0,
        scale: 0.9
      },
      {
        opacity: 1,
        scale: 1,
        duration: 0.6,
        stagger: 0.08,
        ease: 'back.out(1.7)',
        delay: 0.5
      }
    );
  }, []);

  // Generate secret code when required fields are filled
  useEffect(() => {
    if (userForm.name && userForm.email && userForm.role &&
        (userForm.role === 'librarian' || userForm.role === 'transport admin')) {
      generateSecretCode();
    } else {
      setGeneratedCode('');
    }
  }, [userForm.name, userForm.email, userForm.role]);

  const generateSecretCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = userForm.role === 'librarian' ? 'LIB-' : 'TRA-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setGeneratedCode(code);
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('[DEBUG] RoleManagement: Fetching users with token:', token ? 'present' : 'missing');

      const response = await axios.get('http://localhost:5000/api/auth/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      console.log('[DEBUG] RoleManagement: Users fetched successfully:', response.data.length, 'users');
      setUsers(response.data);
    } catch (error) {
      console.error('[ERROR] RoleManagement: Error fetching users:', error);
      console.error('[ERROR] RoleManagement: Response status:', error.response?.status);
      console.error('[ERROR] RoleManagement: Response data:', error.response?.data);
      console.error('[ERROR] RoleManagement: Full error:', error);

      if (error.response?.status === 403) {
        setMessage('Access denied: Only Super Admin can view users. Current user role may not have sufficient permissions.');
      } else if (error.response?.status === 401) {
        setMessage('Authentication failed: Please log in again.');
      } else {
        setMessage(`Failed to load users: ${error.response?.data?.error || error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:5000/api/auth/register', userForm, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const responseData = response.data;
      const successMessage = responseData.generatedCode
        ? `User created successfully! Generated Code: ${responseData.generatedCode}`
        : 'User created successfully!';
      setMessage(successMessage);
      setTimeout(() => setMessage(''), 5000);
      setShowAddUserModal(false);
      setUserForm({ name: '', email: '', password: '', role: '' });
      setGeneratedCode(''); // Clear generated code
      fetchUsers(); // Refresh the users list
    } catch (error) {
      console.error('Error creating user:', error);
      setMessage(error.response?.data?.error || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/auth/users/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setMessage('User deleted successfully!');
      setTimeout(() => setMessage(''), 3000);
      fetchUsers(); // Refresh the users list
    } catch (error) {
      console.error('Error deleting user:', error);
      setMessage('Failed to delete user');
    }
  };

  // Filter users to show only specific admin roles
  const allowedRoles = ['admin', 'librarian', 'transport admin', 'academic_manager'];
  const filteredUsers = users.filter(user =>
    allowedRoles.includes(user.role?.toLowerCase?.() || user.role)
  );

  const roleDefinitions = [
    {
      name: 'Admin',
      description: 'User and content management access',
      permissions: [
        'User Management: teachers, students, parents',
        'Content Management: notices, news, hero-sliders, carousels, holidays, events, support'
      ],
      color: 'blue',
      icon: '👨‍💼'
    },
    {
      name: 'Academic Manager',
      description: 'Academic operations and scheduling',
      permissions: [
        'Academic Management: subjects, teacher appointments, routines, exam schedules, fees'
      ],
      color: 'green',
      icon: '👨‍🏫'
    },
    {
      name: 'Librarian',
      description: 'Library management and book circulation',
      permissions: [
        'Library Management: books, borrowing, returns, library users'
      ],
      color: 'orange',
      icon: '📚'
    },
    {
      name: 'Transport Admin',
      description: 'Transport and vehicle management',
      permissions: [
        'Transport Management: vehicles, routes, drivers, assignments'
      ],
      color: 'purple',
      icon: '🚌'
    }
  ];

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">Loading role management...</div>
      </div>
    );
  }

  return (
    <motion.div
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-blue-400/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-purple-400/10 rounded-full blur-3xl"></div>
      </div>

      <div className="flex-1 relative z-10 p-4 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <motion.h2
              className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
             Role Management
            </motion.h2>
            <div className="flex items-center space-x-4">
              {/* Current User Role Display */}
              <motion.div
                className="px-4 py-2 bg-indigo-100 text-indigo-800 rounded-xl text-sm font-medium"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                Current User: {user?.name || 'Unknown'} ({user?.role || 'No Role'})
              </motion.div>

              {message && (
                <motion.div
                  className={`px-6 py-3 rounded-2xl shadow-lg backdrop-blur-xl border border-white/20 ${message.includes('Access denied') ? 'bg-orange-500/10 text-orange-700 border-orange-200/50' : message.includes('successfully') ? 'bg-green-500/10 text-green-700 border-green-200/50' : 'bg-red-500/10 text-red-700 border-red-200/50'}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 }}
                >
                  {message}
                </motion.div>
              )}
              <motion.button
                onClick={() => setShowAddUserModal(true)}
                className="role-button px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl hover:from-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="flex items-center space-x-2">
                  <span>+</span>
                  <span>Add User</span>
                </span>
              </motion.button>
            </div>
          </div>

          {/* Role Definitions */}
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <h3 className="text-2xl font-bold text-gray-800 mb-6">Role Definitions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {roleDefinitions.map((role, index) => (
                <motion.div
                  key={role.name}
                  className="role-card bg-white/95 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2"
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                >
                  <div className="flex items-center space-x-3 mb-4">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br from-${role.color}-500 to-${role.color}-600 flex items-center justify-center shadow-lg`}>
                      <span className="text-2xl">{role.icon}</span>
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-gray-800">{role.name}</h4>
                      <p className="text-sm text-gray-600">{role.description}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h5 className="font-semibold text-gray-700 text-sm">Permissions:</h5>
                    {role.permissions.map((permission, idx) => (
                      <div key={idx} className="text-xs text-gray-600 bg-gray-50 px-3 py-2 rounded-lg">
                        • {permission}
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Users List */}
          <motion.div
            className="role-card bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent">
                  👥 System Users ({filteredUsers.length})
                </h3>
                <motion.button
                  onClick={() => {
                    setLoading(true);
                    setMessage('');
                    fetchUsers();
                  }}
                  className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors text-sm font-medium"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  🔄 Refresh Users
                </motion.button>
              </div>

              {filteredUsers.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Name</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Secret Code</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Email</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Role</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Status</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Created</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredUsers.map((user, index) => (
                        <motion.tr
                          key={user._id}
                          className="hover:bg-gray-50/50 transition-colors"
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-sm font-semibold">
                                  {user.name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <span className="font-medium text-gray-900">{user.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {user.secretCode ? (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-mono font-bold bg-green-100 text-green-800">
                                {user.secretCode}
                              </span>
                            ) : (
                              <span className="text-gray-400 text-sm">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                              user.role === 'admin' ? 'bg-blue-100 text-blue-800' :
                              user.role === 'academic_manager' ? 'bg-green-100 text-green-800' :
                              user.role === 'librarian' ? 'bg-orange-100 text-orange-800' :
                              user.role === 'transport admin' ? 'bg-purple-100 text-purple-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {user.role === 'admin' ? '👨‍💼' :
                               user.role === 'academic_manager' ? '👨‍🏫' :
                               user.role === 'librarian' ? '📚' :
                               user.role === 'transport admin' ? '🚌' : '👤'} {user.role}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              ✅ Active
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {new Date(user.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-2">
                              <motion.button
                                onClick={() => handleDeleteUser(user._id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                title="Delete User"
                              >
                                <span className="text-sm">🗑️</span>
                              </motion.button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <motion.div
                  className="text-center py-16 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-300"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.7 }}
                >
                  <motion.div
                    className="text-6xl mb-6"
                    animate={{ rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                  >
                    👥
                  </motion.div>
                  <h3 className="text-2xl font-bold text-gray-600 mb-3">No Admin Users Yet</h3>
                  <p className="text-gray-500 text-sm max-w-xs mx-auto mb-6">
                    No users found with Admin, Academic Manager, Librarian, or Transport Admin roles. Add your first admin user to get started.
                  </p>
                  <motion.button
                    onClick={() => setShowAddUserModal(true)}
                    className="px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl hover:from-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 transform"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Add First User
                  </motion.button>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            className="bg-white/95 backdrop-blur-xl rounded-3xl max-w-md w-full shadow-2xl border border-white/20"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  👤 Add New User
                </h3>
                <motion.button
                  onClick={() => {
                    setShowAddUserModal(false);
                    setUserForm({ name: '', email: '', password: '', role: '' });
                    setGeneratedCode('');
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <span className="text-gray-500">✕</span>
                </motion.button>
              </div>

              <form onSubmit={handleAddUser} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={userForm.name}
                    onChange={(e) => setUserForm({...userForm, name: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    required
                    placeholder="Enter full name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm({...userForm, email: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    required
                    placeholder="Enter email address"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Password *
                  </label>
                  <input
                    type="password"
                    value={userForm.password}
                    onChange={(e) => setUserForm({...userForm, password: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    required
                    placeholder="Enter password"
                    minLength="6"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Role *
                  </label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({...userForm, role: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    required
                  >
                    <option value="">Select Role</option>
                    <option value="admin">👨‍💼 Admin</option>
                    <option value="academic_manager">👨‍🏫 Academic Manager</option>
                    <option value="librarian">📚 Librarian</option>
                    <option value="transport admin">🚌 Transport Admin</option>
                  </select>
                </div>

                {generatedCode && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Generated Secret Code
                    </label>
                    <div className="w-full px-4 py-3 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl">
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-mono font-bold text-green-800">{generatedCode}</span>
                        <motion.button
                          type="button"
                          onClick={() => navigator.clipboard.writeText(generatedCode)}
                          className="p-2 text-green-600 hover:bg-green-100 rounded-lg transition-colors"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          title="Copy to clipboard"
                        >
                          <span className="text-sm">📋</span>
                        </motion.button>
                      </div>
                      <p className="text-xs text-green-600 mt-1">This code will be used for login. Save it securely!</p>
                    </div>
                  </div>
                )}

                <div className="flex justify-end space-x-3 pt-4">
                  <motion.button
                    type="button"
                    onClick={() => {
                      setShowAddUserModal(false);
                      setUserForm({ name: '', email: '', password: '', role: '' });
                      setGeneratedCode('');
                    }}
                    className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-all duration-300"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {saving ? '⏳ Creating...' : '✅ Add User'}
                  </motion.button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default RoleManagement;