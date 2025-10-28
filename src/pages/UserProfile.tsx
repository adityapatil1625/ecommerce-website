import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin } from 'lucide-react';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User } from '@/types/user';
import { UserRole, UserStatus, VerificationType } from '@/types/enums';
import { Post } from '@/types/post';
import { FeedPost, FeedType } from '@/types/feed';
import FeedCard from '@components/feed/FeedCard';
import ContentLayout from '@components/common/ContentLayout';

const UserProfile = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Convert Post to FeedPost
  const convertPostToFeed = (post: Post): FeedPost => {
    let feedType: FeedType = 'text';
    let feedCategory: 'post' | 'event' | 'announcement' = 'post';

    if (post.type === 'event') {
      feedType = 'event';
      feedCategory = 'event';
    } else if (post.type === 'announcement') {
      feedType = 'announcement';
      feedCategory = 'announcement';
    } else if (post.media && post.media.length > 0) {
      feedType = 'image';
    }

    return {
      id: post.id,
      type: feedType,
      category: feedCategory,
      title: post.title || undefined,
      content: post.content,
      author: {
        id: post.authorId,
        name: post.authorName,
        avatar: post.authorPhoto || undefined,
        role: post.isOfficial ? 'Admin' : 'Community Member',
      },
      media: post.media?.map((url) => ({
        type: 'image' as const,
        url,
      })),
      tags: post.tags,
      location: post.location || undefined,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      likes: post.likes,
      comments: 0,
      shares: post.shares,
      isVerified: post.isOfficial,
      isPinned: post.isPinned,
      eventDetails: post.type === 'event' && (post.eventStartDate || post.eventDate) ? {
        startDate: (post.eventStartDate || post.eventDate)!,
        endDate: (post.eventEndDate || post.eventStartDate || post.eventDate)!,
        venue: post.eventVenue,
        rsvpGoing: post.rsvpGoing || 0,
        rsvpInterested: post.rsvpInterested || 0,
      } : undefined,
    };
  };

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

  // Fetch user's posts
  useEffect(() => {
    const fetchUserPosts = async () => {
      if (!userId) return;

      try {
        setLoadingPosts(true);

        // Query all posts by this author
        const postsQuery = query(
          collection(db, 'posts'),
          where('authorId', '==', userId)
        );

        const postsSnapshot = await getDocs(postsQuery);

        // Filter for approved posts and sort in memory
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
              tags: data.tags || [],
              location: data.location,
              status: data.status,
              isOfficial: data.isOfficial || false,
              isPinned: data.isPinned || false,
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
          .filter((post) => post.status === 'approved')
          .sort((a, b) => {
            const aTime = a.createdAt?.toMillis?.() || 0;
            const bTime = b.createdAt?.toMillis?.() || 0;
            return bTime - aTime;
          });

        setPosts(userPosts.map(convertPostToFeed));
        console.log(`Found ${userPosts.length} posts for user ${userId}`);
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
            <p className="text-gray-600">Loading profile...</p>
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
          <span className="font-medium">Back</span>
        </button>

        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-6">
          {/* Header Section */}
          <div className="bg-gradient-to-br from-blue-900 to-blue-600 h-24 md:h-32"></div>

          {/* Profile Info */}
          <div className="px-4 md:px-6 pb-6">
            {/* Avatar and Name Section */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 md:gap-6 -mt-12 md:-mt-16">
              {/* Avatar */}
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-white p-2 shadow-lg flex-shrink-0">
                <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-white font-bold text-3xl md:text-4xl overflow-hidden">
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

              {/* Name and Info */}
              <div className="flex-1 sm:pt-8 md:pt-0">
                <h1 className="text-xl md:text-2xl font-bold text-white mb-1 md:mb-2">
                  {user.name}
                </h1>
                {user.location && (
                  <p className="text-gray-600 flex items-center gap-1 text-sm">
                    <MapPin className="w-4 h-4" />
                    <span>{user.location}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* User Feeds Section */}
        <div className="mb-6">
          <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4 px-4 md:px-0">
            Feeds
          </h2>

          {loadingPosts && (
            <div className="bg-white rounded-2xl p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900 mx-auto mb-3"></div>
              <p className="text-gray-600">Loading posts...</p>
            </div>
          )}

          {!loadingPosts && posts.length === 0 && (
            <div className="bg-white rounded-2xl p-8 text-center">
              <p className="text-gray-600">No feeds yet</p>
              <p className="text-sm text-gray-500 mt-1">This user hasn't posted anything</p>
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
