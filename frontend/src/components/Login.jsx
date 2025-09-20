import { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContextValue';
import { useNavigate, useLocation } from 'react-router-dom';

const Login = () => {
  const [identifier, setIdentifier] = useState(''); // ID for teacher or student
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('teacher'); // 'teacher' or 'student'
  const { login, forgotPassword } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const selectedRole = location.state?.role;

  // Set default role based on selected role from navigation
  useEffect(() => {
    if (selectedRole) {
      setRole(selectedRole);
    }
  }, [selectedRole]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const loginData = { password };
      if (role === 'student') {
        loginData.studentId = identifier;
      } else {
        loginData.teacherId = identifier;
      }

      console.log('Login attempt with data:', {
        role,
        identifier,
        password: password ? '[HIDDEN]' : 'empty',
        loginData: { ...loginData, password: '[HIDDEN]' }
      }); // Debug log

      const loggedInUser = await login(loginData);
      console.log('Navigation - user role:', loggedInUser.role); // Debug log
      if (loggedInUser.role === 'teacher') {
        navigate('/teacher');
      } else if (loggedInUser.role === 'student') {
        navigate('/student');
      } else {
        navigate('/');
      }
    } catch (err) {
      console.error('Login failed:', err);
      alert(`Login failed: ${err.message || 'Please check your credentials.'}`);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded shadow-md w-80">
        <h2 className="text-2xl mb-4 text-center">Login</h2>
        {/* Role Toggle */}
        <div className="mb-4">
          <div className="flex justify-center space-x-2 mb-2">
            <button
              type="button"
              onClick={() => setRole('teacher')}
              className={`px-4 py-2 rounded-l-md transition duration-200 ${
                role === 'teacher'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              👨‍🏫 Teacher
            </button>
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`px-4 py-2 rounded-r-md transition duration-200 ${
                role === 'student'
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              👨‍🎓 Student
            </button>
          </div>
        </div>

        <input
          type="text"
          placeholder={role === 'teacher' ? 'Teacher ID (e.g., JUFM-A-B-C-D)' : 'Student ID (e.g., C1-001)'}
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className="block w-full mb-2 p-2 border border-gray-300 rounded"
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="block w-full mb-4 p-2 border border-gray-300 rounded"
          required
        />
        <button type="submit" className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600">Login</button>
        <p className="text-center mt-2">
          <a href="#" onClick={async () => {
            if (!identifier) {
              alert(`Please enter your ${role === 'teacher' ? 'teacher ID (e.g., JUFM-A-B-C-D)' : 'student ID'} first`);
              return;
            }
            try {
              const forgotData = {};
              if (role === 'student') {
                forgotData.studentId = identifier;
              } else {
                forgotData.teacherId = identifier;
              }
              await forgotPassword(forgotData);
              alert('Password reset instructions sent');
            } catch (err) {
              console.error('Error sending reset instructions:', err);
              alert(`Error sending reset instructions: ${err.message || 'Please try again.'}`);
            }
          }} className="text-blue-500">Forgot Password?</a>
        </p>
        <p className="text-center mt-4">
          Don't have an account? <a href="/register" className="text-blue-500">Register</a>
        </p>
      </form>
    </div>
  );
};

export default Login;