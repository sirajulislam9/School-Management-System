const Donate = () => {
  return (
    <div className="min-h-screen bg-gray-100">
      {/* Hero Section */}
      <div className="bg-red-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">Support Our School</h1>
            <p className="text-xl text-red-100 max-w-2xl mx-auto">
              Your generosity helps us provide the best education and resources for our students.
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Donation Information */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Why Donate?</h2>

            <div className="space-y-6">
              <div className="flex items-start">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                  <span className="text-xl">📚</span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Educational Resources</h3>
                  <p className="text-gray-600">Help us provide textbooks, computers, and learning materials for students in need.</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
                  <span className="text-xl">🏫</span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Facility Improvements</h3>
                  <p className="text-gray-600">Support maintenance and upgrades to our classrooms and school facilities.</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
                  <span className="text-xl">🎨</span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Extracurricular Activities</h3>
                  <p className="text-gray-600">Fund sports, arts, and other programs that enrich student life.</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mr-4">
                  <span className="text-xl">🤝</span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Scholarships</h3>
                  <p className="text-gray-600">Help deserving students access quality education through financial aid.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Donation Form */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Make a Donation</h2>

            <div className="mb-6">
              <p className="text-gray-600 mb-4">Choose an amount or enter a custom amount:</p>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition duration-200">$25</button>
                <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition duration-200">$50</button>
                <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition duration-200">$100</button>
                <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition duration-200">$250</button>
              </div>
              <input
                type="number"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Custom amount"
              />
            </div>

            <form className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="your.email@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone (Optional)</label>
                <input
                  type="tel"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="Your phone number"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Message (Optional)</label>
                <textarea
                  rows="3"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="Any message or dedication..."
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200"
              >
                💝 Donate Now
              </button>
            </form>

            <p className="text-sm text-gray-500 mt-4 text-center">
              Your donation is tax-deductible. Payment processing coming soon.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Donate;