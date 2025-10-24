import { Link } from 'react-router-dom';
import { useState } from 'react';
import { motion } from 'framer-motion';


const Footer = () => {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (email) {
      setIsSubmitting(true);
      try {
        // Here you would typically send the email to your backend
        console.log('Subscribing email:', email);
        setIsSubscribed(true);
        setEmail('');
        setTimeout(() => setIsSubscribed(false), 5000);
      } catch (error) {
        console.error('Subscription failed:', error);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const quickLinks = [
    { to: '/', label: 'Home', icon: '🏠' },
    { to: '/meet-our-teachers', label: 'Teachers', icon: '👨‍🏫' },
    { to: '/news', label: 'News', icon: '📰' },
    { to: '/about', label: 'About Us', icon: 'ℹ️' },
    { to: '/contact', label: 'Contact', icon: '📞' }
  ];

  const socialLinks = [
    { icon: '📘', label: 'Facebook', href: '#' },
    { icon: '🐦', label: 'Twitter', href: '#' },
    { icon: '📷', label: 'Instagram', href: '#' },
    { icon: '💼', label: 'LinkedIn', href: '#' },
    { icon: '▶️', label: 'YouTube', href: '#' }
  ];

  return (
    <>
      {/* Newsletter Section */}
      <div className="relative bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 text-white py-20 overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse"></div>
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-60 h-60 bg-white/5 rounded-full blur-3xl animate-pulse delay-500"></div>
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <div className="text-6xl mb-6">📧</div>
            <h2 className="text-4xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
              Stay Connected with PJUFM
            </h2>
            <p className="text-xl text-blue-100 mb-10 max-w-3xl mx-auto leading-relaxed">
              Subscribe to our newsletter for the latest updates, school events, and educational insights
              delivered directly to your inbox. Never miss an important announcement!
            </p>

            <form onSubmit={handleSubscribe} className="max-w-lg mx-auto mb-12">
              <div className="flex flex-col sm:flex-row gap-4">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 px-6 py-4 rounded-2xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white focus:ring-opacity-50 text-lg shadow-xl backdrop-blur-sm bg-white/95"
                  required
                  disabled={isSubmitting}
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-8 py-4 bg-white text-blue-600 font-bold rounded-2xl hover:bg-gray-100 transition-all duration-300 transform hover:scale-105 shadow-xl hover:shadow-2xl text-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {isSubmitting ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-2"></div>
                      Subscribing...
                    </div>
                  ) : (
                    'Subscribe'
                  )}
                </button>
              </div>
              {isSubscribed && (
                <motion.p
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-6 text-green-300 font-bold text-lg bg-green-500/20 backdrop-blur-sm rounded-2xl py-3 px-6 inline-block"
                >
                  ✅ Thank you for subscribing! We'll keep you updated.
                </motion.p>
              )}
            </form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              <motion.div
                className="flex flex-col items-center p-4 bg-white/10 backdrop-blur-sm rounded-2xl"
                whileHover={{ scale: 1.05 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <span className="text-3xl mb-2">📧</span>
                <span className="font-semibold">Weekly Updates</span>
                <span className="text-sm text-blue-100 mt-1">School news & events</span>
              </motion.div>
              <motion.div
                className="flex flex-col items-center p-4 bg-white/10 backdrop-blur-sm rounded-2xl"
                whileHover={{ scale: 1.05 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <span className="text-3xl mb-2">🎓</span>
                <span className="font-semibold">Educational Insights</span>
                <span className="text-sm text-blue-100 mt-1">Learning resources</span>
              </motion.div>
              <motion.div
                className="flex flex-col items-center p-4 bg-white/10 backdrop-blur-sm rounded-2xl"
                whileHover={{ scale: 1.05 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <span className="text-3xl mb-2">📅</span>
                <span className="font-semibold">Event Notifications</span>
                <span className="text-sm text-blue-100 mt-1">Important dates</span>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>

      <footer className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
            {/* Logo and Description */}
            <motion.div
              className="lg:col-span-1"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
            >
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mr-4 shadow-lg">
                  <span className="text-white font-bold text-2xl">🎓</span>
                </div>
                <span className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  PJUFM
                </span>
              </div>
              <p className="text-gray-300 text-base leading-relaxed mb-6">
                Empowering education through innovative technology, dedicated teaching,
                and a commitment to nurturing the leaders of tomorrow.
              </p>

              {/* Social Links */}
              <div className="flex space-x-4">
                {socialLinks.map((social, index) => (
                  <motion.a
                    key={index}
                    href={social.href}
                    className="w-10 h-10 bg-gray-700 hover:bg-gradient-to-r hover:from-blue-500 hover:to-purple-500 rounded-xl flex items-center justify-center transition-all duration-300 transform hover:scale-110 shadow-lg"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    title={social.label}
                  >
                    <span className="text-lg">{social.icon}</span>
                  </motion.a>
                ))}
              </div>
            </motion.div>

            {/* Quick Links */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
            >
              <h3 className="text-xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Quick Links
              </h3>
              <ul className="space-y-4">
                {quickLinks.map((link, index) => (
                  <motion.li
                    key={index}
                    whileHover={{ x: 5 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <Link
                      to={link.to}
                      className="text-gray-300 hover:text-white transition-all duration-300 flex items-center group"
                    >
                      <span className="text-lg mr-3 group-hover:scale-110 transition-transform duration-300">
                        {link.icon}
                      </span>
                      <span className="group-hover:text-blue-400 transition-colors duration-300">
                        {link.label}
                      </span>
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </motion.div>

            {/* Services */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              viewport={{ once: true }}
            >
              <h3 className="text-xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Our Services
              </h3>
              <ul className="space-y-4">
                {[
                  { icon: '📚', label: 'Online Learning' },
                  { icon: '👨‍🏫', label: 'Expert Faculty' },
                  { icon: '🎯', label: 'Career Guidance' },
                  { icon: '🏆', label: 'Achievements' },
                  { icon: '🌟', label: 'Student Support' },
                  { icon: '📊', label: 'Progress Tracking' }
                ].map((service, index) => (
                  <motion.li
                    key={index}
                    className="text-gray-300 flex items-center group cursor-pointer"
                    whileHover={{ x: 5 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <span className="text-lg mr-3 group-hover:scale-110 transition-transform duration-300">
                      {service.icon}
                    </span>
                    <span className="group-hover:text-blue-400 transition-colors duration-300">
                      {service.label}
                    </span>
                  </motion.li>
                ))}
              </ul>
            </motion.div>

            {/* Contact Info */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              viewport={{ once: true }}
            >
              <h3 className="text-xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Contact Info
              </h3>
              <div className="space-y-4">
                <div className="flex items-start group">
                  <span className="text-2xl mr-4 mt-1 group-hover:scale-110 transition-transform duration-300">📧</span>
                  <div>
                    <p className="text-gray-300 group-hover:text-blue-400 transition-colors duration-300 font-medium">
                      info@pjufm.edu
                    </p>
                    <p className="text-sm text-gray-400">General inquiries</p>
                  </div>
                </div>
                <div className="flex items-start group">
                  <span className="text-2xl mr-4 mt-1 group-hover:scale-110 transition-transform duration-300">📞</span>
                  <div>
                    <p className="text-gray-300 group-hover:text-blue-400 transition-colors duration-300 font-medium">
                      +1 (555) 123-4567
                    </p>
                    <p className="text-sm text-gray-400">24/7 Support</p>
                  </div>
                </div>
                <div className="flex items-start group">
                  <span className="text-2xl mr-4 mt-1 group-hover:scale-110 transition-transform duration-300">📍</span>
                  <div>
                    <p className="text-gray-300 group-hover:text-blue-400 transition-colors duration-300 font-medium leading-relaxed">
                      123 Education Street<br />
                      Learning City, LC 12345
                    </p>
                    <p className="text-sm text-gray-400">United States</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Bottom Bar */}
          <motion.div
            className="border-t border-gray-700 mt-16 pt-8 flex flex-col md:flex-row justify-between items-center"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            viewport={{ once: true }}
          >
            <p className="text-gray-400 text-sm mb-4 md:mb-0">
              © {new Date().getFullYear()} PJUFM School Portal. All rights reserved.
              <span className="text-blue-400 ml-2">Made with ❤️ for education</span>
            </p>
            <div className="flex space-x-6">
              <Link
                to="/privacy"
                className="text-gray-400 hover:text-blue-400 text-sm transition-colors duration-300 hover:scale-105 transform"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                className="text-gray-400 hover:text-blue-400 text-sm transition-colors duration-300 hover:scale-105 transform"
              >
                Terms of Service
              </Link>
              <Link
                to="/cookies"
                className="text-gray-400 hover:text-blue-400 text-sm transition-colors duration-300 hover:scale-105 transform"
              >
                Cookie Policy
              </Link>
            </div>
          </motion.div>
        </div>
      </footer>
    </>
  );
};

export default Footer;