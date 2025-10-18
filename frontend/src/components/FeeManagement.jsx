import { useState, useEffect } from 'react';
import axios from 'axios';

const FeeManagement = () => {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('fees');
  const [filters, setFilters] = useState({
    status: '',
    class: '',
    academicYear: '',
    semester: ''
  });

  // Fee form state
  const [feeForm, setFeeForm] = useState({
    student: '',
    class: '',
    feeType: 'tuition',
    amount: '',
    dueDate: '',
    description: '',
    academicYear: new Date().getFullYear().toString(),
    semester: 'fall'
  });

  // Bulk fee creation state
  const [bulkFeeForm, setBulkFeeForm] = useState({
    class: '',
    feeType: 'tuition',
    amount: '',
    dueDate: '',
    description: '',
    academicYear: new Date().getFullYear().toString(),
    semester: 'fall'
  });

  // Payment form state
  const [paymentForm, setPaymentForm] = useState({
    feeId: '',
    paymentMethod: 'cash',
    transactionId: '',
    receiptNumber: '',
    lateFee: 0,
    discount: 0,
    notes: ''
  });

  const [showFeeModal, setShowFeeModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [feesRes, studentsRes, classesRes] = await Promise.all([
        axios.get('http://localhost:5000/api/fees', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/students', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/classes', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      setFees(feesRes.data);
      setStudents(studentsRes.data);
      setClasses(classesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFee = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/fees', feeForm, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setShowFeeModal(false);
      setFeeForm({
        student: '',
        class: '',
        feeType: 'tuition',
        amount: '',
        dueDate: '',
        description: '',
        academicYear: new Date().getFullYear().toString(),
        semester: 'fall'
      });
      fetchData();
      alert('Fee created successfully!');
    } catch (error) {
      console.error('Error creating fee:', error);
      alert('Failed to create fee');
    }
  };

  const handleBulkCreateFees = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:5000/api/fees/bulk', bulkFeeForm, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setShowBulkModal(false);
      setBulkFeeForm({
        class: '',
        feeType: 'tuition',
        amount: '',
        dueDate: '',
        description: '',
        academicYear: new Date().getFullYear().toString(),
        semester: 'fall'
      });
      fetchData();
      alert(response.data.message);
    } catch (error) {
      console.error('Error creating bulk fees:', error);
      alert('Failed to create bulk fees');
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/fees/${paymentForm.feeId}`, {
        status: 'paid',
        paymentDate: new Date(),
        paymentMethod: paymentForm.paymentMethod,
        transactionId: paymentForm.transactionId,
        receiptNumber: paymentForm.receiptNumber,
        lateFee: paymentForm.lateFee,
        discount: paymentForm.discount,
        notes: paymentForm.notes
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setShowPaymentModal(false);
      setPaymentForm({
        feeId: '',
        paymentMethod: 'cash',
        transactionId: '',
        receiptNumber: '',
        lateFee: 0,
        discount: 0,
        notes: ''
      });
      fetchData();
      alert('Payment recorded successfully!');
    } catch (error) {
      console.error('Error recording payment:', error);
      alert('Failed to record payment');
    }
  };

  const handleStatusChange = async (feeId, status) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/fees/${feeId}`, { status }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchData();
    } catch (error) {
      console.error('Error updating fee status:', error);
      alert('Failed to update fee status');
    }
  };

  const filteredFees = fees.filter(fee => {
    if (filters.status && fee.status !== filters.status) return false;
    if (filters.class && fee.class._id !== filters.class) return false;
    if (filters.academicYear && fee.academicYear !== filters.academicYear) return false;
    if (filters.semester && fee.semester !== filters.semester) return false;
    return true;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'waived': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getFeeTypeColor = (type) => {
    switch (type) {
      case 'tuition': return 'bg-blue-100 text-blue-800';
      case 'exam': return 'bg-purple-100 text-purple-800';
      case 'transport': return 'bg-green-100 text-green-800';
      case 'library': return 'bg-yellow-100 text-yellow-800';
      case 'sports': return 'bg-orange-100 text-orange-800';
      case 'other': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <div className="text-center mt-10">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Fee Management</h2>
        <div className="flex space-x-2">
          <button
            onClick={() => setShowFeeModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            + Add Fee
          </button>
          <button
            onClick={() => setShowBulkModal(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
          >
            + Bulk Create Fees
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('fees')}
          className={`px-4 py-2 rounded-md transition-colors ${
            activeTab === 'fees' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
          }`}
        >
          Fee Records
        </button>
        <button
          onClick={() => setActiveTab('overdue')}
          className={`px-4 py-2 rounded-md transition-colors ${
            activeTab === 'overdue' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
          }`}
        >
          Overdue Fees
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2 rounded-md transition-colors ${
            activeTab === 'analytics' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
          }`}
        >
          Analytics
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="waived">Waived</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
            <select
              value={filters.class}
              onChange={(e) => setFilters({...filters, class: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls._id} value={cls._id}>{cls.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
            <select
              value={filters.academicYear}
              onChange={(e) => setFilters({...filters, academicYear: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Years</option>
              <option value="2024">2024</option>
              <option value="2025">2025</option>
              <option value="2026">2026</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
            <select
              value={filters.semester}
              onChange={(e) => setFilters({...filters, semester: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Semesters</option>
              <option value="spring">Spring</option>
              <option value="summer">Summer</option>
              <option value="fall">Fall</option>
              <option value="winter">Winter</option>
            </select>
          </div>
        </div>
      </div>

      {/* Content based on active tab */}
      {activeTab === 'fees' && (
        <div className="grid grid-cols-1 gap-4">
          {filteredFees.map(fee => (
            <div key={fee._id} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-4 mb-3">
                    <h3 className="text-lg font-semibold">{fee.student.name}</h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(fee.status)}`}>
                      {fee.status}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getFeeTypeColor(fee.feeType)}`}>
                      {fee.feeType}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                    <div>
                      <p className="font-medium">Class</p>
                      <p>{fee.class.name}</p>
                    </div>
                    <div>
                      <p className="font-medium">Amount</p>
                      <p className="text-lg font-bold text-green-600">${fee.amount}</p>
                    </div>
                    <div>
                      <p className="font-medium">Due Date</p>
                      <p>{new Date(fee.dueDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="font-medium">Academic Year</p>
                      <p>{fee.academicYear} - {fee.semester}</p>
                    </div>
                  </div>
                  {fee.description && (
                    <div className="mt-3">
                      <p className="font-medium text-gray-700">Description:</p>
                      <p className="text-gray-600">{fee.description}</p>
                    </div>
                  )}
                  {fee.status === 'paid' && fee.paymentDate && (
                    <div className="mt-3 p-3 bg-green-50 rounded">
                      <p className="font-medium text-green-800">Payment Details:</p>
                      <div className="grid grid-cols-2 gap-4 text-sm text-green-700 mt-1">
                        <p>Paid on: {new Date(fee.paymentDate).toLocaleDateString()}</p>
                        <p>Method: {fee.paymentMethod}</p>
                        {fee.transactionId && <p>Transaction: {fee.transactionId}</p>}
                        {fee.receiptNumber && <p>Receipt: {fee.receiptNumber}</p>}
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex flex-col space-y-2 ml-4">
                  {fee.status === 'pending' && (
                    <button
                      onClick={() => {
                        setPaymentForm({...paymentForm, feeId: fee._id});
                        setShowPaymentModal(true);
                      }}
                      className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600"
                    >
                      Record Payment
                    </button>
                  )}
                  {fee.status !== 'paid' && (
                    <select
                      value={fee.status}
                      onChange={(e) => handleStatusChange(fee._id, e.target.value)}
                      className="px-2 py-1 border border-gray-300 rounded text-sm"
                    >
                      <option value="pending">Pending</option>
                      <option value="overdue">Overdue</option>
                      <option value="waived">Waived</option>
                    </select>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'overdue' && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">Overdue Fees</h3>
          {filteredFees.filter(fee => fee.status === 'overdue' || (fee.status === 'pending' && new Date(fee.dueDate) < new Date())).map(fee => (
            <div key={fee._id} className="bg-red-50 border border-red-200 p-4 rounded-lg">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-semibold text-red-800">{fee.student.name}</h4>
                  <p className="text-red-600">{fee.class.name} - ${fee.amount}</p>
                  <p className="text-sm text-red-500">Due: {new Date(fee.dueDate).toLocaleDateString()}</p>
                </div>
                <button
                  onClick={() => {
                    setPaymentForm({...paymentForm, feeId: fee._id});
                    setShowPaymentModal(true);
                  }}
                  className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                >
                  Collect Payment
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Total Revenue</h3>
            <p className="text-3xl font-bold text-green-600">
              ${fees.filter(f => f.status === 'paid').reduce((sum, fee) => sum + fee.amount, 0)}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Pending Amount</h3>
            <p className="text-3xl font-bold text-yellow-600">
              ${fees.filter(f => f.status === 'pending').reduce((sum, fee) => sum + fee.amount, 0)}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Overdue Amount</h3>
            <p className="text-3xl font-bold text-red-600">
              ${fees.filter(f => f.status === 'overdue').reduce((sum, fee) => sum + fee.amount, 0)}
            </p>
          </div>
        </div>
      )}

      {/* Add Fee Modal */}
      {showFeeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Add New Fee</h3>
            <form onSubmit={handleCreateFee} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
                <select
                  value={feeForm.student}
                  onChange={(e) => setFeeForm({...feeForm, student: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select Student</option>
                  {students.map(student => (
                    <option key={student._id} value={student._id}>{student.name} - {student.studentId}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                <select
                  value={feeForm.class}
                  onChange={(e) => setFeeForm({...feeForm, class: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls._id} value={cls._id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fee Type</label>
                  <select
                    value={feeForm.feeType}
                    onChange={(e) => setFeeForm({...feeForm, feeType: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="tuition">Tuition</option>
                    <option value="exam">Exam</option>
                    <option value="transport">Transport</option>
                    <option value="library">Library</option>
                    <option value="sports">Sports</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    value={feeForm.amount}
                    onChange={(e) => setFeeForm({...feeForm, amount: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={feeForm.dueDate}
                  onChange={(e) => setFeeForm({...feeForm, dueDate: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
                  <input
                    type="text"
                    value={feeForm.academicYear}
                    onChange={(e) => setFeeForm({...feeForm, academicYear: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                  <select
                    value={feeForm.semester}
                    onChange={(e) => setFeeForm({...feeForm, semester: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="spring">Spring</option>
                    <option value="summer">Summer</option>
                    <option value="fall">Fall</option>
                    <option value="winter">Winter</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={feeForm.description}
                  onChange={(e) => setFeeForm({...feeForm, description: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowFeeModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Create Fee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Create Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Bulk Create Fees</h3>
            <form onSubmit={handleBulkCreateFees} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                <select
                  value={bulkFeeForm.class}
                  onChange={(e) => setBulkFeeForm({...bulkFeeForm, class: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls._id} value={cls._id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fee Type</label>
                  <select
                    value={bulkFeeForm.feeType}
                    onChange={(e) => setBulkFeeForm({...bulkFeeForm, feeType: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="tuition">Tuition</option>
                    <option value="exam">Exam</option>
                    <option value="transport">Transport</option>
                    <option value="library">Library</option>
                    <option value="sports">Sports</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    value={bulkFeeForm.amount}
                    onChange={(e) => setBulkFeeForm({...bulkFeeForm, amount: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={bulkFeeForm.dueDate}
                  onChange={(e) => setBulkFeeForm({...bulkFeeForm, dueDate: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
                  <input
                    type="text"
                    value={bulkFeeForm.academicYear}
                    onChange={(e) => setBulkFeeForm({...bulkFeeForm, academicYear: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                  <select
                    value={bulkFeeForm.semester}
                    onChange={(e) => setBulkFeeForm({...bulkFeeForm, semester: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="spring">Spring</option>
                    <option value="summer">Summer</option>
                    <option value="fall">Fall</option>
                    <option value="winter">Winter</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={bulkFeeForm.description}
                  onChange={(e) => setBulkFeeForm({...bulkFeeForm, description: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Create Fees
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Record Payment</h3>
            <form onSubmit={handlePayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) => setPaymentForm({...paymentForm, paymentMethod: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="cash">Cash</option>
                  <option value="online">Online</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="check">Check</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Transaction ID (Optional)</label>
                <input
                  type="text"
                  value={paymentForm.transactionId}
                  onChange={(e) => setPaymentForm({...paymentForm, transactionId: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Receipt Number (Optional)</label>
                <input
                  type="text"
                  value={paymentForm.receiptNumber}
                  onChange={(e) => setPaymentForm({...paymentForm, receiptNumber: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Late Fee ($)</label>
                  <input
                    type="number"
                    value={paymentForm.lateFee}
                    onChange={(e) => setPaymentForm({...paymentForm, lateFee: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount ($)</label>
                  <input
                    type="number"
                    value={paymentForm.discount}
                    onChange={(e) => setPaymentForm({...paymentForm, discount: parseFloat(e.target.value) || 0})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({...paymentForm, notes: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeeManagement;