import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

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
    feeItems: [{ feeType: 'tuition', amount: '' }],
    dueDate: '',
    payableDate: '',
    memoNumber: '',
    description: '',
    academicYear: new Date().getFullYear().toString(),
    semester: 'fall'
  });

  // Filtered students based on selected class
  const [filteredStudents, setFilteredStudents] = useState([]);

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
    payableDate: '',
    lateFee: 0,
    discount: 0,
    notes: ''
  });

  const [showFeeModal, setShowFeeModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showEditFeeModal, setShowEditFeeModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [editingFee, setEditingFee] = useState(null);

  // Number to words function (used in invoice modal)
  const numberToWords = (num) => {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];

    function convertLessThanOneThousand(n) {
      if (n === 0) return '';
      let result = '';

      if (n >= 100) {
        result += ones[Math.floor(n / 100)] + ' Hundred ';
        n %= 100;
      }

      if (n >= 20) {
        result += tens[Math.floor(n / 10)] + ' ';
        n %= 10;
      } else if (n >= 10) {
        result += teens[n - 10] + ' ';
        return result.trim();
      }

      if (n > 0) {
        result += ones[n] + ' ';
      }

      return result.trim();
    }

    if (num === 0) return 'Zero';

    let result = '';

    // Handle dollars
    const dollars = Math.floor(num);
    const cents = Math.round((num - dollars) * 100);

    result += convertLessThanOneThousand(dollars);

    if (dollars === 1) {
      result += ' Dollar';
    } else if (dollars > 1) {
      result += ' Dollars';
    }

    if (cents > 0) {
      result += ' and ' + convertLessThanOneThousand(cents);
      if (cents === 1) {
        result += ' Cent';
      } else {
        result += ' Cents';
      }
    }

    return result.trim();
  };

  useEffect(() => {
    fetchData();

    // GSAP animations
    gsap.fromTo('.fee-card',
      {
        opacity: 0,
        y: 30,
        scale: 0.95
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.8,
        stagger: 0.15,
        ease: 'back.out(1.7)',
        delay: 0.2
      }
    );

    gsap.fromTo('.fee-header',
      {
        opacity: 0,
        x: -20,
        scale: 0.95
      },
      {
        opacity: 1,
        x: 0,
        scale: 1,
        duration: 0.6,
        stagger: 0.08,
        ease: 'back.out(1.7)',
        delay: 0.5
      }
    );
  }, []);

  // Update filtered students when class is selected
  useEffect(() => {
    if (feeForm.class) {
      const selectedClass = classes.find(c => c._id === feeForm.class);
      const className = selectedClass ? selectedClass.name : '';
      const classStudents = students.filter(student => student.class === className);
      setFilteredStudents(classStudents);
    } else {
      setFilteredStudents([]);
    }
  }, [feeForm.class, students, classes]);

  // Helper functions for fee items
  const addFeeItem = () => {
    setFeeForm(prev => ({
      ...prev,
      feeItems: [...prev.feeItems, { feeType: 'tuition', amount: '' }]
    }));
  };

  const removeFeeItem = (index) => {
    setFeeForm(prev => ({
      ...prev,
      feeItems: prev.feeItems.filter((_, i) => i !== index)
    }));
  };

  const updateFeeItem = (index, field, value) => {
    setFeeForm(prev => ({
      ...prev,
      feeItems: prev.feeItems.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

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

      // Prepare fee items with proper feeType handling
      const processedFeeItems = feeForm.feeItems.map(feeItem => {
        if (!feeItem.feeType || !feeItem.amount) return null; // Skip empty items

        const feeType = feeItem.feeType === 'custom' ? feeItem.customFeeType : feeItem.feeType;

        return {
          feeType: feeType,
          amount: feeItem.amount,
          description: feeItem.description || ''
        };
      }).filter(item => item !== null);

      if (processedFeeItems.length === 0) {
        alert('Please add at least one fee item');
        return;
      }

      // Create single invoice with multiple fee items
      await axios.post('http://localhost:5000/api/fees', {
        student: feeForm.student,
        class: feeForm.class,
        feeItems: processedFeeItems,
        dueDate: feeForm.dueDate,
        payableDate: feeForm.payableDate || feeForm.dueDate,
        memoNumber: feeForm.memoNumber,
        description: feeForm.description,
        academicYear: feeForm.academicYear,
        semester: feeForm.semester
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setShowFeeModal(false);
      setFeeForm({
        student: '',
        class: '',
        feeItems: [{ feeType: 'tuition', amount: '' }],
        dueDate: '',
        payableDate: '',
        memoNumber: '',
        description: '',
        academicYear: new Date().getFullYear().toString(),
        semester: 'fall'
      });
      fetchData();
      alert('Fee invoice created successfully!');
    } catch (error) {
      console.error('Error creating fee:', error);
      alert('Failed to create fee invoice');
    }
  };

  const handleEditFee = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');

      // Prepare fee items with proper feeType handling
      const processedFeeItems = feeForm.feeItems.map(feeItem => {
        if (!feeItem.feeType || !feeItem.amount) return null; // Skip empty items

        const feeType = feeItem.feeType === 'custom' ? feeItem.customFeeType : feeItem.feeType;

        return {
          feeType: feeType,
          amount: feeItem.amount,
          description: feeItem.description || ''
        };
      }).filter(item => item !== null);

      if (processedFeeItems.length === 0) {
        alert('Please add at least one fee item');
        return;
      }

      // Calculate new total amount
      const totalAmount = processedFeeItems.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);

      // Update fee
      await axios.put(`http://localhost:5000/api/fees/${editingFee._id}`, {
        feeItems: processedFeeItems,
        totalAmount,
        dueDate: feeForm.dueDate,
        payableDate: feeForm.payableDate || feeForm.dueDate,
        memoNumber: feeForm.memoNumber,
        description: feeForm.description,
        academicYear: feeForm.academicYear,
        semester: feeForm.semester
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      setShowEditFeeModal(false);
      setEditingFee(null);
      setFeeForm({
        student: '',
        class: '',
        feeItems: [{ feeType: 'tuition', amount: '' }],
        dueDate: '',
        payableDate: '',
        memoNumber: '',
        description: '',
        academicYear: new Date().getFullYear().toString(),
        semester: 'fall'
      });
      fetchData();
      alert('Fee record updated successfully!');
    } catch (error) {
      console.error('Error updating fee:', error);
      alert('Failed to update fee record');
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
        payableDate: paymentForm.payableDate,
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
        payableDate: '',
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

  const handleDeleteFee = async (feeId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/fees/${feeId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchData();
      alert('Fee record deleted successfully');
    } catch (error) {
      console.error('Error deleting fee:', error);
      alert('Failed to delete fee record');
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
    <motion.div
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex relative overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-green-400/20 to-teal-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-indigo-400/20 to-blue-400/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-purple-400/10 rounded-full blur-3xl"></div>
      </div>

      <div className="flex-1 relative z-10 p-4 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <motion.h2
              className="fee-header text-4xl font-bold bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              💰 Fee Management
            </motion.h2>
            <motion.div
              className="flex space-x-4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <motion.button
                onClick={() => setShowFeeModal(true)}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                ➕ Add Fee
              </motion.button>
              <motion.button
                onClick={() => setShowBulkModal(true)}
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                📦 Bulk Create Fees
              </motion.button>
            </motion.div>
          </div>

          {/* Tabs */}
          <motion.div
            className="flex space-x-1 bg-white/90 backdrop-blur-xl p-2 rounded-3xl shadow-xl border border-white/20 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <motion.button
              onClick={() => setActiveTab('fees')}
              className={`px-6 py-3 rounded-2xl transition-all duration-300 font-medium ${
                activeTab === 'fees'
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/25'
                  : 'hover:bg-white/80 text-gray-700 hover:shadow-md'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              📄 Fee Records
            </motion.button>
            <motion.button
              onClick={() => setActiveTab('overdue')}
              className={`px-6 py-3 rounded-2xl transition-all duration-300 font-medium ${
                activeTab === 'overdue'
                  ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-500/25'
                  : 'hover:bg-white/80 text-gray-700 hover:shadow-md'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              ⏰ Overdue Fees
            </motion.button>
            <motion.button
              onClick={() => setActiveTab('analytics')}
              className={`px-6 py-3 rounded-2xl transition-all duration-300 font-medium ${
                activeTab === 'analytics'
                  ? 'bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-lg shadow-purple-500/25'
                  : 'hover:bg-white/80 text-gray-700 hover:shadow-md'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              📊 Analytics
            </motion.button>
          </motion.div>

          {/* Filters */}
          <motion.div
            className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl shadow-xl border border-white/20 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">📊 Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({...filters, status: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm"
                >
                  <option value="">All Status</option>
                  <option value="pending">⏳ Pending</option>
                  <option value="paid">✅ Paid</option>
                  <option value="overdue">🚨 Overdue</option>
                  <option value="waived">🆓 Waived</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">🏫 Class</label>
                <select
                  value={filters.class}
                  onChange={(e) => setFilters({...filters, class: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm"
                >
                  <option value="">All Classes</option>
                  {classes.map(cls => (
                    <option key={cls._id} value={cls._id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">📅 Academic Year</label>
                <select
                  value={filters.academicYear}
                  onChange={(e) => setFilters({...filters, academicYear: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm"
                >
                  <option value="">All Years</option>
                  <option value="2024">2024</option>
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">📚 Semester</label>
                <select
                  value={filters.semester}
                  onChange={(e) => setFilters({...filters, semester: e.target.value})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm"
                >
                  <option value="">All Semesters</option>
                  <option value="spring">🌸 Spring</option>
                  <option value="summer">☀️ Summer</option>
                  <option value="fall">🍂 Fall</option>
                  <option value="winter">❄️ Winter</option>
                </select>
              </div>
            </div>
          </motion.div>

          {/* Content based on active tab */}
          {activeTab === 'fees' && (
            <div className="grid grid-cols-1 gap-6">
              {filteredFees.map((fee, index) => (
                <motion.div
                  key={fee._id}
                  className="fee-card bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20 hover:shadow-3xl transition-all duration-300"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ scale: 1.01, y: -5 }}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                          <span className="text-white text-lg">👨‍🎓</span>
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-800">{fee.student?.name || 'Unknown Student'}</h3>
                          <div className="flex items-center space-x-3 mt-1">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(fee.status)}`}>
                              {fee.status}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getFeeTypeColor(fee.feeType)}`}>
                              {fee.feeType}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
                        <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-4">
                          <p className="font-semibold text-gray-700 mb-1">🏫 Class</p>
                          <p className="text-gray-800">{fee.class.name}</p>
                        </div>
                        <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-4">
                          <p className="font-semibold text-gray-700 mb-1">💵 Amount</p>
                          <p className="text-2xl font-bold text-green-600">${fee.totalAmount}</p>
                        </div>
                        <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-4">
                          <p className="font-semibold text-gray-700 mb-1">📅 Due Date</p>
                          <p className="text-gray-800">{new Date(fee.dueDate).toLocaleDateString()}</p>
                        </div>
                        <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-4">
                          <p className="font-semibold text-gray-700 mb-1">📚 Academic Year</p>
                          <p className="text-gray-800">{fee.academicYear} - {fee.semester}</p>
                        </div>
                      </div>
                      {fee.invoiceNumber && (
                        <div className="mt-4 bg-blue-50/80 backdrop-blur-sm rounded-2xl p-3">
                          <p className="text-sm text-blue-700">📄 Invoice: {fee.invoiceNumber}</p>
                        </div>
                      )}
                      {fee.description && (
                        <div className="mt-4 bg-gray-50/80 backdrop-blur-sm rounded-2xl p-4">
                          <p className="font-semibold text-gray-700 mb-2">📝 Description:</p>
                          <p className="text-gray-600">{fee.description}</p>
                        </div>
                      )}
                      {fee.status === 'paid' && fee.paymentDate && (
                        <div className="mt-4 bg-green-50/80 backdrop-blur-sm rounded-2xl p-4">
                          <p className="font-semibold text-green-800 mb-3">✅ Payment Details:</p>
                          <div className="grid grid-cols-2 gap-4 text-sm text-green-700">
                            <div className="flex items-center space-x-2">
                              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                              <span>Paid on: {new Date(fee.paymentDate).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                              <span>Method: {fee.paymentMethod}</span>
                            </div>
                            {fee.transactionId && (
                              <div className="flex items-center space-x-2">
                                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                <span>Transaction: {fee.transactionId}</span>
                              </div>
                            )}
                            {fee.receiptNumber && (
                              <div className="flex items-center space-x-2">
                                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                <span>Receipt: {fee.receiptNumber}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col space-y-3 ml-6">
                      <motion.button
                        onClick={() => {
                          setSelectedInvoice(fee);
                          setShowInvoiceModal(true);
                        }}
                        className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm rounded-2xl hover:from-blue-600 hover:to-blue-700 shadow-lg hover:shadow-xl transition-all duration-300"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        👁️ View Invoice
                      </motion.button>
                      {fee.status === 'pending' && (
                        <motion.button
                          onClick={() => {
                            setPaymentForm({...paymentForm, feeId: fee._id});
                            setShowPaymentModal(true);
                          }}
                          className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white text-sm rounded-2xl hover:from-green-600 hover:to-green-700 shadow-lg hover:shadow-xl transition-all duration-300"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          💳 Record Payment
                        </motion.button>
                      )}
                      {fee.status !== 'paid' && fee.status !== 'overdue' && (
                        <select
                          value={fee.status}
                          onChange={(e) => handleStatusChange(fee._id, e.target.value)}
                          className="px-3 py-2 border border-gray-300 rounded-2xl text-sm bg-white/70 backdrop-blur-sm"
                        >
                          <option value="pending">⏳ Pending</option>
                          <option value="waived">🆓 Waived</option>
                        </select>
                      )}
                      <div className="flex space-x-2">
                        {fee.status !== 'paid' && (
                          <motion.button
                            onClick={() => {
                              setEditingFee(fee);
                              setFeeForm({
                                student: fee.student._id,
                                class: fee.class._id,
                                feeItems: fee.feeItems || [{ feeType: 'tuition', amount: '' }],
                                dueDate: fee.dueDate ? fee.dueDate.split('T')[0] : '',
                                payableDate: fee.payableDate ? fee.payableDate.split('T')[0] : '',
                                memoNumber: fee.memoNumber || '',
                                description: fee.description || '',
                                academicYear: fee.academicYear || new Date().getFullYear().toString(),
                                semester: fee.semester || 'fall'
                              });
                              setShowEditFeeModal(true);
                            }}
                            className="px-3 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs rounded-2xl hover:from-blue-600 hover:to-blue-700 shadow-lg hover:shadow-xl transition-all duration-300"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            ✏️ Edit
                          </motion.button>
                        )}
                        {!(fee.status === 'overdue' || fee.status === 'paid') && (
                          <motion.button
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this fee record?')) {
                                handleDeleteFee(fee._id);
                              }
                            }}
                            className="px-3 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs rounded-2xl hover:from-red-600 hover:to-red-700 shadow-lg hover:shadow-xl transition-all duration-300"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            🗑️ Delete
                          </motion.button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {activeTab === 'overdue' && (
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <motion.h3
                className="text-3xl font-bold bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 }}
              >
                🚨 Overdue Fees
              </motion.h3>
              {filteredFees.filter(fee => fee.status === 'overdue' || (fee.status === 'pending' && new Date(fee.dueDate) < new Date())).map((fee, index) => (
                <motion.div
                  key={fee._id}
                  className="bg-gradient-to-r from-red-500/10 to-red-600/10 backdrop-blur-xl border border-red-200/50 rounded-3xl p-6 shadow-xl"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.4 }}
                  whileHover={{ scale: 1.01, y: -2 }}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg">
                        <span className="text-white text-lg">⚠️</span>
                      </div>
                      <div>
                        <h4 className="text-xl font-bold text-red-800">{fee.student?.name || 'Unknown Student'}</h4>
                        <p className="text-red-600 font-medium">{fee.class.name} - <span className="text-2xl font-bold">${fee.totalAmount}</span></p>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                          <p className="text-sm text-red-500">Due: {new Date(fee.dueDate).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </div>
                    <motion.button
                      onClick={() => {
                        setPaymentForm({...paymentForm, feeId: fee._id});
                        setShowPaymentModal(true);
                      }}
                      className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl hover:from-red-700 hover:to-red-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      💰 Collect Payment
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}

          {activeTab === 'analytics' && (
            <motion.div
              className="grid grid-cols-1 md:grid-cols-3 gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <motion.div
                className="bg-gradient-to-br from-green-500/10 to-green-600/10 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-green-200/30"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7, duration: 0.4 }}
                whileHover={{ scale: 1.02, y: -5 }}
              >
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">💰</span>
                  </div>
                  <h3 className="text-xl font-bold text-green-800">Total Revenue</h3>
                </div>
                <p className="text-4xl font-bold text-green-600">
                  ${fees.filter(f => f.status === 'paid').reduce((sum, fee) => sum + fee.totalAmount, 0)}
                </p>
              </motion.div>
              <motion.div
                className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/10 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-yellow-200/30"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8, duration: 0.4 }}
                whileHover={{ scale: 1.02, y: -5 }}
              >
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">⏳</span>
                  </div>
                  <h3 className="text-xl font-bold text-yellow-800">Pending Amount</h3>
                </div>
                <p className="text-4xl font-bold text-yellow-600">
                  ${fees.filter(f => f.status === 'pending').reduce((sum, fee) => sum + fee.totalAmount, 0)}
                </p>
              </motion.div>
              <motion.div
                className="bg-gradient-to-br from-red-500/10 to-red-600/10 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-red-200/30"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.9, duration: 0.4 }}
                whileHover={{ scale: 1.02, y: -5 }}
              >
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">🚨</span>
                  </div>
                  <h3 className="text-xl font-bold text-red-800">Overdue Amount</h3>
                </div>
                <p className="text-4xl font-bold text-red-600">
                  ${fees.filter(f => f.status === 'overdue').reduce((sum, fee) => sum + fee.totalAmount, 0)}
                </p>
              </motion.div>
            </motion.div>
          )}

      {/* Edit Fee Modal */}
      {showEditFeeModal && editingFee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Edit Fee Record</h3>
            <form onSubmit={handleEditFee} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
                <input
                  type="text"
                  value={editingFee.student?.name || 'Unknown Student'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  readOnly
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                <input
                  type="text"
                  value={editingFee.class?.name || 'Unknown Class'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  readOnly
                />
              </div>
              {/* Fee Items Section */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Fee Items</label>
                {feeForm.feeItems.map((item, index) => (
                  <div key={index} className="flex items-center space-x-2 mb-2 p-3 bg-gray-50 rounded-md">
                    <div className="flex-1">
                      <select
                        value={item.feeType}
                        onChange={(e) => updateFeeItem(index, 'feeType', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="tuition">Tuition</option>
                        <option value="exam">Exam</option>
                        <option value="transport">Transport</option>
                        <option value="library">Library</option>
                        <option value="sports">Sports</option>
                        <option value="other">Other</option>
                        <option value="custom">Custom Fee Type</option>
                      </select>
                      {item.feeType === 'custom' && (
                        <input
                          type="text"
                          placeholder="Enter custom fee type"
                          value={item.customFeeType || ''}
                          onChange={(e) => updateFeeItem(index, 'customFeeType', e.target.value)}
                          className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      )}
                    </div>
                    <div className="w-32">
                      <input
                        type="number"
                        placeholder="Amount ($)"
                        value={item.amount}
                        onChange={(e) => updateFeeItem(index, 'amount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="0"
                        step="0.01"
                      />
                    </div>
                    {feeForm.feeItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeFeeItem(index)}
                        className="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addFeeItem}
                  className="mt-2 px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600"
                >
                  + Add Another Fee Item
                </button>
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
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payable Date (Optional)</label>
                <input
                  type="date"
                  value={feeForm.payableDate}
                  onChange={(e) => setFeeForm({...feeForm, payableDate: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Memo Number (Optional)</label>
                <input
                  type="text"
                  value={feeForm.memoNumber}
                  onChange={(e) => setFeeForm({...feeForm, memoNumber: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Auto-generated if empty"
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
                  onClick={() => {
                    setShowEditFeeModal(false);
                    setEditingFee(null);
                    setFeeForm({
                      student: '',
                      class: '',
                      feeItems: [{ feeType: 'tuition', amount: '' }],
                      dueDate: '',
                      payableDate: '',
                      memoNumber: '',
                      description: '',
                      academicYear: new Date().getFullYear().toString(),
                      semester: 'fall'
                    });
                  }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Update Fee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Fee Modal */}
      {showFeeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Add New Fee</h3>
            <form onSubmit={handleCreateFee} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                <select
                  value={feeForm.class}
                  onChange={(e) => setFeeForm({...feeForm, class: e.target.value, student: ''})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls._id} value={cls._id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
                <select
                  value={feeForm.student}
                  onChange={(e) => setFeeForm({...feeForm, student: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  disabled={!feeForm.class}
                >
                  <option value="">
                    {feeForm.class ? 'Select Student' : 'Select a class first'}
                  </option>
                  {filteredStudents.map(student => (
                    <option key={student._id} value={student._id}>{student.name} - {student.studentId}</option>
                  ))}
                </select>
              </div>
              {/* Fee Items Section */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Fee Items</label>
                {feeForm.feeItems.map((item, index) => (
                  <div key={index} className="flex items-center space-x-2 mb-2 p-3 bg-gray-50 rounded-md">
                    <div className="flex-1">
                      <select
                        value={item.feeType}
                        onChange={(e) => updateFeeItem(index, 'feeType', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="tuition">Tuition</option>
                        <option value="exam">Exam</option>
                        <option value="transport">Transport</option>
                        <option value="library">Library</option>
                        <option value="sports">Sports</option>
                        <option value="other">Other</option>
                        <option value="custom">Custom Fee Type</option>
                      </select>
                      {item.feeType === 'custom' && (
                        <input
                          type="text"
                          placeholder="Enter custom fee type"
                          value={item.customFeeType || ''}
                          onChange={(e) => updateFeeItem(index, 'customFeeType', e.target.value)}
                          className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      )}
                    </div>
                    <div className="w-32">
                      <input
                        type="number"
                        placeholder="Amount ($)"
                        value={item.amount}
                        onChange={(e) => updateFeeItem(index, 'amount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="0"
                        step="0.01"
                      />
                    </div>
                    {feeForm.feeItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeFeeItem(index)}
                        className="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addFeeItem}
                  className="mt-2 px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600"
                >
                  + Add Another Fee Item
                </button>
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
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payable Date (Optional)</label>
                <input
                  type="date"
                  value={feeForm.payableDate}
                  onChange={(e) => setFeeForm({...feeForm, payableDate: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Memo Number (Optional)</label>
                <input
                  type="text"
                  value={feeForm.memoNumber}
                  onChange={(e) => setFeeForm({...feeForm, memoNumber: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Auto-generated if empty"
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
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payable Date</label>
                <input
                  type="date"
                  value={paymentForm.payableDate}
                  onChange={(e) => setPaymentForm({...paymentForm, payableDate: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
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

      {/* Invoice Modal */}
      {showInvoiceModal && selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold">Invoice Details</h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => window.open(`http://localhost:5000/api/fees/${selectedInvoice._id}/receipt`, '_blank')}
                  className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                >
                  Download PDF
                </button>
                <button
                  onClick={() => setShowInvoiceModal(false)}
                  className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Invoice Preview */}
            <div className="border-2 border-gray-300 p-4 bg-white relative" style={{width: '400px', margin: '0 auto'}}>
              {selectedInvoice.status === 'paid' && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rotate-12 opacity-20 pointer-events-none">
                  <div className="text-red-600 text-6xl font-bold border-4 border-red-600 rounded-lg px-4 py-2">
                    PAID
                  </div>
                </div>
              )}
              {/* Header */}
              <div className="text-center mb-4">
                <h1 className="text-lg font-bold">School Management System</h1>
              </div>

              {/* Invoice Details */}
              <div className="flex justify-between mb-4 text-sm">
                <div>
                  <p><strong>Memo No:</strong> {selectedInvoice.memoNumber}</p>
                  <p><strong>Creation Date:</strong> {new Date(selectedInvoice.createdAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <p><strong>Payable Date:</strong> {selectedInvoice.payableDate ? new Date(selectedInvoice.payableDate).toLocaleDateString() : 'N/A'}</p>
                </div>
              </div>

              {/* Student Details */}
              <div className="mb-4 text-sm">
                <p className="text-center"><strong>Student Name:</strong> {selectedInvoice.student?.name || 'Unknown Student'}</p>
                <p className="text-center"><strong>Student ID:</strong> {selectedInvoice.student?.studentId || 'N/A'}</p>
                <div className="flex justify-between">
                  <p><strong>Class:</strong> {selectedInvoice.class.name}</p>
                  <p><strong>Roll:</strong> {selectedInvoice.student?.rollNumber || selectedInvoice.student?.studentId || 'N/A'}</p>
                </div>
              </div>

              {/* Fee Items Table */}
              <table className="w-full border-collapse border border-gray-300 mb-4 text-sm">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-2 py-1 text-left">Serial No</th>
                    <th className="border border-gray-300 px-2 py-1 text-left">Fee Type</th>
                    <th className="border border-gray-300 px-2 py-1 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedInvoice.feeItems.map((item, index) => (
                    <tr key={index}>
                      <td className="border border-gray-300 px-2 py-1">{index + 1}</td>
                      <td className="border border-gray-300 px-2 py-1">
                        {item.feeType}
                      </td>
                      <td className="border border-gray-300 px-2 py-1 text-right">
                        ${item.amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-100">
                    <td colSpan="2" className="border border-gray-300 px-2 py-1 font-bold">Total Amount</td>
                    <td className="border border-gray-300 px-2 py-1 text-right font-bold">${selectedInvoice.totalAmount}</td>
                  </tr>
                </tfoot>
              </table>

              {/* Amount in Words */}
              <div className="text-center text-sm mb-4">
                <p><strong>In Words:</strong> {numberToWords(selectedInvoice.totalAmount)}</p>
              </div>

              {/* Signatures */}
              <div className="flex justify-between mt-8">
                <div className="text-center">
                  <div className="border-t border-gray-400 pt-1 w-24">
                    <p className="text-xs">Cash Manager</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="border-t border-gray-400 pt-1 w-24">
                    <p className="text-xs">Class Teacher</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="border-t border-gray-400 pt-1 w-24">
                    <p className="text-xs">Principal</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
        </div>
      </div>
    </motion.div>
  );
};

export default FeeManagement;