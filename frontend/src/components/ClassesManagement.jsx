import { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import AddClassModal from './AddClassModal';

const ClassesManagement = () => {
  const { user, logout, profileImage } = useContext(AuthContext);
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/classes');
      setClasses(response.data);
    } catch (err) {
      console.error('Error fetching classes:', err);
      setError('Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  const handleClassAdded = (newClass) => {
    setClasses(prev => [...prev, newClass]);
  };

  const handleDeleteClass = async (classId) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/classes/${classId}`);
      setClasses(prev => prev.filter(cls => cls._id !== classId));
    } catch (err) {
      console.error('Error deleting class:', err);
      alert('Failed to delete class');
    }
  };

  if (!user || user.role !== 'teacher') return <div className="text-center mt-10">Access denied</div>;

  if (loading) return <div className="text-center mt-10">Loading classes...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Top Navigation */}
      <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 rounded-full bg-blue-700 flex items-center justify-center overflow-hidden">
            {profileImage ? (
              <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-lg">👨‍🏫</span>
            )}
          </div>
          <div>
            <button onClick={() => navigate('/teacher')} className="hover:underline text-sm">← Back to Dashboard</button>
            <h1 className="text-xl font-bold">Classes Management</h1>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <span>Welcome, {user.name}</span>
          <button onClick={() => {
            logout();
            navigate('/');
          }} className="px-4 py-2 bg-white text-blue-600 rounded hover:bg-gray-200">Logout</button>
        </div>
      </div>

      <div className="p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Your Classes</h2>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition duration-200"
          >
            + Add New Class
          </button>
        </div>

        {classes.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No classes found. Create your first class!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {classes.map(cls => (
              <div key={cls._id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition duration-200">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold text-gray-800">Class {cls.level}</h3>
                  <button
                    onClick={() => handleDeleteClass(cls._id)}
                    className="text-red-500 hover:text-red-700 text-lg"
                    title="Delete class"
                  >
                    🗑️
                  </button>
                </div>

                <div className="space-y-2 mb-4">
                  <p className="text-gray-600">
                    <span className="font-semibold">Teachers:</span> {cls.teachers ? cls.teachers.map(t => t.name).join(', ') : 'None'}
                  </p>
                  <p className="text-gray-600">
                    <span className="font-semibold">Students:</span> {cls.students.length}
                  </p>
                  <p className="text-gray-600">
                    <span className="font-semibold">Created:</span> {new Date(cls.createdAt || Date.now()).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={() => navigate(`/teacher/classes/${cls._id}/students`)}
                    className="flex-1 bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition duration-200"
                  >
                    Manage Students
                  </button>
                  <button
                    onClick={() => navigate(`/teacher/classes/${cls._id}/assignments`)}
                    className="flex-1 bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition duration-200"
                  >
                    View Assignments
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AddClassModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onClassAdded={handleClassAdded}
      />
    </div>
  );
};

export default ClassesManagement;