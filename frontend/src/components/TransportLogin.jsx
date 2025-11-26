import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContextValue';
import { useNavigate } from 'react-router-dom';

const TransportLogin = () => {
  const [transportAdminCode, setTransportAdminCode] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const loginData = {
        transportAdminCode,
        password
      };

      console.log('Transport admin login attempt with data:', {
        transportAdminCode,
        password: password ? '[HIDDEN]' : 'empty'
      });

      const loggedInUser = await login(loginData);
      console.log('Transport admin login successful, user role:', loggedInUser.role);

      if (loggedInUser.role && loggedInUser.role.toLowerCase() === 'transport admin') {
        navigate('/transport');
      } else {
        console.log('Unexpected role after transport admin login:', loggedInUser.role);
        navigate('/');
      }
    } catch (err) {
      console.error('Transport admin login failed:', err);
      alert(`Login failed: ${err.message || 'Please check your credentials.'}`);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-orange-600 via-amber-600 to-yellow-700">
      <div className="bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl w-96 border border-white/20">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-yellow-500 rounded-3xl flex items-center justify-center shadow-lg mx-auto mb-6">
            <span className="text-4xl">🚐</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">Transport Login</h2>
          <p className="text-gray-600">Enter your transport admin code to access the system</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Transport Admin Code
            </label>
            <input
              type="text"
              placeholder="e.g., TRA-A1B2C3D4"
              value={transportAdminCode}
              onChange={(e) => setTransportAdminCode(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 text-center text-lg font-mono tracking-wider"
              required
            />
            <p className="text-xs text-gray-500 mt-1 text-center">
              Enter your unique transport admin code (case insensitive)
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
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 text-white py-3 px-6 rounded-xl hover:from-orange-600 hover:to-yellow-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-semibold text-lg"
          >
            🚐 Access Transport System
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => navigate('/login-selection')}
            className="text-orange-600 hover:text-orange-800 font-medium transition-colors duration-200"
          >
            ← Back to Login Selection
          </button>
        </div>

        <div className="mt-4 p-4 bg-orange-50 rounded-xl border border-orange-200">
          <p className="text-sm text-orange-800 text-center">
            <strong>Test Account:</strong><br />
            Code: <code className="bg-orange-100 px-2 py-1 rounded text-xs">TRA-TEST</code><br />
            Password: <code className="bg-orange-100 px-2 py-1 rounded text-xs">transport123</code>
          </p>
        </div>
      </div>
    </div>
  );
};

export default TransportLogin;