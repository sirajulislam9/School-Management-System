import React, { useState, useEffect } from 'react';
import axios from 'axios';

const GradeManagement = () => {
  const [grades, setGrades] = useState([]);
  const [filteredGrades, setFilteredGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingGrade, setEditingGrade] = useState(null);
  const [formData, setFormData] = useState({
    student: '',
    subject: '',
    class: '',
    teacher: '',
    examType: 'quiz',
    examName: '',
    marksObtained: '',
    totalMarks: '',
    grade: '',
    remarks: '',
    examDate: '',
    academicYear: '',
    semester: 'fall',
    weightage: 100
  });

  // Filters
  const [filters, setFilters] = useState({
    student: '',
    subject: '',
    class: '',
    examType: '',
    academicYear: '',
    semester: ''
  });

  // Students, subjects, classes for dropdowns
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);

  useEffect(() => {
    fetchGrades();
    fetchDropdownData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [grades, filters]);

  const fetchGrades = async () => {
    try {
      const response = await axios.get('/api/grades', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setGrades(response.data);
    } catch (error) {
      console.error('Error fetching grades:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const [studentsRes, subjectsRes, classesRes] = await Promise.all([
        axios.get('/api/students', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }),
        axios.get('/api/subjects', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }),
        axios.get('/api/classes', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
      ]);

      setStudents(studentsRes.data);
      setSubjects(subjectsRes.data);
      setClasses(classesRes.data);
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...grades];

    if (filters.student) {
      filtered = filtered.filter(grade => grade.student._id === filters.student);
    }
    if (filters.subject) {
      filtered = filtered.filter(grade => grade.subject._id === filters.subject);
    }
    if (filters.class) {
      filtered = filtered.filter(grade => grade.class._id === filters.class);
    }
    if (filters.examType) {
      filtered = filtered.filter(grade => grade.examType === filters.examType);
    }
    if (filters.academicYear) {
      filtered = filtered.filter(grade => grade.academicYear === filters.academicYear);
    }
    if (filters.semester) {
      filtered = filtered.filter(grade => grade.semester === filters.semester);
    }

    setFilteredGrades(filtered);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        marksObtained: Number(formData.marksObtained),
        totalMarks: Number(formData.totalMarks),
        weightage: Number(formData.weightage)
      };

      if (editingGrade) {
        await axios.put(`/api/grades/${editingGrade._id}`, data, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
      } else {
        await axios.post('/api/grades', data, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
      }

      setShowModal(false);
      setEditingGrade(null);
      resetForm();
      fetchGrades();
    } catch (error) {
      console.error('Error saving grade:', error);
    }
  };

  const handleEdit = (grade) => {
    setEditingGrade(grade);
    setFormData({
      student: grade.student._id,
      subject: grade.subject._id,
      class: grade.class._id,
      teacher: grade.teacher._id,
      examType: grade.examType,
      examName: grade.examName,
      marksObtained: grade.marksObtained,
      totalMarks: grade.totalMarks,
      grade: grade.grade,
      remarks: grade.remarks,
      examDate: grade.examDate.split('T')[0],
      academicYear: grade.academicYear,
      semester: grade.semester,
      weightage: grade.weightage
    });
    setShowModal(true);
  };

  const handleDelete = async (gradeId) => {
    if (window.confirm('Are you sure you want to delete this grade?')) {
      try {
        await axios.delete(`/api/grades/${gradeId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        fetchGrades();
      } catch (error) {
        console.error('Error deleting grade:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      student: '',
      subject: '',
      class: '',
      teacher: '',
      examType: 'quiz',
      examName: '',
      marksObtained: '',
      totalMarks: '',
      grade: '',
      remarks: '',
      examDate: '',
      academicYear: '',
      semester: 'fall',
      weightage: 100
    });
  };

  const calculateGrade = (percentage) => {
    if (percentage >= 90) return 'A+';
    else if (percentage >= 85) return 'A';
    else if (percentage >= 80) return 'A-';
    else if (percentage >= 75) return 'B+';
    else if (percentage >= 70) return 'B';
    else if (percentage >= 65) return 'B-';
    else if (percentage >= 60) return 'C+';
    else if (percentage >= 55) return 'C';
    else if (percentage >= 50) return 'C-';
    else if (percentage >= 45) return 'D+';
    else if (percentage >= 40) return 'D';
    else return 'F';
  };

  const handleMarksChange = (field, value) => {
    const updatedData = { ...formData, [field]: value };

    if (updatedData.marksObtained && updatedData.totalMarks) {
      const percentage = (Number(updatedData.marksObtained) / Number(updatedData.totalMarks)) * 100;
      updatedData.grade = calculateGrade(percentage);
    }

    setFormData(updatedData);
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Grade Management</h1>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          Add Grade
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-md mb-6">
        <h2 className="text-xl font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <select
            value={filters.student}
            onChange={(e) => setFilters({...filters, student: e.target.value})}
            className="border border-gray-300 rounded px-3 py-2"
          >
            <option value="">All Students</option>
            {students.map(student => (
              <option key={student._id} value={student._id}>{student.name}</option>
            ))}
          </select>

          <select
            value={filters.subject}
            onChange={(e) => setFilters({...filters, subject: e.target.value})}
            className="border border-gray-300 rounded px-3 py-2"
          >
            <option value="">All Subjects</option>
            {subjects.map(subject => (
              <option key={subject._id} value={subject._id}>{subject.name}</option>
            ))}
          </select>

          <select
            value={filters.class}
            onChange={(e) => setFilters({...filters, class: e.target.value})}
            className="border border-gray-300 rounded px-3 py-2"
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls._id} value={cls._id}>{cls.name}</option>
            ))}
          </select>

          <select
            value={filters.examType}
            onChange={(e) => setFilters({...filters, examType: e.target.value})}
            className="border border-gray-300 rounded px-3 py-2"
          >
            <option value="">All Exam Types</option>
            <option value="quiz">Quiz</option>
            <option value="midterm">Midterm</option>
            <option value="final">Final</option>
            <option value="assignment">Assignment</option>
            <option value="project">Project</option>
            <option value="practical">Practical</option>
          </select>

          <input
            type="text"
            placeholder="Academic Year"
            value={filters.academicYear}
            onChange={(e) => setFilters({...filters, academicYear: e.target.value})}
            className="border border-gray-300 rounded px-3 py-2"
          />

          <select
            value={filters.semester}
            onChange={(e) => setFilters({...filters, semester: e.target.value})}
            className="border border-gray-300 rounded px-3 py-2"
          >
            <option value="">All Semesters</option>
            <option value="spring">Spring</option>
            <option value="summer">Summer</option>
            <option value="fall">Fall</option>
            <option value="winter">Winter</option>
          </select>
        </div>
      </div>

      {/* Grades Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Exam</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Marks</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Published</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredGrades.map((grade) => (
                <tr key={grade._id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {grade.student.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {grade.subject.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {grade.examType} - {grade.examName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {grade.marksObtained}/{grade.totalMarks} ({grade.percentage?.toFixed(1)}%)
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {grade.grade}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {grade.isPublished ? (
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                        Published
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                        Draft
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleEdit(grade)}
                      className="text-indigo-600 hover:text-indigo-900 mr-4"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(grade._id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingGrade ? 'Edit Grade' : 'Add New Grade'}
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Student</label>
                    <select
                      value={formData.student}
                      onChange={(e) => setFormData({...formData, student: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                    >
                      <option value="">Select Student</option>
                      {students.map(student => (
                        <option key={student._id} value={student._id}>{student.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Subject</label>
                    <select
                      value={formData.subject}
                      onChange={(e) => setFormData({...formData, subject: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                    >
                      <option value="">Select Subject</option>
                      {subjects.map(subject => (
                        <option key={subject._id} value={subject._id}>{subject.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Class</label>
                    <select
                      value={formData.class}
                      onChange={(e) => setFormData({...formData, class: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                    >
                      <option value="">Select Class</option>
                      {classes.map(cls => (
                        <option key={cls._id} value={cls._id}>{cls.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Exam Type</label>
                    <select
                      value={formData.examType}
                      onChange={(e) => setFormData({...formData, examType: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                    >
                      <option value="quiz">Quiz</option>
                      <option value="midterm">Midterm</option>
                      <option value="final">Final</option>
                      <option value="assignment">Assignment</option>
                      <option value="project">Project</option>
                      <option value="practical">Practical</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Exam Name</label>
                    <input
                      type="text"
                      value={formData.examName}
                      onChange={(e) => setFormData({...formData, examName: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Marks Obtained</label>
                    <input
                      type="number"
                      value={formData.marksObtained}
                      onChange={(e) => handleMarksChange('marksObtained', e.target.value)}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Total Marks</label>
                    <input
                      type="number"
                      value={formData.totalMarks}
                      onChange={(e) => handleMarksChange('totalMarks', e.target.value)}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                      min="1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Grade</label>
                    <input
                      type="text"
                      value={formData.grade}
                      onChange={(e) => setFormData({...formData, grade: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Weightage (%)</label>
                    <input
                      type="number"
                      value={formData.weightage}
                      onChange={(e) => setFormData({...formData, weightage: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      min="0"
                      max="100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Exam Date</label>
                    <input
                      type="date"
                      value={formData.examDate}
                      onChange={(e) => setFormData({...formData, examDate: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Academic Year</label>
                    <input
                      type="text"
                      value={formData.academicYear}
                      onChange={(e) => setFormData({...formData, academicYear: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      placeholder="e.g., 2023-2024"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Semester</label>
                    <select
                      value={formData.semester}
                      onChange={(e) => setFormData({...formData, semester: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                      required
                    >
                      <option value="spring">Spring</option>
                      <option value="summer">Summer</option>
                      <option value="fall">Fall</option>
                      <option value="winter">Winter</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Remarks</label>
                  <textarea
                    value={formData.remarks}
                    onChange={(e) => setFormData({...formData, remarks: e.target.value})}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3"
                    rows="3"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingGrade(null);
                      resetForm();
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
                  >
                    {editingGrade ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GradeManagement;