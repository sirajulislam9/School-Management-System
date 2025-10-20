import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContextValue';
import { useNavigate } from 'react-router-dom';

const TeacherLogin = () => {
  const [teacherId, setTeacherId] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const loggedInUser = await login({ teacherId, password });
      console.log('Teacher login successful, user:', loggedInUser);
      if (loggedInUser && loggedInUser.role) {
        // Check for both 'teacher' and 'Teacher' (case insensitive)
        if (loggedInUser.role.toLowerCase() === 'teacher') {
          navigate('/teacher');
        } else {
          console.log('User is not a teacher, role:', loggedInUser.role);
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
        <h2 className="text-2xl mb-4 text-center">👨‍🏫 Teacher Login</h2>

        <input
          type="text"
          placeholder="Teacher ID or Email"
          value={teacherId}
          onChange={(e) => setTeacherId(e.target.value)}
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
            if (!teacherId) {
              alert('Please enter your teacher ID first');
              return;
            }
            try {
              const forgotData = { teacherId };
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
          }} className="text-blue-500">Forgot Password?</a>
        </p>
        <p className="text-center mt-4">
          Don't have an account? <a href="/register" className="text-blue-500">Register</a>
        </p>
      </form>
    </div>
  );
};

export default TeacherLogin;