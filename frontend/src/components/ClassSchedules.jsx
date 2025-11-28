import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

gsap.registerPlugin(ScrollTrigger);

const ClassSchedules = () => {
  const [routines, setRoutines] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [viewMode, setViewMode] = useState('weekly'); // 'weekly' or 'daily'
  const [conflicts, setConflicts] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [availableTeachers, setAvailableTeachers] = useState([]);



  // Form states
  const [routineForm, setRoutineForm] = useState({
    class: '',
    section: 'A',
    dayOfWeek: 'Monday',
    period: 1,
    startTime: '09:00',
    endTime: '09:45',
    subject: '',
    teacher: '',
    room: ''
  });

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const periods = [1, 2, 3, 4, 5, 6];

  const fetchData = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('[DEBUG] Fetching data for ClassSchedules...');
      const [routinesRes, classesRes, subjectsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/routines', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/classes', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/subjects', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      console.log('[DEBUG] Routines data:', routinesRes.data.length, 'routines');
      console.log('[DEBUG] Classes data:', classesRes.data.length, 'classes');
      console.log('[DEBUG] Subjects data:', subjectsRes.data.length, 'subjects');

      setRoutines(routinesRes.data);
      setClasses(classesRes.data);
      setSubjects(subjectsRes.data);
      detectConflicts(routinesRes.data);
    } catch (error) {
      console.error('[ERROR] Error fetching data:', error);
      console.error('[ERROR] Response data:', error.response?.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // GSAP animations
    gsap.fromTo('.schedule-card',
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

    gsap.fromTo('.schedule-header',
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
  }, [fetchData]);

  const detectConflicts = (routinesData) => {
    const conflictList = [];

    // Check for teacher conflicts (same teacher, same day, same time)
    const teacherSchedule = {};
    routinesData.forEach(routine => {
      const key = `${routine.teacher._id}-${routine.dayOfWeek}-${routine.startTime}`;
      if (teacherSchedule[key]) {
        conflictList.push({
          type: 'teacher_conflict',
          teacher: routine.teacher.name,
          day: routine.dayOfWeek,
          time: routine.startTime,
          routines: [teacherSchedule[key], routine]
        });
      } else {
        teacherSchedule[key] = routine;
      }
    });

    // Check for room conflicts
    const roomSchedule = {};
    routinesData.forEach(routine => {
      const key = `${routine.room}-${routine.dayOfWeek}-${routine.startTime}`;
      if (roomSchedule[key]) {
        conflictList.push({
          type: 'room_conflict',
          room: routine.room,
          day: routine.dayOfWeek,
          time: routine.startTime,
          routines: [roomSchedule[key], routine]
        });
      } else {
        roomSchedule[key] = routine;
      }
    });

    setConflicts(conflictList);
  };

  const updateTimesForPeriod = (period) => {
    const periodTimes = {
      1: { start: '09:00', end: '09:45' },
      2: { start: '09:46', end: '10:30' },
      3: { start: '10:31', end: '11:15' },
      4: { start: '11:16', end: '12:00' },
      5: { start: '12:46', end: '13:30' },
      6: { start: '13:31', end: '14:15' }
    };

    const times = periodTimes[period] || { start: '09:00', end: '09:45' };
    setRoutineForm(prev => ({
      ...prev,
      startTime: times.start,
      endTime: times.end
    }));
  };

  const handleFormChange = (field, value) => {
    setRoutineForm(prev => ({
      ...prev,
      [field]: value
    }));

    if (field === 'period') {
      updateTimesForPeriod(parseInt(value));
    }

    // Update available teachers when class, subject, or section changes
    if (field === 'class' || field === 'subject' || field === 'section') {
      // Use updated form values for the check
      const updatedForm = { ...routineForm, [field]: value };
      if (updatedForm.subject && updatedForm.class) {
        getAvailableTeachers(updatedForm).then(teachers => {
          setAvailableTeachers(teachers);
        }).catch(err => {
          console.error('Error updating available teachers:', err);
          setAvailableTeachers([]);
        });
      } else {
        setAvailableTeachers([]);
      }
    }
  };

  const getFilteredSubjects = () => {
    if (!routineForm.class) return [];
    return subjects.filter(subject =>
      subject.applicableClassLevels && subject.applicableClassLevels.includes(routineForm.class)
    );
  };

  const getAvailableTeachers = async (formData = routineForm) => {
    if (!formData.subject || !formData.class) return [];

    try {
      console.log('[DEBUG] Getting available teachers for class:', formData.class, 'section:', formData.section, 'subject:', formData.subject);

      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/routines/available-teachers', {
        params: {
          classLevel: formData.class, // Use Year format directly
          section: formData.section,
          subject: formData.subject
        },
        headers: { 'Authorization': `Bearer ${token}` }
      });

      console.log('[DEBUG] Available teachers from backend:', response.data.map(t => ({ name: t.name, id: t._id })));
      return response.data;
    } catch (error) {
      console.error('[ERROR] Error fetching available teachers:', error);
      // Return empty array to enforce exclusivity - no fallback to all teachers
      return [];
    }
  };

  const checkForConflicts = async () => {
    console.log('[DEBUG] Frontend checking conflicts for form:', routineForm);
    try {
      const response = await axios.post('http://localhost:5000/api/routines/check-conflicts', routineForm, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      console.log('[DEBUG] Frontend received conflict response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error checking conflicts:', error);
      return { hasConflicts: false, conflicts: [] };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log('[DEBUG] Submitting routine form:', routineForm);

    // Use Year format directly since backend now accepts it
    const submitData = {
      ...routineForm
    };

    console.log('[DEBUG] Submit data after mapping:', submitData);

    // Check for conflicts before submitting
    const conflictCheck = await checkForConflicts();
    console.log('[DEBUG] Conflict check result:', conflictCheck);
    if (conflictCheck.hasConflicts) {
      const proceed = window.confirm(
        `Schedule conflicts detected:\n${conflictCheck.conflicts.map(c => `- ${c.type}: ${c.details}`).join('\n')}\n\nDo you want to proceed anyway?`
      );
      if (!proceed) return;
    }

    try {
      const token = localStorage.getItem('token');
      const url = editingRoutine
        ? `http://localhost:5000/api/routines/${editingRoutine._id}`
        : 'http://localhost:5000/api/routines';
      const method = editingRoutine ? 'put' : 'post';

      console.log('[DEBUG] Making API call:', method.toUpperCase(), url);
      const response = await axios[method](url, submitData, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      console.log('[DEBUG] API response:', response.data);
      await fetchData();
      setShowAddModal(false);
      setEditingRoutine(null);
      resetForm();
      alert(editingRoutine ? 'Routine updated successfully!' : 'Routine created successfully!');
    } catch (error) {
      console.error('[ERROR] Error saving routine:', error);
      console.error('[ERROR] Response data:', error.response?.data);
      console.error('[ERROR] Response status:', error.response?.status);
      alert(`Failed to save routine: ${error.response?.data?.error || error.message}`);
    }
  };

  const resetForm = () => {
    setRoutineForm({
      class: '',
      section: 'A',
      dayOfWeek: 'Monday',
      period: 1,
      startTime: '09:00',
      endTime: '09:45',
      subject: '',
      teacher: '',
      room: ''
    });
  };

  const handleEdit = (routine) => {
    console.log('[DEBUG] Editing routine:', routine);
    console.log('[DEBUG] Routine subject:', routine.subject);
    console.log('[DEBUG] Routine teacher:', routine.teacher);

    setEditingRoutine(routine);
    setRoutineForm({
      class: routine.classLevel, // Use Year format directly
      section: routine.section || 'A',
      dayOfWeek: routine.dayOfWeek,
      period: routine.period,
      startTime: routine.startTime,
      endTime: routine.endTime,
      subject: routine.subject._id,
      teacher: routine.teacher._id,
      room: routine.room
    });

    // Load available teachers for editing
    if (routine.subject._id && routine.classLevel) {
      // Create form data for editing
      const editFormData = {
        class: routine.classLevel,
        section: routine.section || 'A',
        subject: routine.subject._id
      };
      getAvailableTeachers(editFormData).then(teachers => {
        setAvailableTeachers(teachers);
      }).catch(err => {
        console.error('Error loading available teachers for edit:', err);
        setAvailableTeachers([]);
      });
    }

    setShowAddModal(true);
  };

  const handleDelete = async (routineId) => {
    if (!window.confirm('Are you sure you want to delete this routine?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/routines/${routineId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      await fetchData();
      alert('Routine deleted successfully!');
    } catch (error) {
      console.error('Error deleting routine:', error);
      alert('Failed to delete routine');
    }
  };

  const exportToPDF = async () => {
    try {
      // Create a temporary container for PDF content
      const pdfContainer = document.createElement('div');
      pdfContainer.style.position = 'absolute';
      pdfContainer.style.left = '-9999px';
      pdfContainer.style.top = '-9999px';
      pdfContainer.style.width = '800px';
      pdfContainer.style.backgroundColor = 'white';
      pdfContainer.style.padding = '20px';
      pdfContainer.style.fontFamily = 'Arial, sans-serif';

      // Add title
      const title = document.createElement('h1');
      title.textContent = 'Class Schedule Management';
      title.style.textAlign = 'center';
      title.style.marginBottom = '20px';
      title.style.color = '#1f2937';
      pdfContainer.appendChild(title);

      // Add filters info
      const filtersInfo = document.createElement('div');
      filtersInfo.style.marginBottom = '20px';
      filtersInfo.style.fontSize = '12px';
      filtersInfo.style.color = '#6b7280';
      filtersInfo.innerHTML = `
        <p><strong>Class:</strong> ${selectedClass || 'All Classes'}</p>
        <p><strong>Section:</strong> ${selectedSection || 'All Sections'}</p>
        <p><strong>View:</strong> ${viewMode === 'weekly' ? 'Weekly' : `Daily (${selectedDay})`}</p>
        <p><strong>Generated on:</strong> ${new Date().toLocaleString()}</p>
      `;
      pdfContainer.appendChild(filtersInfo);

      // Generate schedule content based on view mode
      if (viewMode === 'weekly') {
        await generateWeeklyPDFContent(pdfContainer);
      } else {
        await generateDailyPDFContent(pdfContainer);
      }

      document.body.appendChild(pdfContainer);

      // Generate PDF
      const canvas = await html2canvas(pdfContainer, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');

      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      let position = 0;

      // Add first page
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // Add additional pages if needed
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Save the PDF
      const fileName = `class-schedule-${viewMode}-${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(fileName);

      // Clean up
      document.body.removeChild(pdfContainer);

      alert('PDF exported successfully!');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Failed to export PDF. Please try again.');
    }
  };

  const generateWeeklyPDFContent = async (container) => {
    const classesToShow = selectedClass
      ? classes.filter(cls => cls.level === selectedClass)
      : classes.slice(0, 3);

    classesToShow.forEach(cls => {
      const classSection = document.createElement('div');
      classSection.style.marginBottom = '30px';
      classSection.style.pageBreakInside = 'avoid';

      const classTitle = document.createElement('h2');
      classTitle.textContent = `Class ${cls.level} - Weekly Schedule`;
      classTitle.style.color = '#1f2937';
      classTitle.style.marginBottom = '10px';
      classTitle.style.borderBottom = '2px solid #e5e7eb';
      classTitle.style.paddingBottom = '5px';
      classSection.appendChild(classTitle);

      const table = document.createElement('table');
      table.style.width = '100%';
      table.style.borderCollapse = 'collapse';
      table.style.marginBottom = '20px';

      // Table header
      const thead = document.createElement('thead');
      const headerRow = document.createElement('tr');
      headerRow.style.backgroundColor = '#f9fafb';

      const headers = ['Period', 'Time', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
      headers.forEach(headerText => {
        const th = document.createElement('th');
        th.textContent = headerText;
        th.style.border = '1px solid #d1d5db';
        th.style.padding = '8px';
        th.style.textAlign = 'center';
        th.style.fontWeight = 'bold';
        th.style.fontSize = '11px';
        headerRow.appendChild(th);
      });

      thead.appendChild(headerRow);
      table.appendChild(thead);

      // Table body
      const tbody = document.createElement('tbody');

      for (let period = 1; period <= 6; period++) {
        const row = document.createElement('tr');

        // Period cell
        const periodCell = document.createElement('td');
        periodCell.textContent = `Period ${period}`;
        periodCell.style.border = '1px solid #d1d5db';
        periodCell.style.padding = '6px';
        periodCell.style.textAlign = 'center';
        periodCell.style.fontWeight = 'bold';
        periodCell.style.fontSize = '10px';
        row.appendChild(periodCell);

        // Time cell
        const timeCell = document.createElement('td');
        const periodTimes = {
          1: '09:00-09:45', 2: '09:46-10:30', 3: '10:31-11:15',
          4: '11:16-12:00', 5: '12:46-13:30', 6: '13:31-14:15'
        };
        timeCell.textContent = periodTimes[period];
        timeCell.style.border = '1px solid #d1d5db';
        timeCell.style.padding = '6px';
        timeCell.style.textAlign = 'center';
        timeCell.style.fontSize = '10px';
        row.appendChild(timeCell);

        // Day cells
        const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
        daysOfWeek.forEach(day => {
          const dayCell = document.createElement('td');
          dayCell.style.border = '1px solid #d1d5db';
          dayCell.style.padding = '6px';
          dayCell.style.fontSize = '9px';

          const routine = filteredRoutines.find(r =>
            r.classLevel === cls.level &&
            r.section === (selectedSection || 'A') &&
            r.dayOfWeek === day &&
            r.period === period
          );

          if (routine) {
            dayCell.innerHTML = `
              <div style="font-weight: bold; color: #1f2937;">${routine.subject.name}</div>
              <div style="color: #6b7280;">${routine.teacher.name}</div>
              <div style="color: #9ca3af;">Room ${routine.room}</div>
            `;
          } else {
            dayCell.textContent = '-';
            dayCell.style.textAlign = 'center';
            dayCell.style.color = '#9ca3af';
          }

          row.appendChild(dayCell);
        });

        tbody.appendChild(row);
      }

      table.appendChild(tbody);
      classSection.appendChild(table);
      container.appendChild(classSection);
    });
  };

  const generateDailyPDFContent = async (container) => {
    const classesToShow = selectedClass
      ? classes.filter(cls => cls.level === selectedClass)
      : classes.slice(0, 5);

    const daySection = document.createElement('div');
    daySection.style.marginBottom = '20px';

    const dayTitle = document.createElement('h2');
    dayTitle.textContent = `${selectedDay} Schedule`;
    dayTitle.style.color = '#1f2937';
    dayTitle.style.marginBottom = '10px';
    dayTitle.style.borderBottom = '2px solid #e5e7eb';
    dayTitle.style.paddingBottom = '5px';
    daySection.appendChild(dayTitle);

    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';

    // Table header
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    headerRow.style.backgroundColor = '#f9fafb';

    const headers = ['Period', 'Time', ...classesToShow.map(cls => `Class ${cls.level}`)];
    headers.forEach(headerText => {
      const th = document.createElement('th');
      th.textContent = headerText;
      th.style.border = '1px solid #d1d5db';
      th.style.padding = '8px';
      th.style.textAlign = 'center';
      th.style.fontWeight = 'bold';
      th.style.fontSize = '11px';
      headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    // Table body
    const tbody = document.createElement('tbody');

    for (let period = 1; period <= 6; period++) {
      const row = document.createElement('tr');

      // Period cell
      const periodCell = document.createElement('td');
      periodCell.textContent = `Period ${period}`;
      periodCell.style.border = '1px solid #d1d5db';
      periodCell.style.padding = '6px';
      periodCell.style.textAlign = 'center';
      periodCell.style.fontWeight = 'bold';
      periodCell.style.fontSize = '10px';
      row.appendChild(periodCell);

      // Time cell
      const timeCell = document.createElement('td');
      const periodTimes = {
        1: '09:00-09:45', 2: '09:46-10:30', 3: '10:31-11:15',
        4: '11:16-12:00', 5: '12:46-13:30', 6: '13:31-14:15'
      };
      timeCell.textContent = periodTimes[period];
      timeCell.style.border = '1px solid #d1d5db';
      timeCell.style.padding = '6px';
      timeCell.style.textAlign = 'center';
      timeCell.style.fontSize = '10px';
      row.appendChild(timeCell);

      // Class cells
      classesToShow.forEach(cls => {
        const classCell = document.createElement('td');
        classCell.style.border = '1px solid #d1d5db';
        classCell.style.padding = '6px';
        classCell.style.fontSize = '9px';

        const routine = filteredRoutines.find(r =>
          r.classLevel === cls.level &&
          r.section === (selectedSection || 'A') &&
          r.dayOfWeek === selectedDay &&
          r.period === period
        );

        if (routine) {
          classCell.innerHTML = `
            <div style="font-weight: bold; color: #1f2937;">${routine.subject.name}</div>
            <div style="color: #6b7280;">${routine.teacher.name}</div>
            <div style="color: #9ca3af;">Room ${routine.room}</div>
          `;
        } else {
          classCell.textContent = '-';
          classCell.style.textAlign = 'center';
          classCell.style.color = '#9ca3af';
        }

        row.appendChild(classCell);
      });

      tbody.appendChild(row);
    }

    table.appendChild(tbody);
    daySection.appendChild(table);
    container.appendChild(daySection);
  };


  const filteredRoutines = routines.filter(routine => {
    if (selectedClass && routine.classLevel !== selectedClass) return false;
    if (selectedSection && routine.section !== selectedSection) return false;
    if (viewMode === 'daily' && routine.dayOfWeek !== selectedDay) return false;
    return true;
  });

  if (loading) return <div className="text-center mt-10">Loading...</div>;

  return (
    <motion.div
      className="w-full"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <div className="w-full mb-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <motion.h2
            className="schedule-header text-2xl lg:text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
          Class Schedule Management
          </motion.h2>
          <motion.div
            className="flex flex-wrap gap-2 lg:gap-4 w-full lg:w-auto"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <motion.button
              onClick={() => setViewMode(viewMode === 'weekly' ? 'daily' : 'weekly')}
              className="flex-1 lg:flex-none px-4 lg:px-6 py-2 lg:py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 text-sm lg:text-base"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {viewMode === 'weekly' ? '📅 Daily View' : '📊 Weekly View'}
            </motion.button>
            <motion.button
              onClick={exportToPDF}
              className="flex-1 lg:flex-none px-4 lg:px-6 py-2 lg:py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-2xl hover:from-red-700 hover:to-red-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 text-sm lg:text-base"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              📄 Export PDF
            </motion.button>
            <motion.button
              onClick={() => {
                resetForm();
                setEditingRoutine(null);
                setShowAddModal(true);
              }}
              className="flex-1 lg:flex-none px-4 lg:px-6 py-2 lg:py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-2xl hover:from-green-700 hover:to-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 text-sm lg:text-base"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              ➕ Add Routine
            </motion.button>
          </motion.div>
        </div>
      </div>

      {/* Filters */}
      <div className="w-full mb-8">
        <motion.div
          className="bg-white/90 backdrop-blur-xl p-4 lg:p-8 rounded-3xl shadow-xl border border-white/20"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">🏫 Class</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm"
              >
                <option value="">All Classes</option>
                {classes.map(cls => (
                  <option key={cls._id} value={cls.level}>Class {cls.level}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">📚 Section</label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm"
              >
                <option value="">All Sections</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
                <option value="D">Section D</option>
              </select>
            </div>
            {viewMode === 'daily' && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">📅 Day</label>
                <select
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm"
                >
                  {daysOfWeek.map(day => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex items-end">
              <motion.button
                onClick={() => {
                  setSelectedClass('');
                  setSelectedSection('');
                  setSelectedDay('Monday');
                }}
                className="w-full lg:w-auto px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-2xl hover:from-gray-600 hover:to-gray-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                🧹 Clear Filters
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Conflicts Alert */}
      {conflicts.length > 0 && (
        <div className="w-full mb-8">
          <motion.div
            className="bg-red-500/10 backdrop-blur-xl border border-red-200/50 rounded-3xl p-6 shadow-xl"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
          >
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-red-500 rounded-2xl flex items-center justify-center">
                <span className="text-white text-lg">⚠️</span>
              </div>
              <h3 className="text-xl font-bold text-red-800">Schedule Conflicts Detected</h3>
            </div>
            <div className="space-y-3">
              {conflicts.map((conflict, index) => (
                <motion.div
                  key={index}
                  className="bg-red-50/80 backdrop-blur-sm border border-red-200/30 rounded-2xl p-4"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="text-sm text-red-700">
                    <strong className="text-red-800">{conflict.type === 'teacher_conflict' ? '👨‍🏫 Teacher' : '🏫 Room'} Conflict:</strong>
                    {conflict.teacher && <span className="font-medium"> {conflict.teacher}</span>}
                    {conflict.room && <span className="font-medium"> Room {conflict.room}</span>}
                    <span className="block mt-1">📅 {conflict.day} at {conflict.time}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Schedule View */}
      <div className="w-full">
        {viewMode === 'weekly' ? (
          <WeeklyScheduleView
            routines={filteredRoutines}
            selectedClass={selectedClass}
            selectedSection={selectedSection}
            classes={classes}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ) : (
          <DailyScheduleView
            routines={filteredRoutines}
            selectedDay={selectedDay}
            selectedClass={selectedClass}
            selectedSection={selectedSection}
            classes={classes}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
      </div>

      {/* Add/Edit Modal */}
      <AddEditModal
        showAddModal={showAddModal}
        setShowAddModal={setShowAddModal}
        editingRoutine={editingRoutine}
        setEditingRoutine={setEditingRoutine}
        routineForm={routineForm}
        setRoutineForm={setRoutineForm}
        handleFormChange={handleFormChange}
        handleSubmit={handleSubmit}
        resetForm={resetForm}
        classes={classes}
        getFilteredSubjects={getFilteredSubjects}
        availableTeachers={availableTeachers}
        periods={periods}
        daysOfWeek={daysOfWeek}
      />
    </motion.div>
  );
};

// Add/Edit Modal Component
const AddEditModal = ({ showAddModal, setShowAddModal, editingRoutine, setEditingRoutine, routineForm, handleFormChange, handleSubmit, resetForm, classes, getFilteredSubjects, availableTeachers, periods, daysOfWeek }) => {
  if (!showAddModal) return null;

  return (
    <motion.div
      className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ duration: 0.3 }}
      >
        <div className="p-8">
          <div className="flex justify-between items-center mb-6">
            <motion.h2
              className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              {editingRoutine ? '✏️ Edit Routine' : '➕ Add New Routine'}
            </motion.h2>
            <motion.button
              onClick={() => {
                setShowAddModal(false);
                setEditingRoutine(null);
                resetForm();
              }}
              className="text-gray-500 hover:text-gray-700 text-2xl hover:bg-gray-100 rounded-full w-10 h-10 flex items-center justify-center transition-all duration-200"
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
            >
              ✕
            </motion.button>
          </div>

          <motion.form
            onSubmit={handleSubmit}
            className="space-y-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">🏫 Class *</label>
                <select
                  value={routineForm.class}
                  onChange={(e) => handleFormChange('class', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls._id} value={cls.level}>Class {cls.level}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">📚 Section *</label>
                <select
                  value={routineForm.section}
                  onChange={(e) => handleFormChange('section', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  required
                >
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                  <option value="D">Section D</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">📅 Day of Week *</label>
                <select
                  value={routineForm.dayOfWeek}
                  onChange={(e) => handleFormChange('dayOfWeek', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  required
                >
                  {daysOfWeek.map(day => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">⏰ Period *</label>
                <select
                  value={routineForm.period}
                  onChange={(e) => handleFormChange('period', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  required
                >
                  {periods.map(period => (
                    <option key={period} value={period}>Period {period}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">📖 Subject *</label>
                <select
                  value={routineForm.subject}
                  onChange={(e) => handleFormChange('subject', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  required
                  disabled={!routineForm.class}
                >
                  <option value="">
                    {routineForm.class ? 'Select Subject' : 'Select a class first'}
                  </option>
                  {getFilteredSubjects().map(subject => (
                    <option key={subject._id} value={subject._id}>{subject.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">👨‍🏫 Teacher *</label>
                <select
                  value={routineForm.teacher}
                  onChange={(e) => handleFormChange('teacher', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  required
                  disabled={!routineForm.subject}
                >
                  <option value="">
                    {routineForm.subject ? `Select Teacher (${availableTeachers.length} available)` : 'Select subject first'}
                  </option>
                  {availableTeachers.map(teacher => (
                    <option key={teacher._id} value={teacher.user?._id || teacher._id}>{teacher.name} ({teacher.subjects?.join(', ') || 'No subjects'})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">🏢 Room *</label>
                <input
                  type="text"
                  value={routineForm.room}
                  onChange={(e) => handleFormChange('room', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  placeholder="e.g., Room 101"
                  required
                />
              </div>
            </motion.div>

            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">🕐 Start Time *</label>
                <input
                  type="time"
                  value={routineForm.startTime}
                  onChange={(e) => handleFormChange('startTime', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">🕐 End Time *</label>
                <input
                  type="time"
                  value={routineForm.endTime}
                  onChange={(e) => handleFormChange('endTime', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  required
                />
              </div>
            </motion.div>

            <motion.div
              className="flex justify-end space-x-4 pt-6 border-t border-gray-200"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <motion.button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingRoutine(null);
                  resetForm();
                }}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all duration-200 transform hover:scale-105"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Cancel
              </motion.button>
              <motion.button
                type="submit"
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="flex items-center space-x-2">
                  <span>{editingRoutine ? '✏️' : '➕'}</span>
                  <span>{editingRoutine ? 'Update Routine' : 'Create Routine'}</span>
                </span>
              </motion.button>
            </motion.div>
          </motion.form>
        </div>
      </motion.div>
    </motion.div>
  );
};

// WeeklyScheduleView Component
const WeeklyScheduleView = ({ routines, selectedClass, selectedSection, classes, onEdit, onDelete }) => {
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const periods = [1, 2, 3, 4, 5, 6];

  // Color coding for subjects
  const subjectColors = [
    'bg-blue-50 border-blue-200 text-blue-800',
    'bg-green-50 border-green-200 text-green-800',
    'bg-purple-50 border-purple-200 text-purple-800',
    'bg-yellow-50 border-yellow-200 text-yellow-800',
    'bg-pink-50 border-pink-200 text-pink-800',
    'bg-indigo-50 border-indigo-200 text-indigo-800',
    'bg-red-50 border-red-200 text-red-800',
    'bg-orange-50 border-orange-200 text-orange-800',
    'bg-teal-50 border-teal-200 text-teal-800',
    'bg-cyan-50 border-cyan-200 text-cyan-800'
  ];

  const getSubjectColor = (subjectName) => {
    let hash = 0;
    for (let i = 0; i < subjectName.length; i++) {
      hash = subjectName.charCodeAt(i) + ((hash << 5) - hash);
    }
    return subjectColors[Math.abs(hash) % subjectColors.length];
  };

  const getClassesToShow = () => {
    if (selectedClass) {
      return classes.filter(cls => cls.level === selectedClass);
    }
    return classes.slice(0, 3); // Show first 3 classes if no filter
  };

  const getRoutineForSlot = (classLevel, section, day, period) => {
    return routines.find(r =>
      r.classLevel === classLevel &&
      r.section === section &&
      r.dayOfWeek === day &&
      r.period === period
    );
  };

  return (
    <div className="space-y-6">
      {getClassesToShow().map(cls => (
        <div key={cls._id} className="bg-white p-4 lg:p-6 rounded-lg shadow overflow-hidden">
          <h3 className="text-lg lg:text-xl font-bold mb-4">Class {cls.level} - Weekly Schedule</h3>
          <div className="overflow-x-auto -mx-4 lg:mx-0">
            <div className="min-w-full px-4 lg:px-0">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-gray-300 px-4 py-3 bg-gray-50 font-semibold">Period</th>
                    <th className="border border-gray-300 px-4 py-3 bg-gray-50 font-semibold">Time</th>
                    {daysOfWeek.map(day => (
                      <th key={day} className="border border-gray-300 px-4 py-3 bg-gray-50 font-semibold">{day}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {periods.map(period => {
                    const periodTimes = {
                      1: '09:00-09:45',
                      2: '09:46-10:30',
                      3: '10:31-11:15',
                      4: '11:16-12:00',
                      5: '12:46-13:30',
                      6: '13:31-14:15'
                    };

                    return (
                      <tr key={period}>
                        <td className="border border-gray-300 px-4 py-4 text-center font-medium bg-gray-50">
                          Period {period}
                        </td>
                        <td className="border border-gray-300 px-4 py-4 text-center text-sm bg-gray-50">
                          {periodTimes[period]}
                        </td>
                        {daysOfWeek.map(day => {
                          const routine = getRoutineForSlot(cls.level, selectedSection || 'A', day, period);
                          return (
                            <td key={day} className="border border-gray-300 px-2 py-2 min-h-[120px] align-top">
                              {routine ? (
                                <div className={`p-3 rounded-lg border-2 text-sm h-full flex flex-col justify-between ${getSubjectColor(routine.subject.name)}`}>
                                  <div>
                                    <div className="font-bold text-base mb-1">{routine.subject.name}</div>
                                    <div className="text-gray-700 font-medium">{routine.teacher.name}</div>
                                    <div className="text-gray-600">Room {routine.room}</div>
                                  </div>
                                  <div className="flex space-x-2 mt-2 pt-2 border-t border-current border-opacity-20">
                                    <button
                                      onClick={() => onEdit(routine)}
                                      className="text-blue-600 hover:text-blue-800 text-sm hover:bg-blue-100 px-2 py-1 rounded transition-colors"
                                      title="Edit"
                                    >
                                      ✏️
                                    </button>
                                    <button
                                      onClick={() => onDelete(routine._id)}
                                      className="text-red-600 hover:text-red-800 text-sm hover:bg-red-100 px-2 py-1 rounded transition-colors"
                                      title="Delete"
                                    >
                                      🗑️
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="h-full flex items-center justify-center text-gray-400 text-sm bg-gray-50 rounded-lg border-2 border-gray-200 border-dashed min-h-[120px]">
                                  -
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// DailyScheduleView Component
const DailyScheduleView = ({ routines, selectedDay, selectedClass, selectedSection, classes, onEdit, onDelete }) => {
  const periods = [1, 2, 3, 4, 5, 6];

  // Color coding for subjects
  const subjectColors = [
    'bg-blue-50 border-blue-200 text-blue-800',
    'bg-green-50 border-green-200 text-green-800',
    'bg-purple-50 border-purple-200 text-purple-800',
    'bg-yellow-50 border-yellow-200 text-yellow-800',
    'bg-pink-50 border-pink-200 text-pink-800',
    'bg-indigo-50 border-indigo-200 text-indigo-800',
    'bg-red-50 border-red-200 text-red-800',
    'bg-orange-50 border-orange-200 text-orange-800',
    'bg-teal-50 border-teal-200 text-teal-800',
    'bg-cyan-50 border-cyan-200 text-cyan-800'
  ];

  const getSubjectColor = (subjectName) => {
    let hash = 0;
    for (let i = 0; i < subjectName.length; i++) {
      hash = subjectName.charCodeAt(i) + ((hash << 5) - hash);
    }
    return subjectColors[Math.abs(hash) % subjectColors.length];
  };

  const getClassesToShow = () => {
    if (selectedClass) {
      return classes.filter(cls => cls.level === selectedClass);
    }
    return classes.slice(0, 5);
  };

  const getRoutineForSlot = (classLevel, section, period) => {
    return routines.find(r =>
      r.classLevel === classLevel &&
      r.section === section &&
      r.dayOfWeek === selectedDay &&
      r.period === period
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 lg:p-6 rounded-lg shadow overflow-hidden">
        <h3 className="text-lg lg:text-xl font-bold mb-4">{selectedDay} Schedule</h3>
        <div className="overflow-x-auto -mx-4 lg:mx-0">
          <div className="min-w-full px-4 lg:px-0">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="border border-gray-300 px-4 py-3 bg-gray-50 font-semibold">Period</th>
                  <th className="border border-gray-300 px-4 py-3 bg-gray-50 font-semibold">Time</th>
                  {getClassesToShow().map(cls => (
                    <th key={cls._id} className="border border-gray-300 px-4 py-3 bg-gray-50 font-semibold">
                      Class {cls.level}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map(period => {
                  const periodTimes = {
                    1: '09:00-09:45',
                    2: '09:46-10:30',
                    3: '10:31-11:15',
                    4: '11:16-12:00',
                    5: '12:46-13:30',
                    6: '13:31-14:15'
                  };

                  return (
                    <tr key={period}>
                      <td className="border border-gray-300 px-4 py-4 text-center font-medium bg-gray-50">
                        Period {period}
                      </td>
                      <td className="border border-gray-300 px-4 py-4 text-center text-sm bg-gray-50">
                        {periodTimes[period]}
                      </td>
                      {getClassesToShow().map(cls => {
                        const routine = getRoutineForSlot(cls.level, selectedSection || 'A', period);
                        return (
                          <td key={cls._id} className="border border-gray-300 px-2 py-2 min-h-[120px] align-top">
                            {routine ? (
                              <div className={`p-3 rounded-lg border-2 text-sm h-full flex flex-col justify-between ${getSubjectColor(routine.subject.name)}`}>
                                <div>
                                  <div className="font-bold text-base mb-1">{routine.subject.name}</div>
                                  <div className="text-gray-700 font-medium">{routine.teacher.name}</div>
                                  <div className="text-gray-600">Room {routine.room}</div>
                                </div>
                                <div className="flex space-x-2 mt-2 pt-2 border-t border-current border-opacity-20">
                                  <button
                                    onClick={() => onEdit(routine)}
                                    className="text-blue-600 hover:text-blue-800 text-sm hover:bg-blue-100 px-2 py-1 rounded transition-colors"
                                    title="Edit"
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    onClick={() => onDelete(routine._id)}
                                    className="text-red-600 hover:text-red-800 text-sm hover:bg-red-100 px-2 py-1 rounded transition-colors"
                                    title="Delete"
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="h-full flex items-center justify-center text-gray-400 text-sm bg-gray-50 rounded-lg border-2 border-gray-200 border-dashed min-h-[120px]">
                                -
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};


export default ClassSchedules;