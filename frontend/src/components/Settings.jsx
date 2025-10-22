import { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContextValue';

const Settings = () => {
  const { user, profileImage, updateProfileImage } = useContext(AuthContext);
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    address: ''
  });
  const [imagePreview, setImagePreview] = useState(profileImage || null);
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [message, setMessage] = useState('');

  // Load current profile data
  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found, skipping profile load');
        setProfileLoading(false);
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/auth/profile', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const userData = await response.json();
          setProfileData({
            name: userData.name || '',
            email: userData.email || '',
            phone: userData.phone || '',
            address: userData.address || ''
          });

          if (userData.profileImage) {
            setImagePreview(userData.profileImage);
            updateProfileImage(userData.profileImage);
          }
        } else {
          console.error('Failed to load profile:', response.status, response.statusText);
          setMessage('Failed to load profile data. Please try logging in again.');
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
        setMessage('Failed to load profile data. Please check your connection.');
      } finally {
        setProfileLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        updateProfileImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const token = localStorage.getItem('token');
    if (!token) {
      setMessage('You must be logged in to update your profile.');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: profileData.name,
          phone: profileData.phone,
          address: profileData.address,
          profileImage: imagePreview
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update profile');
      }

      // Update the context with the new profile data
      if (imagePreview) {
        updateProfileImage(imagePreview);
      }

      setMessage('Profile updated successfully!');
    } catch (error) {
      console.error('Profile update error:', error);
      setMessage(`Failed to update profile: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (profileLoading) {
    return (
      <div className="p-6">
        <div className="text-center">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="relative z-10">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <span className="text-3xl">⚙️</span>
            </div>
            <div>
              <h2 className="text-4xl font-bold mb-2">Account Settings</h2>
              <p className="text-indigo-100 text-lg">Manage your profile and preferences</p>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mt-6">
            <p className="text-white/90 italic text-lg font-medium">
              "The best way to predict the future is to create it."
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl">
        {/* Profile Image Section */}
        <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20 mb-8">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center">
              <span className="text-white text-lg">📸</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-800">Profile Picture</h3>
          </div>
          <div className="flex items-center space-x-8">
            <div className="relative">
              <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center overflow-hidden shadow-xl ring-4 ring-white/50">
                {imagePreview ? (
                  <img src={imagePreview} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-4xl text-white">👨‍🏫</span>
                )}
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full border-4 border-white shadow-lg"></div>
            </div>
            <div className="flex-1">
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-6 rounded-2xl border border-indigo-100">
                <label className="block text-sm font-bold text-indigo-800 mb-3">
                  Update Profile Picture
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="block w-full text-sm text-indigo-600 file:mr-4 file:py-3 file:px-6 file:rounded-2xl file:border-0 file:text-sm file:font-bold file:bg-gradient-to-r file:from-indigo-500 file:to-purple-500 file:text-white hover:file:from-indigo-600 hover:file:to-purple-600 file:transition-all file:duration-300 file:shadow-lg file:transform file:hover:scale-105"
                />
                <p className="text-sm text-indigo-600 mt-3 font-medium">JPG, PNG or GIF. Max size 2MB. Recommended: Square images for best results.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Information Form */}
        <form onSubmit={handleSubmit} className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
              <span className="text-white text-lg">👤</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-800">Personal Information</h3>
          </div>

          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                <label htmlFor="name" className="block text-sm font-bold text-blue-800 mb-3">
                  Full Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={profileData.name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                  required
                  placeholder="Enter your full name"
                />
                <p className="text-xs text-blue-600 mt-2 font-medium">This is how you'll appear to students and colleagues</p>
              </div>

              <div className="bg-gradient-to-br from-gray-50 to-slate-50 p-6 rounded-2xl border border-gray-100">
                <label htmlFor="email" className="block text-sm font-bold text-gray-800 mb-3">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={profileData.email}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                  required
                  disabled
                />
                <p className="text-xs text-gray-600 mt-2 font-medium">Email cannot be changed after account creation</p>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
                <label htmlFor="phone" className="block text-sm font-bold text-green-800 mb-3">
                  Phone Number
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={profileData.phone}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white border border-green-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                  placeholder="+1 (555) 123-4567"
                />
                <p className="text-xs text-green-600 mt-2 font-medium">For emergency contact and notifications</p>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-2xl border border-purple-100">
                <label htmlFor="address" className="block text-sm font-bold text-purple-800 mb-3">
                  Address
                </label>
                <input
                  type="text"
                  id="address"
                  name="address"
                  value={profileData.address}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-gray-800 font-medium"
                  placeholder="123 Main St, City, State"
                />
                <p className="text-xs text-purple-600 mt-2 font-medium">Your residential or work address</p>
              </div>
            </div>

            {/* Account Information Section */}
            <div className="bg-gradient-to-r from-slate-50 to-gray-50 p-6 rounded-2xl border border-slate-100">
              <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <span className="w-8 h-8 bg-gradient-to-br from-slate-500 to-gray-500 rounded-lg flex items-center justify-center mr-3">
                  <span className="text-white text-sm">ℹ️</span>
                </span>
                Account Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <div className="text-sm text-slate-600 font-medium">Role</div>
                  <div className="text-lg font-bold text-slate-800">{user?.role || 'Teacher'}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <div className="text-sm text-slate-600 font-medium">Account Status</div>
                  <div className="text-lg font-bold text-green-600">Active</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <div className="text-sm text-slate-600 font-medium">Member Since</div>
                  <div className="text-lg font-bold text-slate-800">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long'
                    }) : 'Recently'}
                  </div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <div className="text-sm text-slate-600 font-medium">Last Login</div>
                  <div className="text-lg font-bold text-slate-800">Today</div>
                </div>
              </div>
            </div>

            {message && (
              <div className={`p-6 rounded-2xl border ${
                message.includes('successfully')
                  ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 text-green-800'
                  : 'bg-gradient-to-r from-red-50 to-pink-50 border-red-200 text-red-800'
              }`}>
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    message.includes('successfully')
                      ? 'bg-green-500'
                      : 'bg-red-500'
                  }`}>
                    <span className="text-white text-lg">
                      {message.includes('successfully') ? '✅' : '❌'}
                    </span>
                  </div>
                  <span className="font-bold text-lg">{message}</span>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-6 border-t border-gray-100">
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-4 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-2xl hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 transform hover:scale-105 shadow-xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  <span className="flex items-center space-x-2">
                    <span>⏳</span>
                    <span>Saving...</span>
                  </span>
                ) : (
                  <span className="flex items-center space-x-2">
                    <span>💾</span>
                    <span>Save Changes</span>
                  </span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Settings;