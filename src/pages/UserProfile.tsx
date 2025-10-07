import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User } from '@/types/user';
import { UserRole, UserStatus, VerificationType } from '@/types/enums';

const UserProfile = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      if (!userId) {
        setError('User ID not provided');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const userDoc = await getDoc(doc(db, 'users', userId));

        if (!userDoc.exists()) {
          setError('User not found');
          setUser(null);
        } else {
          const data = userDoc.data();
          setUser({
            uid: userDoc.id,
            name: data.name || 'Unknown User',
            email: data.email || null,
            phoneNumber: data.phoneNumber || null,
            photoURL: data.photoURL || null,
            bio: data.bio || null,
            location: data.location || '',
            dateOfBirth: data.dateOfBirth || null,
            gender: data.gender || null,
            isPrivate: data.isPrivate || false,
            role: data.role || UserRole.USER,
            status: data.status || UserStatus.ACTIVE,
            isVerified: data.isVerified || false,
            verificationType: data.verificationType || VerificationType.NONE,
            verifiedAt: data.verifiedAt || null,
            verifiedBy: data.verifiedBy || null,
            isAdmin: data.isAdmin || false,
            businessId: data.businessId || null,
            hasPendingBusinessRegistration: data.hasPendingBusinessRegistration || false,
            followedVillages: data.followedVillages || [],
            followedUsers: data.followedUsers || [],
            totalPosts: data.totalPosts || 0,
            totalListings: data.totalListings || 0,
            emailNotifications: data.emailNotifications !== undefined ? data.emailNotifications : true,
            pushNotifications: data.pushNotifications !== undefined ? data.pushNotifications : true,
            createdAt: data.createdAt || null,
            lastActive: data.lastActive || null,
            updatedAt: data.updatedAt || null,
          });
          setError(null);
        }
      } catch (err) {
        console.error('Error fetching user:', err);
        setError('Failed to load user profile');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="bg-white rounded-2xl p-8 shadow-sm">
            <p className="text-red-600 mb-4">{error || 'User not found'}</p>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-2 bg-blue-900 text-white rounded-lg font-medium hover:bg-blue-950 transition-all"
            >
              Go to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-6">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-blue-900 mb-6 transition-colors"
        >
          <ArrowLeft className="text-lg" />
          <span className="font-medium">Back</span>
        </button>

        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          {/* Header Section */}
          <div className="bg-gradient-to-br from-blue-900 to-blue-600 h-32"></div>

          {/* Profile Info */}
          <div className="px-6 pb-6">
            {/* Avatar */}
            <div className="relative -mt-16 mb-4">
              <div className="w-32 h-32 rounded-full bg-white p-2 shadow-lg">
                <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-white font-bold text-4xl overflow-hidden">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user.name?.charAt(0)?.toUpperCase() || 'U'
                  )}
                </div>
              </div>
            </div>

            {/* Name */}
            <h1 className="text-2xl font-bold text-gray-900 mb-1">
              {user.name}
            </h1>

            {/* Location */}
            {user.location && (
              <p className="text-gray-600 mb-6">📍 {user.location}</p>
            )}

            {/* Coming Soon Message */}
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-6 text-center mt-6">
              <Clock className="text-blue-900 mx-auto mb-3" size={48} />
              <h2 className="text-xl font-bold text-blue-900 mb-2">
                Coming Soon
              </h2>
              <p className="text-gray-600">
                Full user profiles with posts, business listings, and social features are being carefully designed with your privacy and security in mind.
              </p>
              <p className="text-sm text-gray-500 mt-4">
                We're working hard to bring you a complete profile experience!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
