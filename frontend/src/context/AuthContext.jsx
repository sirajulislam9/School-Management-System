import { useState, useEffect } from 'react';
import { AuthContext } from './AuthContextValue';
import axios from 'axios';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [profileImage, setProfileImage] = useState(localStorage.getItem('profileImage') || null);
  const [permissions, setPermissions] = useState([]);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      // Restore user from token if not already set
      if (token && !user) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          const userData = {
            _id: payload.id,
            name: payload.name,
            email: payload.email,
            role: payload.role
          };

          // Add role-specific data from token
          if ((payload.role === 'student' || payload.role === 'Student') && payload.studentId) {
            userData.studentId = payload.studentId;
            userData.class = payload.class;
            userData.rollNumber = payload.rollNumber;
          } else if (payload.role === 'teacher' && payload.teacherId) {
            userData.teacherId = payload.teacherId;
          } else if (payload.role === 'parent' && payload.parentId) {
            userData.parentId = payload.parentId;
            userData.children = payload.children;
          } else if (payload.role === 'librarian' && payload.librarianCode) {
            userData.librarianCode = payload.librarianCode;
          } else if ((payload.role === 'Transport Admin' || payload.role === 'transport admin') && payload.transportAdminCode) {
            userData.transportAdminCode = payload.transportAdminCode;
          }

          setUser(userData);
          console.log('User restored from token:', userData);
        } catch (error) {
          console.error('Error decoding token:', error);
          // If token is invalid, clear it
          setToken(null);
          setUser(null);
          localStorage.removeItem('token');
        }
      }
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
    // Set authChecked to true after token verification attempt
    setAuthChecked(true);
  }, [token, user]);

  const login = async (loginData) => {
    try {
      console.log('AuthContext: Attempting login with data:', { ...loginData, password: '[HIDDEN]' });

      // Prepare login data - if email is provided, use it, otherwise try to find user by ID
      let loginPayload = { ...loginData };

      // For student login, if studentId looks like an email, treat it as email
      if (loginData.studentId && loginData.studentId.includes('@')) {
        loginPayload = { email: loginData.studentId, password: loginData.password };
      }

      // For teacher login, if teacherId looks like an email, treat it as email
      if (loginData.teacherId && loginData.teacherId.includes('@')) {
        loginPayload = { email: loginData.teacherId, password: loginData.password };
      }

      // For parent login, if parentId looks like an email, treat it as email
      if (loginData.parentId && loginData.parentId.includes('@')) {
        loginPayload = { email: loginData.parentId, password: loginData.password };
      }

      // For admin login, if email looks like an email, use it, otherwise try to find by email
      if (loginData.email && loginData.email.includes('@')) {
        loginPayload = { email: loginData.email, password: loginData.password };
      }

      // For transport admin login, if transportAdminCode is provided, use it
      if (loginData.transportAdminCode) {
        loginPayload = { transportAdminCode: loginData.transportAdminCode, password: loginData.password };
      }

      const res = await axios.post('http://localhost:5000/api/auth/login', loginPayload);
      console.log('AuthContext: Login response received:', res.status, res.data);
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('token', res.data.token);
      console.log('AuthContext: Login successful:', res.data.user); // Debug log
      return res.data.user; // Return user data for immediate use
    } catch (error) {
      console.error('AuthContext: Login failed:', error);
      if (error.code === 'ERR_NETWORK') {
        console.error('AuthContext: Network error - backend server may not be running or accessible');
        throw new Error('Network Error: Unable to connect to server. Please check if the backend is running.');
      }
      throw error;
    }
  };

  // Check if user has specific permission
  const hasPermission = (resource, action) => {
    // For now, implement basic role-based checks
    // In a full implementation, this would check against permissions array
    const rolePermissions = {
      'Super Admin': ['users.create', 'users.read', 'users.update', 'users.delete', 'classes.create', 'classes.read', 'classes.update', 'classes.delete', 'attendance.create', 'attendance.read', 'attendance.update', 'attendance.delete', 'fees.create', 'fees.read', 'fees.update', 'fees.delete', 'results.create', 'results.read', 'results.update', 'results.delete', 'settings.read', 'settings.update', 'analytics.read'],
      'Accountant': ['fees.create', 'fees.read', 'fees.update', 'fees.delete', 'users.read', 'classes.read', 'attendance.read', 'analytics.read'],
      'Teacher': ['attendance.create', 'attendance.read', 'attendance.update', 'results.create', 'results.read', 'results.update', 'classes.read', 'users.read'],
      'Student': ['attendance.read', 'results.read', 'classes.read'],
      'Parent': ['attendance.read', 'results.read', 'classes.read'],
      'librarian': ['books_create', 'books_read', 'books_update', 'books_delete', 'borrowings_create', 'borrowings_read', 'borrowings_update', 'borrowings_delete', 'students.read', 'classes.read'],
      'transport admin': ['transports.create', 'transports.read', 'transports.update', 'transports.delete', 'drivers.create', 'drivers.read', 'drivers.update', 'drivers.delete', 'transport-assignments.create', 'transport-assignments.read', 'transport-assignments.update', 'transport-assignments.delete', 'analytics.read']
    };

    if (!user || !user.role) return false;
    const userPermissions = rolePermissions[user.role] || [];
    return userPermissions.includes(`${resource}.${action}`);
  };

  // Check if user has specific role
  const hasRole = (...roles) => {
    return user && roles.includes(user.role);
  };

  // Check if user has hierarchy level or higher
  const hasHierarchy = (minLevel) => {
    const hierarchyLevels = {
      'Super Admin': 100,
      'Accountant': 80,
      'transport admin': 70,
      'librarian': 65,
      'Teacher': 60,
      'Student': 20,
      'Parent': 10
    };
    return user && (hierarchyLevels[user.role] || 0) >= minLevel;
  };

  const register = async (name, email, password, role) => {
    await axios.post('http://localhost:5000/api/auth/register', { name, email, password, role });
  };

  const forgotPassword = async (forgotData) => {
    await axios.post('http://localhost:5000/api/auth/forgot-password', forgotData);
  };

  const updateProfileImage = (imageData) => {
    setProfileImage(imageData);
    if (imageData) {
      localStorage.setItem('profileImage', imageData);
    } else {
      localStorage.removeItem('profileImage');
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setProfileImage(null);
    setPermissions([]);
    setAuthChecked(true); // Reset authChecked on logout
    localStorage.removeItem('token');
    localStorage.removeItem('profileImage');
  };

  return (
    <AuthContext.Provider value={{
      user,
      profileImage,
      permissions,
      authChecked,
      login,
      logout,
      register,
      forgotPassword,
      updateProfileImage,
      hasPermission,
      hasRole,
      hasHierarchy
    }}>
      {children}
    </AuthContext.Provider>
  );
};