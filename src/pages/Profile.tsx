import { useState } from 'react';
import { useAuth } from '@hooks/useAuth';
import { isProfileComplete } from '@contexts/AuthContext';
import RegistrationForm from '@components/auth/RegistrationForm';
import { HiOutlineUser, HiOutlinePhone, HiOutlineEnvelope, HiOutlineMapPin, HiOutlineCake, HiPencil } from 'react-icons/hi2';

const Profile = () => {
  const { user, signOut } = useAuth();
  const [showEditForm, setShowEditForm] = useState(false);
console.log(user)
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-gray-900">Please log in</h1>
        </div>
      </div>
    );
  }

  const profileComplete = isProfileComplete(user);

  return (
    <>
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h1 className="text-xl font-semibold text-gray-900">Profile</h1>
            <button
              onClick={() => setShowEditForm(true)}
              style={{ backgroundColor: '#1E3A8A', color: 'white' }}
              className="inline-flex items-center gap-2 py-2 px-4 rounded-lg font-medium text-sm transition-colors"
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1E40AF'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#1E3A8A'}
            >
              <HiPencil /> Edit Profile
            </button>
          </div>

          {/* Warning for incomplete profile */}
          {!profileComplete && (
            <div className="m-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-amber-800 text-sm mb-3">⚠️ Please complete your profile to create posts</p>
              <button
                onClick={() => setShowEditForm(true)}
                style={{ backgroundColor: '#1E3A8A', color: 'white' }}
                className="py-2 px-4 rounded-lg font-medium text-sm transition-colors"
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1E40AF'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#1E3A8A'}
              >
                Complete Profile
              </button>
            </div>
          )}

          {/* Avatar Section */}
          <div className="flex items-center gap-4 p-6 border-b border-gray-200">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.name}
                className="w-20 h-20 rounded-full object-cover border-2 border-gray-200"
              />
            ) : (
              <div
                style={{ backgroundColor: '#1E3A8A', color: 'white' }}
                className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-semibold"
              >
                {user.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
            <div className="flex-1">
              <h2 className="text-2xl font-semibold text-gray-900">{user.name || 'No name set'}</h2>
              {user.location && (
                <p className="text-gray-600 flex items-center gap-1 mt-1">
                  <HiOutlineMapPin className="w-4 h-4" />
                  {user.location}
                </p>
              )}
              {user.isAdmin && (
                <span
                  style={{ backgroundColor: '#10B981', color: 'white' }}
                  className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold"
                >
                  Admin
                </span>
              )}
            </div>
          </div>

          {/* Details Grid */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <div
                style={{ backgroundColor: '#EFF6FF', color: '#1E3A8A' }}
                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              >
                <HiOutlinePhone className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-600">Phone Number</label>
                <p className="text-base text-gray-900 mt-1">{user.phoneNumber || 'Not set'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div
                style={{ backgroundColor: '#EFF6FF', color: '#1E3A8A' }}
                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              >
                <HiOutlineEnvelope className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-600">Email</label>
                <p className="text-base text-gray-900 mt-1">{user.email || 'Not set'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div
                style={{ backgroundColor: '#EFF6FF', color: '#1E3A8A' }}
                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              >
                <HiOutlineMapPin className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-600">Village</label>
                <p className="text-base text-gray-900 mt-1">{user.location || 'Not set'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div
                style={{ backgroundColor: '#EFF6FF', color: '#1E3A8A' }}
                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              >
                <HiOutlineUser className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-600">Gender</label>
                <p className="text-base text-gray-900 mt-1">
                  {user.gender ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1) : 'Not set'}
                </p>
              </div>
            </div>

            {user.dateOfBirth && (
              <div className="flex items-start gap-3">
                <div
                  style={{ backgroundColor: '#EFF6FF', color: '#1E3A8A' }}
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                >
                  <HiOutlineCake className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <label className="text-sm font-medium text-gray-600">Date of Birth</label>
                  <p className="text-base text-gray-900 mt-1">
                    {new Date(user.dateOfBirth).toLocaleDateString()}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="p-6 border-t border-gray-200">
            <button
              onClick={() => signOut.mutate()}
              className="w-full py-2.5 bg-white border border-red-300 rounded-lg font-medium text-sm transition-all hover:bg-red-50 hover:border-red-400"
              style={{ color: '#DC2626' }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {showEditForm && (
        <RegistrationForm
          isOpen={showEditForm}
          onClose={() => setShowEditForm(false)}
          onSuccess={() => setShowEditForm(false)}
        />
      )}
    </>
  );
};

export default Profile;
