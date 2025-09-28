import { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContextValue';
import AddClassModal from './AddClassModal';
import EditClassModal from './EditClassModal';
import AddAssignmentModal from './AddAssignmentModal';
import EditAssignmentModal from './EditAssignmentModal';
import Settings from './Settings';
import Messages from './Messages';

const TeacherPortal = () => {
  const { user, logout, profileImage } = useContext(AuthContext);
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [isEditAssignmentModalOpen, setIsEditAssignmentModalOpen] = useState(false);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAddClassModalOpen, setIsAddClassModalOpen] = useState(false);
  const [isEditClassModalOpen, setIsEditClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [isAddAssignmentModalOpen, setIsAddAssignmentModalOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('dashboard');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesRes, assignmentsRes, noticesRes] = await Promise.all([
          axios.get('http://localhost:5000/api/classes'),
          axios.get('http://localhost:5000/api/assignments'),
          axios.get('http://localhost:5000/api/notices')
        ]);
        setClasses(classesRes.data);
        setAssignments(assignmentsRes.data.filter(assignment => assignment.teacher._id === user._id));
        setNotices(noticesRes.data);
      } catch (err) {
        console.error(err);
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user._id]);

  const handleClassAdded = (newClass) => {
    setClasses(prev => [...prev, newClass]);
  };

  const handleAssignmentAdded = (newAssignment) => {
    setAssignments(prev => [...prev, newAssignment]);
  };

  const handleEditClass = (classData) => {
    setEditingClass(classData);
    setIsEditClassModalOpen(true);
  };

  const handleClassUpdated = (updatedClass) => {
    setClasses(prev => prev.map(cls => cls._id === updatedClass._id ? updatedClass : cls));
  };

  const handleEditAssignment = (assignment) => {
    setEditingAssignment(assignment);
    setIsEditAssignmentModalOpen(true);
  };

  const handleAssignmentUpdated = (updatedAssignment) => {
    setAssignments(prev => prev.map(assignment =>
      assignment._id === updatedAssignment._id ? updatedAssignment : assignment
    ));
  };

  const handleDeleteAssignment = async (assignmentId) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/assignments/${assignmentId}`);
      setAssignments(prev => prev.filter(assignment => assignment._id !== assignmentId));
    } catch (err) {
      console.error('Error deleting assignment:', err);
      alert('Failed to delete assignment');
    }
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

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user || user.role !== 'teacher') return <div className="text-center mt-10">Access denied</div>;

  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div>
            <div className="bg-blue-100 p-6 mb-6 rounded shadow">
              <h2 className="text-xl font-bold">Welcome back, {user.name}!</h2>
              <p>Today's schedule: {classes.length} classes, {assignments.filter(a => new Date(a.dueDate).toDateString() === new Date().toDateString()).length} assignments due</p>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-green-100 p-4 rounded shadow text-center">
                <h3 className="font-bold">No. of students</h3>
                <p>{classes.reduce((sum, cls) => sum + cls.students.length, 0)}</p>
              </div>
              <div className="bg-green-100 p-4 rounded shadow text-center">
                <h3 className="font-bold">Assignments pending</h3>
                <p>{assignments.filter(a => !a.graded).length}</p>
              </div>
              <div className="bg-green-100 p-4 rounded shadow text-center">
                <h3 className="font-bold">Attendance %</h3>
                <p>95%</p>
              </div>
            </div>

            <div className="bg-yellow-100 p-6 mb-6 rounded shadow">
              <h2 className="text-xl font-bold">Recent Notices</h2>
              <ul className="space-y-2">
                {notices
                  .filter(notice => notice.type === 'academic' || notice.type === 'teacher')
                  .slice(0, 5)
                  .map(notice => (
                    <li key={notice._id} className="border-b pb-2">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <strong>{notice.title}</strong>
                          <p className="text-sm text-gray-600 mt-1">{notice.content}</p>
                          <span className={`inline-block px-2 py-1 text-xs rounded mt-1 ${
                            notice.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {notice.type}
                          </span>
                          {notice.pinned && (
                            <span className="inline-block px-2 py-1 text-xs rounded mt-1 ml-2 bg-red-100 text-red-800">
                              📌 Pinned
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 ml-4">
                          {new Date(notice.createdAt || Date.now()).toLocaleDateString()}
                        </span>
                      </div>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="bg-purple-100 p-6 rounded shadow">
              <h2 className="text-xl font-bold">Upcoming Events</h2>
              <ul className="space-y-2">
                {assignments.filter(a => new Date(a.dueDate) > new Date()).slice(0, 3).map(assignment => (
                  <li key={assignment._id} className="border-b pb-2">
                    Assignment: {assignment.title} - Due: {new Date(assignment.dueDate).toLocaleDateString()}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      case 'classes':
        return (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Classes Management</h2>
              <button
                onClick={() => setIsAddClassModalOpen(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition duration-200"
              >
                + Add New Class
              </button>
            </div>

            {classes.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">No classes found. Create your first class!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {classes.map(cls => (
                  <div key={cls._id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition duration-200">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-800">{cls.name}</h3>
                        <p className="text-sm text-gray-600">Level: {cls.level}</p>
                        <p className="text-sm text-gray-600">Subjects: {cls.subjects?.map(sub => sub.name).join(', ') || 'None'}</p>
                        <p className="text-gray-600">Students: {cls.students.length}</p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEditClass(cls)}
                          className="text-blue-500 hover:text-blue-700 text-lg"
                          title="Edit class"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteClass(cls._id)}
                          className="text-red-500 hover:text-red-700 text-lg"
                          title="Delete class"
                        >
                          🗑️
                        </button>
                      </div>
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
        );
      case 'assignments':
        return (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Assignments Management</h2>
              <button
                onClick={() => setIsAddAssignmentModalOpen(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition duration-200"
              >
                + Add New Assignment
              </button>
            </div>

            {assignments.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">No assignments found. Create your first assignment!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {assignments.map(assignment => (
                  <div key={assignment._id} className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-800">{assignment.title}</h3>
                        <p className="text-gray-600 mt-1">{assignment.description}</p>
                        <p className="text-sm text-gray-500 mt-2">
                          Subject: {assignment.subject?.name || 'N/A'} | Class: {assignment.class?.name || 'N/A'}
                        </p>
                        <p className="text-sm text-gray-500">
                          Due: {new Date(assignment.dueDate).toLocaleDateString()}
                          {assignment.scheduledReleaseDate && (
                            <span> | Release: {new Date(assignment.scheduledReleaseDate).toLocaleDateString()}</span>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-col items-end space-y-2">
                        <div className="flex space-x-2">
                          <span className={`px-2 py-1 rounded text-sm ${
                            assignment.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {assignment.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                          <span className={`px-2 py-1 rounded text-sm ${assignment.submissions?.length > 0 ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                            {assignment.submissions?.length || 0} submissions
                          </span>
                        </div>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleEditAssignment(assignment)}
                            className="text-blue-500 hover:text-blue-700 text-sm"
                            title="Edit assignment"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDeleteAssignment(assignment._id)}
                            className="text-red-500 hover:text-red-700 text-sm"
                            title="Delete assignment"
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      case 'attendance':
        return (
          <div>
            <h2 className="text-2xl font-bold mb-6">Attendance Management</h2>
            <div className="bg-white rounded-lg shadow-md p-6">
              <p className="text-gray-600">Attendance management features will be implemented here.</p>
              <div className="mt-4 space-y-2">
                <button className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition duration-200">
                  Mark Today's Attendance
                </button>
                <button className="w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition duration-200">
                  View Attendance Reports
                </button>
              </div>
            </div>
          </div>
        );
      case 'messages':
        return <Messages userRole="teacher" userId={user._id} />;
      case 'settings':
        return <Settings />;
      default:
        return <div>Section not found</div>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Left Column - 25% */}
      <div className="w-1/4 bg-white shadow-lg min-h-screen">
        {/* Profile Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="text-center">
            <div className="w-20 h-20 rounded-full bg-blue-500 flex items-center justify-center mx-auto mb-4 overflow-hidden">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl text-white">👨‍🏫</span>
              )}
            </div>
            <h3 className="font-bold text-lg">{user.name}</h3>
            <p className="text-gray-600">Teacher</p>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="p-4">
          <nav className="space-y-2">
            <button
              onClick={() => setActiveSection('dashboard')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'dashboard' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
              }`}
            >
              📊 Dashboard
            </button>
            <button
              onClick={() => setActiveSection('classes')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'classes' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
              }`}
            >
              📚 Classes
            </button>
            <button
              onClick={() => setActiveSection('assignments')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'assignments' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
              }`}
            >
              📝 Assignments
            </button>
            <button
              onClick={() => setActiveSection('attendance')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'attendance' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
              }`}
            >
              📋 Attendance
            </button>
            <button
              onClick={() => setActiveSection('messages')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'messages' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
              }`}
            >
              💬 Messages
            </button>
            <button
              onClick={() => setActiveSection('settings')}
              className={`w-full text-left px-4 py-3 rounded-lg transition duration-200 ${
                activeSection === 'settings' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
              }`}
            >
              ⚙️ Settings
            </button>
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-3 rounded-lg transition duration-200 hover:bg-red-100 text-red-600"
            >
              🚪 Logout
            </button>
          </nav>
        </div>
      </div>

      {/* Right Column - 75% */}
      <div className="w-3/4">
        {/* Top Section */}
        <div className="bg-white shadow-sm p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-800">Welcome, {user.name}!</h1>
            <div className="text-right">
              <p className="text-sm text-gray-600">Today's Date</p>
              <p className="font-semibold">{new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}</p>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-6">
          {renderContent()}
        </div>
      </div>

      {/* Modals */}
      <AddClassModal
        isOpen={isAddClassModalOpen}
        onClose={() => setIsAddClassModalOpen(false)}
        onClassAdded={handleClassAdded}
      />
      <EditClassModal
        isOpen={isEditClassModalOpen}
        onClose={() => setIsEditClassModalOpen(false)}
        onClassUpdated={handleClassUpdated}
        classData={editingClass}
      />
      <AddAssignmentModal
        isOpen={isAddAssignmentModalOpen}
        onClose={() => setIsAddAssignmentModalOpen(false)}
        onAssignmentAdded={handleAssignmentAdded}
      />
      <EditAssignmentModal
        isOpen={isEditAssignmentModalOpen}
        onClose={() => setIsEditAssignmentModalOpen(false)}
        onAssignmentUpdated={handleAssignmentUpdated}
        assignment={editingAssignment}
      />
    </div>
  );
};

export default TeacherPortal;