import { useNavigate } from 'react-router-dom';

const RoleSelectionModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  const handleRoleSelect = (role) => {
    // Navigate to login with role parameter
    navigate('/login', { state: { role } });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 shadow-2xl">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Choose Your Role</h2>
          <p className="text-gray-600 mb-8">Select how you want to login to access the portal</p>

          <div className="space-y-4">
            <button
              onClick={() => handleRoleSelect('teacher')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition duration-300 transform hover:scale-105 shadow-lg"
            >
              <div className="flex items-center justify-center space-x-3">
                <span className="text-2xl">👨‍🏫</span>
                <div className="text-left">
                  <div className="font-bold">Login as Teacher</div>
                  <div className="text-sm opacity-90">Manage classes, assignments & students</div>
                </div>
              </div>
            </button>

            <button
              onClick={() => handleRoleSelect('student')}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-4 px-6 rounded-lg transition duration-300 transform hover:scale-105 shadow-lg"
            >
              <div className="flex items-center justify-center space-x-3">
                <span className="text-2xl">👨‍🎓</span>
                <div className="text-left">
                  <div className="font-bold">Login as Student</div>
                  <div className="text-sm opacity-90">View assignments, attendance & notices</div>
                </div>
              </div>
            </button>
          </div>

          <button
            onClick={onClose}
            className="mt-6 text-gray-500 hover:text-gray-700 font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleSelectionModal;