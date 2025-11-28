import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import AddEventForm from './AddEventForm';
import EditEventForm from './EditEventForm';

const EventManagement = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState('list');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [rsvps, setRsvps] = useState([]);
  const [showRsvpModal, setShowRsvpModal] = useState(false);


  // Filters
  const [typeFilter, setTypeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/events/admin', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setEvents(response.data);
    } catch (error) {
      setError('Failed to load events');
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEventRsvps = async (eventId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/rsvps/event/${eventId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setRsvps(response.data);
    } catch (err) {
      console.error('Error fetching RSVPs:', err);
    }
  };


  const handleEdit = (event) => {
    setSelectedEvent(event);
    setActiveSection('edit-event');
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event? This action cannot be undone.')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/events/${eventId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchEvents();
      alert('Event deleted successfully!');
    } catch (err) {
      alert(`Failed to delete event: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleViewRsvps = async (event) => {
    setSelectedEvent(event);
    await fetchEventRsvps(event._id);
    setShowRsvpModal(true);
  };


  const filteredEvents = events.filter(event => {
    if (typeFilter && event.type !== typeFilter) return false;
    if (statusFilter === 'active' && !event.isActive) return false;
    if (statusFilter === 'inactive' && event.isActive) return false;
    if (dateFilter) {
      const eventDate = new Date(event.date).toISOString().split('T')[0];
      if (eventDate !== dateFilter) return false;
    }
    return true;
  });

  if (loading) return <div className="text-center mt-10">Loading events...</div>;
  if (error) return <div className="text-center mt-10 text-red-500">{error}</div>;

  const renderCalendarView = () => {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();

    // Get events for current month
    const monthEvents = events.filter(event => {
      const eventDate = new Date(event.date);
      return eventDate.getMonth() === currentMonth && eventDate.getFullYear() === currentYear;
    });

    // Group events by date
    const eventsByDate = monthEvents.reduce((acc, event) => {
      const dateKey = new Date(event.date).toDateString();
      if (!acc[dateKey]) acc[dateKey] = [];
      acc[dateKey].push(event);
      return acc;
    }, {});

    // Generate calendar days
    const firstDay = new Date(currentYear, currentMonth, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const calendarDays = [];
    const current = new Date(startDate);

    for (let i = 0; i < 42; i++) { // 6 weeks
      calendarDays.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    // Color coding for event types
    const getEventTypeColor = (type) => {
      const colors = {
        meeting: 'bg-blue-100 border-blue-300 text-blue-800 hover:bg-blue-200',
        function: 'bg-green-100 border-green-300 text-green-800 hover:bg-green-200',
        event: 'bg-purple-100 border-purple-300 text-purple-800 hover:bg-purple-200',
        workshop: 'bg-orange-100 border-orange-300 text-orange-800 hover:bg-orange-200',
        seminar: 'bg-indigo-100 border-indigo-300 text-indigo-800 hover:bg-indigo-200',
        sports: 'bg-red-100 border-red-300 text-red-800 hover:bg-red-200',
        cultural: 'bg-pink-100 border-pink-300 text-pink-800 hover:bg-pink-200',
        other: 'bg-gray-100 border-gray-300 text-gray-800 hover:bg-gray-200'
      };
      return colors[type] || colors.other;
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-6"
      >
        {/* Header with Navigation */}
        <div className="flex items-center justify-between mb-6">
          <motion.button
            onClick={() => setActiveSection('list')}
            className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 transition-colors px-4 py-2 rounded-lg hover:bg-blue-50"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <span>←</span>
            <span>Back to List</span>
          </motion.button>
          <motion.h3
            className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </motion.h3>
          <div className="w-24"></div> {/* Spacer for centering */}
        </div>

        {/* Event Type Legend */}
        <motion.div
          className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h4 className="text-lg font-bold text-gray-800 mb-4">Event Types Legend</h4>
          <div className="flex flex-wrap gap-3">
            {[
              { type: 'meeting', label: 'Meeting', color: 'bg-blue-100 border-blue-300 text-blue-800' },
              { type: 'function', label: 'Function', color: 'bg-green-100 border-green-300 text-green-800' },
              { type: 'event', label: 'Event', color: 'bg-purple-100 border-purple-300 text-purple-800' },
              { type: 'workshop', label: 'Workshop', color: 'bg-orange-100 border-orange-300 text-orange-800' },
              { type: 'seminar', label: 'Seminar', color: 'bg-indigo-100 border-indigo-300 text-indigo-800' },
              { type: 'sports', label: 'Sports', color: 'bg-red-100 border-red-300 text-red-800' },
              { type: 'cultural', label: 'Cultural', color: 'bg-pink-100 border-pink-300 text-pink-800' },
              { type: 'other', label: 'Other', color: 'bg-gray-100 border-gray-300 text-gray-800' }
            ].map(({ type, label, color }) => (
              <div key={type} className="flex items-center space-x-2">
                <div className={`w-4 h-4 rounded border ${color}`}></div>
                <span className="text-sm font-medium text-gray-700">{label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Enhanced Calendar */}
        <motion.div
          className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
        >
          {/* Calendar Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-4">
            <div className="grid grid-cols-7 gap-2">
              {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
                <div key={day} className="text-center font-bold text-white py-3 text-sm">
                  {day.slice(0, 3)}
                </div>
              ))}
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="p-4">
            <div className="grid grid-cols-7 gap-3">
              {calendarDays.map((day, index) => {
                const dateKey = day.toDateString();
                const dayEvents = eventsByDate[dateKey] || [];
                const isCurrentMonth = day.getMonth() === currentMonth;
                const isToday = day.toDateString() === new Date().toDateString();

                return (
                  <motion.div
                    key={index}
                    className={`min-h-[140px] border-2 rounded-2xl p-3 transition-all duration-300 ${
                      isCurrentMonth
                        ? isToday
                          ? 'border-indigo-500 bg-gradient-to-br from-indigo-50 to-purple-50 shadow-lg'
                          : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-md'
                        : 'border-gray-100 bg-gray-50/50'
                    }`}
                    whileHover={isCurrentMonth ? { scale: 1.02 } : {}}
                    transition={{ duration: 0.2 }}
                  >
                    <div className={`text-lg font-bold mb-2 ${
                      isCurrentMonth
                        ? isToday
                          ? 'text-indigo-600'
                          : 'text-gray-900'
                        : 'text-gray-400'
                    }`}>
                      {day.getDate()}
                    </div>
                    <div className="space-y-2 flex-1">
                      {dayEvents.slice(0, 3).map((event, eventIndex) => (
                        <motion.div
                          key={event._id}
                          className={`text-xs border rounded-lg px-2 py-1.5 cursor-pointer transition-all duration-200 truncate ${getEventTypeColor(event.type)}`}
                          title={`${event.title} (${event.startTime} - ${event.endTime}) - ${event.location}`}
                          onClick={() => handleViewRsvps(event)}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: eventIndex * 0.1 }}
                          whileHover={{ scale: 1.05, y: -1 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <div className="font-medium truncate">{event.title}</div>
                          <div className="text-xs opacity-75">{event.startTime}</div>
                        </motion.div>
                      ))}
                      {dayEvents.length > 3 && (
                        <motion.div
                          className="text-xs text-gray-500 bg-gray-100 rounded px-2 py-1 text-center cursor-pointer hover:bg-gray-200 transition-colors"
                          onClick={() => {
                            // Could expand to show all events for this day
                            const dateKey = day.toDateString();
                            alert(`Events on ${day.toLocaleDateString()}:\n${eventsByDate[dateKey].map(e => `- ${e.title} (${e.startTime})`).join('\n')}`);
                          }}
                          whileHover={{ scale: 1.05 }}
                        >
                          +{dayEvents.length - 3} more events
                        </motion.div>
                      )}
                      {dayEvents.length === 0 && isCurrentMonth && (
                        <div className="text-xs text-gray-400 italic text-center py-2">
                          No events
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Enhanced Events Summary */}
        <motion.div
          className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h4 className="text-xl font-bold text-gray-800">Events This Month</h4>
            <div className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm font-medium">
              {monthEvents.length} events
            </div>
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {monthEvents.map((event, index) => (
              <motion.div
                key={event._id}
                className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-white rounded-2xl border border-gray-100 hover:border-indigo-200 hover:shadow-md transition-all duration-300"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ scale: 1.01 }}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h5 className="font-bold text-gray-800">{event.title}</h5>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEventTypeColor(event.type)}`}>
                      {event.type}
                    </span>
                    {event.isActive ? (
                      <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 font-medium">Active</span>
                    ) : (
                      <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 font-medium">Inactive</span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div className="flex items-center gap-4">
                      <span>📅 {new Date(event.date).toLocaleDateString()}</span>
                      <span>🕐 {event.startTime} - {event.endTime}</span>
                      <span>📍 {event.location}</span>
                    </div>
                    {event.capacity && <div>👥 Capacity: {event.capacity}</div>}
                  </div>
                </div>
                <div className="flex items-center gap-3 ml-4">
                  <div className="text-center">
                    <div className="text-lg font-bold text-indigo-600">{event.confirmedCount}</div>
                    <div className="text-xs text-gray-500">Confirmed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-gray-600">/{event.rsvpCount}</div>
                    <div className="text-xs text-gray-500">Total RSVPs</div>
                  </div>
                  <motion.button
                    onClick={() => handleViewRsvps(event)}
                    className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm rounded-xl hover:from-indigo-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all duration-300"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    View RSVPs
                  </motion.button>
                </div>
              </motion.div>
            ))}
            {monthEvents.length === 0 && (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">📅</div>
                <h3 className="text-lg font-bold text-gray-600 mb-2">No events this month</h3>
                <p className="text-gray-500 text-sm">Events will appear here when scheduled.</p>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Event Management</h2>
        <motion.button
          onClick={() => setActiveSection('form')}
          className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <span className="flex items-center space-x-2">
            <span>+</span>
            <span>Create Event</span>
          </span>
        </motion.button>
      </div>

      {activeSection === 'list' && (
        <>
          {/* Filters */}
          <div className="bg-white p-4 rounded-lg shadow mb-6">
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Type</label>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Types</option>
                  <option value="meeting">Meeting</option>
                  <option value="function">Function</option>
                  <option value="event">Event</option>
                  <option value="workshop">Workshop</option>
                  <option value="seminar">Seminar</option>
                  <option value="sports">Sports</option>
                  <option value="cultural">Cultural</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Date</label>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={() => { setTypeFilter(''); setStatusFilter(''); setDateFilter(''); }}
                className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
              >
                Clear Filters
              </button>
            </div>
          </div>

          {/* Events Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map(event => (
              <div key={event._id} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold mb-2">{event.title}</h3>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        event.type === 'meeting' ? 'bg-blue-100 text-blue-800' :
                        event.type === 'function' ? 'bg-green-100 text-green-800' :
                        event.type === 'event' ? 'bg-purple-100 text-purple-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {event.type}
                      </span>
                      {event.isActive ? (
                        <span className="px-2 py-1 rounded text-xs bg-green-100 text-green-800">Active</span>
                      ) : (
                        <span className="px-2 py-1 rounded text-xs bg-red-100 text-red-800">Inactive</span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>📅 {new Date(event.date).toLocaleDateString()}</p>
                      <p>🕐 {event.startTime} - {event.endTime}</p>
                      <p>📍 {event.location}</p>
                      {event.capacity && <p>👥 Capacity: {event.capacity}</p>}
                      <p>✅ RSVPs: {event.confirmedCount}/{event.rsvpCount}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  <button
                    onClick={() => handleViewRsvps(event)}
                    className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
                  >
                    View RSVPs ({event.rsvpCount})
                  </button>
                  <button
                    onClick={() => handleEdit(event)}
                    className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(event._id)}
                    className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Calendar View Toggle */}
          <div className="mt-6 text-center">
            <button
              onClick={() => setActiveSection('calendar')}
              className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition duration-200"
            >
              📅 View Calendar
            </button>
          </div>

          {filteredEvents.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
              <div className="text-5xl mb-4">📅</div>
              <h3 className="text-xl font-bold text-gray-600 mb-2">No events found</h3>
              <p className="text-gray-500 text-sm mb-4">
                {events.length === 0 ? 'Create your first event to get started.' : 'Try adjusting your filters.'}
              </p>
              <motion.button
                onClick={() => setActiveSection('form')}
                className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Create First Event
              </motion.button>
            </div>
          )}
        </>
      )}

      {activeSection === 'calendar' && renderCalendarView()}

      {activeSection === 'form' && <AddEventForm onBack={() => setActiveSection('list')} onSuccess={() => setActiveSection('list')} />}
      {activeSection === 'edit-event' && <EditEventForm event={selectedEvent} onBack={() => setActiveSection('list')} onSuccess={() => setActiveSection('list')} />}

      {/* RSVP Modal */}
      {showRsvpModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">RSVPs for {selectedEvent.title}</h3>
              <button
                onClick={() => setShowRsvpModal(false)}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              {rsvps.map(rsvp => (
                <div key={rsvp._id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{rsvp.user.name}</h4>
                      <p className="text-sm text-gray-600">{rsvp.user.email} • {rsvp.user.role}</p>
                      <p className="text-sm text-gray-500">
                        Status: <span className={`font-medium ${
                          rsvp.status === 'confirmed' ? 'text-green-600' :
                          rsvp.status === 'declined' ? 'text-red-600' :
                          rsvp.status === 'maybe' ? 'text-yellow-600' :
                          'text-gray-600'
                        }`}>{rsvp.status}</span>
                      </p>
                      {rsvp.numberOfAttendees > 1 && (
                        <p className="text-sm text-gray-600">Attendees: {rsvp.numberOfAttendees}</p>
                      )}
                      {rsvp.specialRequests && (
                        <p className="text-sm text-gray-600">Requests: {rsvp.specialRequests}</p>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(rsvp.respondedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}

              {rsvps.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No RSVPs yet for this event.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventManagement;