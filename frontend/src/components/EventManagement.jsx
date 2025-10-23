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

    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setActiveSection('list')}
            className="text-blue-600 hover:text-blue-800"
          >
            ← Back to List
          </button>
          <h3 className="text-2xl font-bold">
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h3>
          <div></div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          {/* Calendar Header */}
          <div className="grid grid-cols-7 gap-2 mb-4">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center font-semibold text-gray-600 py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((day, index) => {
              const dateKey = day.toDateString();
              const dayEvents = eventsByDate[dateKey] || [];
              const isCurrentMonth = day.getMonth() === currentMonth;
              const isToday = day.toDateString() === new Date().toDateString();

              return (
                <div
                  key={index}
                  className={`min-h-[100px] border rounded-lg p-2 ${
                    isCurrentMonth ? 'bg-white' : 'bg-gray-50'
                  } ${isToday ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
                >
                  <div className={`text-sm font-medium mb-1 ${
                    isCurrentMonth ? 'text-gray-900' : 'text-gray-400'
                  } ${isToday ? 'text-blue-600' : ''}`}>
                    {day.getDate()}
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 2).map(event => (
                      <div
                        key={event._id}
                        className="text-xs bg-blue-100 text-blue-800 rounded px-1 py-0.5 truncate cursor-pointer hover:bg-blue-200"
                        title={event.title}
                        onClick={() => handleViewRsvps(event)}
                      >
                        {event.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-xs text-gray-500">
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Events Summary */}
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <h4 className="text-lg font-semibold mb-4">Events This Month ({monthEvents.length})</h4>
          <div className="space-y-2">
            {monthEvents.map(event => (
              <div key={event._id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <div>
                  <h5 className="font-medium">{event.title}</h5>
                  <p className="text-sm text-gray-600">
                    {new Date(event.date).toLocaleDateString()} • {event.startTime} - {event.endTime}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">
                    RSVPs: {event.confirmedCount}/{event.rsvpCount}
                  </span>
                  <button
                    onClick={() => handleViewRsvps(event)}
                    className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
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