import { useNavigate } from 'react-router-dom';

const LoginSelection = () => {
  const navigate = useNavigate();

  return (
    <div className="w-screen h-screen bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white mb-12">Welcome to PJUFM</h1>
        <p className="text-xl text-blue-100 mb-16 max-w-md mx-auto">
          Please select your role to continue
        </p>
        <div className="space-y-6">
          <button
            onClick={() => navigate('/parent/login')}
            className="block w-80 mx-auto px-8 py-6 bg-white text-blue-600 font-semibold rounded-2xl hover:bg-gray-100 transition-all duration-300 transform hover:scale-105 shadow-xl text-xl"
          >
            👨‍👩‍👧 Parent Login
          </button>
          <button
            onClick={() => navigate('/student-login')}
            className="block w-80 mx-auto px-8 py-6 bg-white text-blue-600 font-semibold rounded-2xl hover:bg-gray-100 transition-all duration-300 transform hover:scale-105 shadow-xl text-xl"
          >
            🎓 Student Login
          </button>
          <button
            onClick={() => navigate('/librarian-login')}
            className="block w-80 mx-auto px-8 py-6 bg-green-600 text-white font-semibold rounded-2xl hover:bg-green-700 transition-all duration-300 transform hover:scale-105 shadow-xl text-xl"
          >
            📚 Librarian Login
          </button>
          <button
            onClick={() => navigate('/transport-login')}
            className="block w-80 mx-auto px-8 py-6 bg-orange-600 text-white font-semibold rounded-2xl hover:bg-orange-700 transition-all duration-300 transform hover:scale-105 shadow-xl text-xl"
          >
            🚐 Transport Login
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginSelection;