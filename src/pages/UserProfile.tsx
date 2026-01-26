import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User } from '@/types/user';
import { UserRole, UserStatus } from '@/types/enums';
import { Post } from '@/types/post';
import { FeedPost } from '@/types/feed';
import FeedCard from '@components/feed/FeedCard';
import ContentLayout from '@components/common/ContentLayout';
import { useAuth } from '@hooks/useAuth';
import { useLoginModal } from '@contexts/LoginModalContext';
import ProfileCard from '@components/profile/ProfileCard';
import { convertPostToFeed } from '@utils/feedUtils';

const UserProfile = () => {
  const { t } = useTranslation();
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { openLoginModal } = useLoginModal();
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user is logged in
  useEffect(() => {
    if (!currentUser) {
      openLoginModal();
    }
  }, [currentUser, openLoginModal]);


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
            location: data.location || '',
            dateOfBirth: data.dateOfBirth || null,
            gender: data.gender || null,
            roles: data.roles || [UserRole.USER],
            status: data.status || UserStatus.ACTIVE,
            isVerified: data.isVerified || false,
            verificationType: data.verificationType || 'none',
            verifiedAt: data.verifiedAt || null,
            verifiedBy: data.verifiedBy || null,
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

  // Fetch user's posts
  useEffect(() => {
    const fetchUserPosts = async () => {
      if (!userId) return;

      try {
        setLoadingPosts(true);

        // Query all posts by this author with approved status
        // This matches the Firestore security rules requirement
        const postsQuery = query(
          collection(db, 'posts'),
          where('authorId', '==', userId),
          where('status', '==', 'approved')
        );

        const postsSnapshot = await getDocs(postsQuery);

        // Map and sort posts in memory
        const userPosts = postsSnapshot.docs
          .map((doc) => {
            const data = doc.data();
            return {
              id: doc.id,
              title: data.title || '',
              content: data.content || '',
              type: data.type || 'post',
              authorId: data.authorId,
              authorName: data.authorName,
              authorPhoto: data.authorPhoto,
              media: data.media || [],
              videoUrl: data.videoUrl || null,
              tags: data.tags || [],
              location: data.location,
              status: data.status,
              likes: data.likes || 0,
              shares: data.shares || 0,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
              eventDate: data.eventDate || null,
              eventStartDate: data.eventStartDate || null,
              eventEndDate: data.eventEndDate || null,
              eventVenue: data.eventVenue || null,
              rsvpGoing: data.rsvpGoing || 0,
              rsvpInterested: data.rsvpInterested || 0,
            } as Post;
          })
          .sort((a, b) => {
            const aTime = a.createdAt?.toMillis?.() || 0;
            const bTime = b.createdAt?.toMillis?.() || 0;
            return bTime - aTime;
          });

        setPosts(userPosts.map(convertPostToFeed));
      } catch (err) {
        console.error('Error fetching user posts:', err);
      } finally {
        setLoadingPosts(false);
      }
    };

    fetchUserPosts();
  }, [userId]);

  if (loading) {
    return (
      <ContentLayout showSideNav={true}>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 mx-auto mb-4"></div>
            <p className="text-gray-600">{t('profile.loadingProfile')}</p>
          </div>
        </div>
      </ContentLayout>
    );
  }

  if (error || !user) {
    return (
      <ContentLayout showSideNav={true}>
        <div className="flex items-center justify-center py-20">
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
      </ContentLayout>
    );
  }

  return (
    <ContentLayout showSideNav={true}>
      <div className="max-w-3xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-blue-900 mb-4 transition-colors"
        >
          <ArrowLeft className="text-lg" />
          <span className="font-medium">{t('common.back')}</span>
        </button>

        {/* Profile Card */}
        <ProfileCard
          user={user}
          isOwnProfile={false}
          showMenu={false}
        />

        {/* User Feeds Section */}
        <div className="mb-6">
          <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4 px-4 md:px-0">
            {t('profile.feeds')}
          </h2>

          {loadingPosts && (
            <div className="bg-white rounded-2xl p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900 mx-auto mb-3"></div>
              <p className="text-gray-600">{t('profile.loadingPosts')}</p>
            </div>
          )}

          {!loadingPosts && posts.length === 0 && (
            <div className="bg-white rounded-2xl p-8 text-center">
              <p className="text-gray-600">{t('profile.noFeedsYet')}</p>
              <p className="text-sm text-gray-500 mt-1">{t('profile.userHasntPosted')}</p>
            </div>
          )}

          {!loadingPosts && posts.length > 0 && (
            <div className="space-y-4">
              {posts.map((post) => (
                <FeedCard key={post.id} feed={post} />
              ))}
            </div>
          )}
        </div>
      </div>
    </ContentLayout>
  );
};

export default UserProfile;
