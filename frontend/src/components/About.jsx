import { useState, useEffect } from 'react';
import { useScroll, useTransform } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';

gsap.registerPlugin(ScrollTrigger);

const About = () => {
  const [activeTab, setActiveTab] = useState('mission');
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '50%']);

  useEffect(() => {
    // GSAP animations
    gsap.from('.hero-content', {
      opacity: 0,
      y: 50,
      duration: 1,
      ease: 'power2.out'
    });

    gsap.from('.stats-counter', {
      opacity: 0,
      y: 30,
      duration: 0.8,
      stagger: 0.2,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: '.stats-counter',
        start: 'top 80%',
        end: 'bottom 20%',
        toggleActions: 'play none none reverse'
      }
    });

    gsap.from('.feature-card', {
      opacity: 0,
      y: 50,
      duration: 0.8,
      stagger: 0.2,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: '.feature-card',
        start: 'top 80%',
        end: 'bottom 20%',
        toggleActions: 'play none none reverse'
      }
    });
  }, []);

  useEffect(() => {
    if (activeTab === 'history') {
      // Delay to ensure DOM is updated
      setTimeout(() => {
        gsap.from('.timeline-item', {
          opacity: 0,
          x: -50,
          duration: 0.8,
          stagger: 0.3,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.timeline-item',
            start: 'top 80%',
            end: 'bottom 20%',
            toggleActions: 'play none none reverse'
          }
        });
      }, 100);
    }
  }, [activeTab]);

  const stats = [
    { number: '500+', label: 'Students', icon: '👨‍🎓' },
    { number: '50+', label: 'Expert Teachers', icon: '👨‍🏫' },
    { number: '25+', label: 'Years Experience', icon: '🏆' },
    { number: '98%', label: 'Success Rate', icon: '📈' }
  ];

  const features = [
    {
      icon: '🎓',
      title: 'Academic Excellence',
      description: 'Rigorous curriculum designed to challenge and inspire students with cutting-edge educational methodologies.',
      gradient: 'from-blue-500 to-cyan-500'
    },
    {
      icon: '🤝',
      title: 'Community',
      description: 'Strong partnerships between students, teachers, and parents fostering a supportive learning environment.',
      gradient: 'from-green-500 to-emerald-500'
    },
    {
      icon: '🌟',
      title: 'Innovation',
      description: 'Modern teaching methods and technology integration preparing students for the digital future.',
      gradient: 'from-purple-500 to-pink-500'
    },
    {
      icon: '🎯',
      title: 'Personalized Learning',
      description: 'AI-powered adaptive learning systems that cater to individual student needs and learning styles.',
      gradient: 'from-orange-500 to-red-500'
    },
    {
      icon: '🌍',
      title: 'Global Perspective',
      description: 'International exchange programs and multicultural education for global citizenship.',
      gradient: 'from-indigo-500 to-purple-500'
    },
    {
      icon: '💡',
      title: 'Research & Innovation',
      description: 'Student-led research projects and innovation labs fostering creativity and critical thinking.',
      gradient: 'from-teal-500 to-blue-500'
    }
  ];

  const timeline = [
    { year: '1998', title: 'Foundation', description: 'School established with vision for excellence' },
    { year: '2005', title: 'Digital Transformation', description: 'Introduced computer labs and digital learning' },
    { year: '2012', title: 'International Recognition', description: 'Achieved international accreditation' },
    { year: '2018', title: 'Innovation Center', description: 'Launched state-of-the-art innovation and research center' },
    { year: '2023', title: 'AI Integration', description: 'Implemented AI-powered personalized learning systems' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 overflow-hidden">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          style={{ y }}
          className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl"
        />
        <motion.div
          style={{ y: useTransform(scrollYProgress, [0, 1], ['0%', '30%']) }}
          className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-green-400/20 to-teal-400/20 rounded-full blur-3xl"
        />
        <motion.div
          style={{ y: useTransform(scrollYProgress, [0, 1], ['0%', '70%']) }}
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-pink-400/10 rounded-full blur-3xl"
        />
      </div>

      {/* Hero Section */}
      <motion.div
        className="relative min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <div className="hero-content text-center max-w-4xl mx-auto relative z-10">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.8, type: 'spring', stiffness: 100 }}
            className="mb-8"
          >
            <div className="text-8xl mb-6">🎓</div>
          </motion.div>

          <motion.h1
            className="text-6xl md:text-7xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-6 leading-tight"
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            About Our School
          </motion.h1>

          <motion.p
            className="text-xl md:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.8 }}
          >
            Dedicated to excellence in education, nurturing the leaders of tomorrow through innovative teaching,
            cutting-edge technology, and a commitment to holistic development.
          </motion.p>

          <motion.div
            className="flex flex-col sm:flex-row gap-4 justify-center"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.8 }}
          >
            <button className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-full hover:from-blue-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 shadow-xl hover:shadow-2xl">
              Explore Our Campus
            </button>
            <button className="px-8 py-4 border-2 border-blue-600 text-blue-600 font-semibold rounded-full hover:bg-blue-600 hover:text-white transition-all duration-300 transform hover:scale-105">
              Meet Our Faculty
            </button>
          </motion.div>
        </div>
      </motion.div>

      {/* Stats Section */}
      <div className="relative z-10 -mt-32 mb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                className="stats-counter bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl p-8 text-center border border-white/20 hover:shadow-3xl transition-all duration-500 transform hover:-translate-y-2"
                whileHover={{ scale: 1.05 }}
              >
                <div className="text-4xl mb-4">{stat.icon}</div>
                <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600 font-medium">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Content Tabs */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-20">
        <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden">
          {/* Tab Navigation */}
          <div className="flex border-b border-gray-200">
            {[
              { id: 'mission', label: 'Our Mission & Vision', icon: '🎯' },
              { id: 'values', label: 'Core Values', icon: '💎' },
              { id: 'history', label: 'Our History', icon: '📚' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 px-6 py-6 text-center font-semibold transition-all duration-300 ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <span className="text-2xl mr-3">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-12">
            {activeTab === 'mission' && (
              <div className="text-center max-w-4xl mx-auto">
                <h2 className="text-4xl font-bold text-gray-800 mb-8">Our Mission & Vision</h2>
                <div className="grid md:grid-cols-2 gap-12">
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-8 rounded-2xl">
                    <div className="text-6xl mb-6">🎯</div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-4">Mission</h3>
                    <p className="text-gray-600 leading-relaxed">
                      To provide a comprehensive education that fosters intellectual growth, character development,
                      and lifelong learning skills. We strive to create an environment where every student can
                      reach their full potential through innovative teaching methods and personalized attention.
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-8 rounded-2xl">
                    <div className="text-6xl mb-6">🚀</div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-4">Vision</h3>
                    <p className="text-gray-600 leading-relaxed">
                      To be a leading educational institution that inspires students to become innovative thinkers,
                      compassionate leaders, and responsible global citizens who contribute positively to society
                      and drive meaningful change in the world.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'values' && (
              <div>
                <h2 className="text-4xl font-bold text-gray-800 mb-12 text-center">Our Core Values</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {[
                    { icon: '🤝', title: 'Integrity', desc: 'Honesty, transparency, and ethical behavior in all our actions' },
                    { icon: '🌟', title: 'Excellence', desc: 'Striving for the highest standards in education and achievement' },
                    { icon: '❤️', title: 'Compassion', desc: 'Caring for others and fostering empathy and understanding' },
                    { icon: '🔄', title: 'Innovation', desc: 'Embracing new ideas and creative approaches to learning' },
                    { icon: '🌍', title: 'Diversity', desc: 'Celebrating differences and promoting inclusivity' },
                    { icon: '🤲', title: 'Collaboration', desc: 'Working together to achieve common goals' }
                  ].map((value, index) => (
                    <motion.div
                      key={index}
                      className="bg-gradient-to-br from-white to-gray-50 p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 text-center"
                      whileHover={{ scale: 1.05, y: -5 }}
                    >
                      <div className="text-5xl mb-4">{value.icon}</div>
                      <h3 className="text-xl font-bold text-gray-800 mb-3">{value.title}</h3>
                      <p className="text-gray-600">{value.desc}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div>
                <h2 className="text-4xl font-bold text-gray-800 mb-12 text-center">Our Journey</h2>
                <div className="relative">
                  <div className="absolute left-1/2 transform -translate-x-1/2 w-1 h-full bg-gradient-to-b from-blue-600 to-purple-600 rounded-full"></div>
                  {timeline.map((item, index) => (
                    <motion.div
                      key={index}
                      className={`timeline-item flex items-center mb-12 ${index % 2 === 0 ? 'justify-start' : 'justify-end'}`}
                    >
                      <div className={`w-1/2 ${index % 2 === 0 ? 'pr-8 text-right' : 'pl-8 text-left'}`}>
                        <div className="bg-white/90 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-white/20">
                          <div className="text-2xl font-bold text-blue-600 mb-2">{item.year}</div>
                          <h3 className="text-xl font-bold text-gray-800 mb-3">{item.title}</h3>
                          <p className="text-gray-600">{item.description}</p>
                        </div>
                      </div>
                      <div className="absolute left-1/2 transform -translate-x-1/2 w-4 h-4 bg-blue-600 rounded-full border-4 border-white shadow-lg"></div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-20">
        <div className="text-center mb-16">
          <h2 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
            Why Choose Us
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Discover what makes our educational institution stand out from the rest
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              className="feature-card bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl p-8 border border-white/20 hover:shadow-3xl transition-all duration-500 transform hover:-translate-y-2 group"
              whileHover={{ scale: 1.02 }}
            >
              <div className={`w-16 h-16 bg-gradient-to-r ${feature.gradient} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                <span className="text-2xl text-white">{feature.icon}</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-4">{feature.title}</h3>
              <p className="text-gray-600 leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Call to Action */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-20">
        <motion.div
          className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 rounded-3xl p-12 text-center text-white shadow-2xl"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl font-bold mb-6">Ready to Join Our Community?</h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Experience world-class education that prepares your child for a bright and successful future.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="px-8 py-4 bg-white text-blue-600 font-semibold rounded-full hover:bg-gray-100 transition-all duration-300 transform hover:scale-105 shadow-xl">
              Schedule a Visit
            </button>
            <button className="px-8 py-4 border-2 border-white text-white font-semibold rounded-full hover:bg-white hover:text-blue-600 transition-all duration-300 transform hover:scale-105">
              Download Brochure
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default About;