import { useState, useEffect } from 'react';
import { AuthContext } from './AuthContextValue';
import axios from 'axios';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [profileImage, setProfileImage] = useState(localStorage.getItem('profileImage') || null);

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
          if (payload.role === 'student' && payload.studentId) {
            userData.studentId = payload.studentId;
            userData.class = payload.class;
            userData.rollNumber = payload.rollNumber;
          } else if (payload.role === 'teacher' && payload.teacherId) {
            userData.teacherId = payload.teacherId;
          } else if (payload.role === 'parent' && payload.parentId) {
            userData.parentId = payload.parentId;
            userData.children = payload.children;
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
  }, [token, user]);

  const login = async (loginData) => {
    const res = await axios.post('http://localhost:5000/api/auth/login', loginData);
    setToken(res.data.token);
    setUser(res.data.user);
    localStorage.setItem('token', res.data.token);
    console.log('Login successful:', res.data.user); // Debug log
    return res.data.user; // Return user data for immediate use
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
    localStorage.removeItem('token');
    localStorage.removeItem('profileImage');
  };

  return (
    <AuthContext.Provider value={{ user, profileImage, login, logout, register, forgotPassword, updateProfileImage }}>
      {children}
    </AuthContext.Provider>
  );
};