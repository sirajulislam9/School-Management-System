import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { motion } from 'framer-motion';

const VirtualTour = () => {
  const [currentRoom, setCurrentRoom] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const rooms = [
    {
      id: 'entrance',
      name: 'Main Entrance',
      description: 'Welcome to our grand entrance hall, featuring modern architecture and welcoming atmosphere.',
      image: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=2832&auto=format&fit=crop',
      hotspots: [
        { x: 30, y: 40, label: 'Reception Desk', description: '24/7 student support available' },
        { x: 70, y: 35, label: 'Student Lounge', description: 'Comfortable space for relaxation and study' }
      ]
    },
    {
      id: 'classroom',
      name: 'Smart Classroom',
      description: 'Experience our cutting-edge classrooms equipped with interactive whiteboards and AI-powered learning tools.',
      image: 'https://images.unsplash.com/photo-1588072432836-e10032774350?q=80&w=2832&auto=format&fit=crop',
      hotspots: [
        { x: 25, y: 45, label: 'Interactive Whiteboard', description: '4K touchscreen with collaborative features' },
        { x: 75, y: 40, label: 'Student Stations', description: 'Individual learning pods with tablets' }
      ]
    },
    {
      id: 'library',
      name: 'Digital Library',
      description: 'Our vast digital library with millions of resources accessible from anywhere, anytime.',
      image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?q=80&w=2832&auto=format&fit=crop',
      hotspots: [
        { x: 40, y: 30, label: 'VR Study Pods', description: 'Immersive learning environments' },
        { x: 80, y: 50, label: 'AI Research Assistant', description: 'Get instant help with your studies' }
      ]
    },
    {
      id: 'lab',
      name: 'Science Laboratory',
      description: 'State-of-the-art laboratories for hands-on learning and scientific discovery.',
      image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?q=80&w=2832&auto=format&fit=crop',
      hotspots: [
        { x: 20, y: 35, label: 'Robotics Station', description: 'Build and program robots' },
        { x: 65, y: 45, label: '3D Printer', description: 'Create prototypes and models' }
      ]
    },
    {
      id: 'sports',
      name: 'Sports Complex',
      description: 'World-class facilities for physical education and competitive sports.',
      image: 'https://images.unsplash.com/photo-1574623452334-1e0ac2b3ccb4?q=80&w=2832&auto=format&fit=crop',
      hotspots: [
        { x: 35, y: 40, label: 'Smart Gym', description: 'AI-powered fitness tracking' },
        { x: 75, y: 35, label: 'Swimming Pool', description: 'Olympic-sized with underwater cameras' }
      ]
    }
  ];

  const nextRoom = () => {
    setCurrentRoom((prev) => (prev + 1) % rooms.length);
  };

  const prevRoom = () => {
    setCurrentRoom((prev) => (prev - 1 + rooms.length) % rooms.length);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div className={`relative ${isFullscreen ? 'fixed inset-0 z-50 bg-black' : 'w-full h-96'} rounded-2xl overflow-hidden shadow-2xl`}>
      {/* Navigation Controls */}
      <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-center">
        <div className="flex space-x-2">
          <button
            onClick={prevRoom}
            className="bg-black/50 backdrop-blur-sm text-white p-3 rounded-full hover:bg-black/70 transition-all duration-300"
          >
            ←
          </button>
          <button
            onClick={nextRoom}
            className="bg-black/50 backdrop-blur-sm text-white p-3 rounded-full hover:bg-black/70 transition-all duration-300"
          >
            →
          </button>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={toggleFullscreen}
            className="bg-black/50 backdrop-blur-sm text-white p-3 rounded-full hover:bg-black/70 transition-all duration-300"
          >
            {isFullscreen ? '⛶' : '⛶'}
          </button>
        </div>
      </div>

      {/* Room Image */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentRoom}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.5 }}
          className="relative w-full h-full"
        >
          <img
            src={rooms[currentRoom].image}
            alt={rooms[currentRoom].name}
            className="w-full h-full object-cover"
          />

          {/* Hotspots */}
          {rooms[currentRoom].hotspots.map((hotspot, index) => (
            <div
              key={index}
              className="absolute w-6 h-6 bg-blue-500 rounded-full cursor-pointer flex items-center justify-center text-white text-xs font-bold shadow-lg hover:bg-blue-600 transition-colors duration-300"
              style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
              title={hotspot.label}
            >
              +
            </div>
          ))}
        </motion.div>
      </AnimatePresence>

      {/* Room Info Overlay */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
        <motion.div
          key={`info-${currentRoom}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h3 className="text-white text-2xl font-bold mb-2">{rooms[currentRoom].name}</h3>
          <p className="text-white/90 text-sm leading-relaxed">{rooms[currentRoom].description}</p>

          {/* Room Indicators */}
          <div className="flex space-x-2 mt-4">
            {rooms.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentRoom(index)}
                className={`w-3 h-3 rounded-full transition-all duration-300 ${
                  index === currentRoom ? 'bg-white' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        </motion.div>
      </div>

      {/* Mini Map */}
      <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm rounded-lg p-3">
        <div className="text-white text-xs font-medium mb-2">Campus Map</div>
        <div className="grid grid-cols-3 gap-1">
          {rooms.map((room, index) => (
            <button
              key={index}
              onClick={() => setCurrentRoom(index)}
              className={`w-8 h-8 rounded text-xs font-bold transition-all duration-300 ${
                index === currentRoom
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/20 text-white/70 hover:bg-white/40'
              }`}
              title={room.name}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VirtualTour;