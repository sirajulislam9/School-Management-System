import { useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import { motion } from 'framer-motion';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

const TestimonialsCarousel = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  const testimonials = [
    {
      id: 1,
      name: 'Sarah Johnson',
      role: 'Grade 12 Student',
      image: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?q=80&w=1887&auto=format&fit=crop',
      quote: 'PJUFM transformed my learning experience completely. The AI-powered study assistant helped me understand complex math concepts that I struggled with for years. Now I\'m confident and excited about my future!',
      rating: 5,
      achievement: 'Valedictorian 2023'
    },
    {
      id: 2,
      name: 'Michael Chen',
      role: 'Grade 10 Student',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=1887&auto=format&fit=crop',
      quote: 'The gamified learning platform made studying fun! I actually look forward to my homework now. The virtual reality labs let me explore scientific concepts in ways I never imagined possible.',
      rating: 5,
      achievement: 'Science Fair Winner'
    },
    {
      id: 3,
      name: 'Emily Rodriguez',
      role: 'Grade 11 Student',
      image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=1887&auto=format&fit=crop',
      quote: 'The personalized learning paths adapted to my pace and learning style. I went from failing math to getting A+s. The teachers are amazing and the facilities are world-class.',
      rating: 5,
      achievement: 'Honor Roll Student'
    },
    {
      id: 4,
      name: 'David Kim',
      role: 'Grade 9 Student',
      image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=1887&auto=format&fit=crop',
      quote: 'The robotics club and 3D printing lab sparked my passion for engineering. I\'ve already built my first robot and won a regional competition. PJUFM doesn\'t just teach - it inspires!',
      rating: 5,
      achievement: 'Robotics Champion'
    },
    {
      id: 5,
      name: 'Lisa Thompson',
      role: 'Parent',
      image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=1887&auto=format&fit=crop',
      quote: 'As a parent, I\'m amazed by how engaged my daughter is with learning. The real-time progress reports and parent-teacher communication platform keep me involved in her education journey.',
      rating: 5,
      achievement: 'Proud Parent'
    },
    {
      id: 6,
      name: 'James Wilson',
      role: 'Grade 8 Student',
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=1887&auto=format&fit=crop',
      quote: 'The sports facilities are incredible! From the smart gym that tracks my workouts to the Olympic pool, I\'ve never felt more motivated to stay active. Learning here is holistic and fun.',
      rating: 5,
      achievement: 'Athletics Captain'
    }
  ];

  const renderStars = (rating) => {
    return [...Array(5)].map((_, i) => (
      <span
        key={i}
        className={`text-2xl ${i < rating ? 'text-yellow-400' : 'text-gray-300'}`}
      >
        ★
      </span>
    ));
  };

  return (
    <div className="w-full max-w-6xl mx-auto">
      <Swiper
        modules={[Navigation, Pagination, Autoplay]}
        spaceBetween={30}
        slidesPerView={1}
        navigation
        pagination={{ clickable: true }}
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        loop={true}
        onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
        breakpoints={{
          640: {
            slidesPerView: 2,
            spaceBetween: 20,
          },
          1024: {
            slidesPerView: 3,
            spaceBetween: 30,
          },
        }}
        className="testimonials-swiper"
      >
        {testimonials.map((testimonial, index) => (
          <SwiperSlide key={testimonial.id}>
            <motion.div
              className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl p-8 border border-white/20 h-full"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
            >
              {/* Profile */}
              <div className="flex items-center mb-6">
                <div className="relative">
                  <img
                    src={testimonial.image}
                    alt={testimonial.name}
                    className="w-16 h-16 rounded-full object-cover border-4 border-gradient-to-r from-blue-500 to-purple-500"
                  />
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
                    <span className="text-white text-xs">✓</span>
                  </div>
                </div>
                <div className="ml-4">
                  <h4 className="font-bold text-gray-800 text-lg">{testimonial.name}</h4>
                  <p className="text-blue-600 font-medium">{testimonial.role}</p>
                  <div className="flex items-center mt-1">
                    {renderStars(testimonial.rating)}
                  </div>
                </div>
              </div>

              {/* Quote */}
              <blockquote className="text-gray-700 leading-relaxed mb-6 italic">
                "{testimonial.quote}"
              </blockquote>

              {/* Achievement Badge */}
              <div className="flex items-center justify-between">
                <span className="inline-block bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-2 rounded-full text-sm font-semibold">
                  🏆 {testimonial.achievement}
                </span>
                <div className="flex text-yellow-400">
                  {renderStars(5)}
                </div>
              </div>
            </motion.div>
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Custom Navigation Dots */}
      <div className="flex justify-center mt-8 space-x-2">
        {testimonials.map((_, index) => (
          <button
            key={index}
            className={`w-3 h-3 rounded-full transition-all duration-300 ${
              index === activeIndex % testimonials.length
                ? 'bg-blue-600 scale-125'
                : 'bg-gray-300 hover:bg-gray-400'
            }`}
            onClick={() => {
              // This would need to be implemented with swiper instance
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default TestimonialsCarousel;