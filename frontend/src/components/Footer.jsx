import { Link } from 'react-router-dom';
import { useState } from 'react';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      // Here you would typically send the email to your backend
      console.log('Subscribing email:', email);
      setIsSubscribed(true);
      setEmail('');
      setTimeout(() => setIsSubscribed(false), 3000);
    }
  };

  return (
    <>
      {/* Newsletter Section */}
      <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-bold mb-4">
            Stay Connected with PJUFM
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Subscribe to our newsletter for the latest updates, school events, and educational insights delivered directly to your inbox.
          </p>

          <form onSubmit={handleSubscribe} className="max-w-md mx-auto">
            <div className="flex flex-col sm:flex-row gap-4">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 px-6 py-4 rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white focus:ring-opacity-50 text-lg"
                required
              />
              <button
                type="submit"
                className="px-8 py-4 bg-white text-blue-600 font-semibold rounded-full hover:bg-gray-100 transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl text-lg"
              >
                Subscribe
              </button>
            </div>
            {isSubscribed && (
              <p className="mt-4 text-green-300 font-medium">
                ✅ Thank you for subscribing! We'll keep you updated.
              </p>
            )}
          </form>

          <div className="mt-8 flex justify-center space-x-6">
            <div className="flex items-center text-blue-100">
              <span className="text-2xl mr-2">📧</span>
              <span>Weekly Updates</span>
            </div>
            <div className="flex items-center text-blue-100">
              <span className="text-2xl mr-2">🎓</span>
              <span>Educational Insights</span>
            </div>
            <div className="flex items-center text-blue-100">
              <span className="text-2xl mr-2">📅</span>
              <span>Event Notifications</span>
            </div>
          </div>
        </div>
      </div>

      <footer className="bg-gray-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Logo and Description */}
          <div className="flex flex-col">
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
                <span className="text-white font-bold text-xl">🎓</span>
              </div>
              <span className="text-xl font-bold">School Portal</span>
            </div>
            <p className="text-gray-300 text-sm">
              Empowering education through innovative technology and dedicated teaching.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-gray-300 hover:text-white transition duration-200">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/meet-our-teachers" className="text-gray-300 hover:text-white transition duration-200">
                  Teachers
                </Link>
              </li>
              <li>
                <Link to="/news" className="text-gray-300 hover:text-white transition duration-200">
                  News
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-gray-300 hover:text-white transition duration-200">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-300 hover:text-white transition duration-200">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Contact Info</h3>
            <div className="space-y-2 text-gray-300 text-sm">
              <p>📧 info@schoolportal.com</p>
              <p>📞 +1 (555) 123-4567</p>
              <p>📍 123 Education St, Learning City</p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-700 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-300 text-sm">
            © {new Date().getFullYear()} School Portal. All rights reserved.
          </p>
          <div className="flex space-x-4 mt-4 md:mt-0">
            <Link to="/privacy" className="text-gray-300 hover:text-white text-sm transition duration-200">
              Privacy Policy
            </Link>
            <Link to="/terms" className="text-gray-300 hover:text-white text-sm transition duration-200">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
    </>
  );
};

export default Footer;