import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContextValue';
import { useNavigate } from 'react-router-dom';

const LibrarianLogin = () => {
  const [librarianCode, setLibrarianCode] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const loginData = {
        librarianCode,
        password
      };

      console.log('Librarian login attempt with data:', {
        librarianCode,
        password: password ? '[HIDDEN]' : 'empty'
      });

      const loggedInUser = await login(loginData);
      console.log('Librarian login successful, user role:', loggedInUser.role);

      if (loggedInUser.role && loggedInUser.role.toLowerCase() === 'librarian') {
        navigate('/librarian');
      } else {
        console.log('Unexpected role after librarian login:', loggedInUser.role);
        navigate('/');
      }
    } catch (err) {
      console.error('Librarian login failed:', err);
      alert(`Login failed: ${err.message || 'Please check your credentials.'}`);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-600 via-emerald-600 to-teal-700">
      <div className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl w-96 border border-white/20">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-teal-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-6">
            <span className="text-4xl">📚</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">Librarian Login</h2>
          <p className="text-gray-600">Enter your librarian code to access the system</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Librarian Code
            </label>
            <input
              type="text"
              placeholder="e.g., LIB-A1B2C3D4"
              value={librarianCode}
              onChange={(e) => setLibrarianCode(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 text-center text-lg font-mono tracking-wider"
              required
            />
            <p className="text-xs text-gray-500 mt-1 text-center">
              Enter your unique librarian code (case insensitive)
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Password
            </label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-green-500 to-teal-500 text-white py-3 px-6 rounded-xl hover:from-green-600 hover:to-teal-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold text-lg"
          >
            📚 Access Library System
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => navigate('/login-selection')}
            className="text-green-600 hover:text-green-800 font-medium transition-colors duration-200"
          >
            ← Back to Login Selection
          </button>
        </div>

        <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-200">
          <p className="text-sm text-blue-800 text-center">
            <strong>Test Account:</strong><br />
            Code: <code className="bg-blue-100 px-2 py-1 rounded text-xs">LIB-TEST</code><br />
            Password: <code className="bg-blue-100 px-2 py-1 rounded text-xs">test123</code>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LibrarianLogin;