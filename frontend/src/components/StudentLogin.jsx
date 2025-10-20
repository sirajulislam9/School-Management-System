import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContextValue';
import { useNavigate } from 'react-router-dom';

const StudentLogin = () => {
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const loggedInUser = await login({ studentId, password });
      console.log('Student login successful, user:', loggedInUser);
      if (loggedInUser && loggedInUser.role) {
        // Check for both 'student' and 'Student' (case insensitive)
        if (loggedInUser.role.toLowerCase() === 'student') {
          navigate('/student');
        } else {
          console.log('User is not a student, role:', loggedInUser.role);
          navigate('/');
        }
      } else {
        console.log('No user data returned from login');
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
        <h2 className="text-2xl mb-4 text-center">👨‍🎓 Student Login</h2>

        <input
          type="text"
          placeholder="Student ID or Email"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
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
        <button type="submit" className="w-full bg-green-500 text-white py-2 rounded hover:bg-green-600">Login</button>
        <p className="text-center mt-2">
          <a href="#" onClick={async () => {
            if (!studentId) {
              alert('Please enter your student ID first');
              return;
            }
            try {
              const forgotData = { studentId };
              await fetch('http://localhost:5000/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(forgotData)
              });
              alert('Password reset instructions sent');
            } catch (err) {
              console.error('Error sending reset instructions:', err);
              alert(`Error sending reset instructions: ${err.message || 'Please try again.'}`);
            }
          }} className="text-green-500">Forgot Password?</a>
        </p>
        <p className="text-center mt-4">
          Don't have an account? <a href="/register" className="text-green-500">Register</a>
        </p>
      </form>
    </div>
  );
};

export default StudentLogin;