import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@hooks/useAuth';
import { useLoginModal } from '@contexts/LoginModalContext';
import { isProfileComplete } from '@contexts/AuthContext';
import LoginModal from '@components/auth/LoginModal';
import FeedCard from '@components/feed/FeedCard';
import { PostComposer } from '@components/feed/PostComposer';
import { Pencil, FileText } from 'lucide-react';
import { getPostsByStatus, deletePost } from '@services/firebase/firestore';
import { PostStatus } from '@/types/post';
import ConfirmDialog, { ConfirmDialogVariant } from '@/components/common/ConfirmDialog';
import { getBusinessesByOwnerId } from '@services/firebase/business';
import { Business } from '@/types/business';
import { Post } from '@/types/post';
import { FeedPost, FeedType } from '@/types/feed';
import { UserRole } from '@/types/enums';
import toast from 'react-hot-toast';
import ContentLayout from '@components/common/ContentLayout';
import UpdateProfileForm from '@components/auth/UpdateProfileForm';



const Profile = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { openLoginModal } = useLoginModal();
  const location = useLocation();
  const navigate = useNavigate();
  const [showEditForm, setShowEditForm] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [userPosts, setUserPosts] = useState<FeedPost[]>([]);
  const [userBusinesses, setUserBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [redirectAfterAuth, setRedirectAfterAuth] = useState<string | null>(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [postIdToDelete, setPostIdToDelete] = useState<string | null>(null);

  // Show login modal if not authenticated
  useEffect(() => {
    if (!user) {
      openLoginModal();
    }
  }, [user, openLoginModal]);

  useEffect(() => {
    if (user) {
      fetchUserPosts();
      if (user.roles.includes(UserRole.BUSINESS_OWNER)) {
        fetchUserBusinesses();
      }
    }
  }, [user]);

  const fetchUserBusinesses = async () => {
    if (!user) return;
    try {
      const businesses = await getBusinessesByOwnerId(user.uid);
      setUserBusinesses(businesses);
    } catch (error) {
      console.error('Error fetching user businesses:', error);
    }
  };

  // Auto-open login/business registration modal if coming from RequireAuth
  useEffect(() => {
    const state = location.state as { from?: string; openAuth?: 'login' } | null;
    if (state?.openAuth) {
      if (state.openAuth === 'login' && !user) {
        setShowLogin(true);
        setRedirectAfterAuth(state.from || null);
      }
      // Clear the state to prevent re-opening on navigation
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, user, navigate, location.pathname]);

  const fetchUserPosts = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Fetch all posts and filter by current user
      const allPosts = await getPostsByStatus(PostStatus.APPROVED, 100);
      const myPosts = allPosts.filter(post => post.authorId === user.uid);

      // Convert to FeedPost format
      const feedPosts = myPosts.map(convertPostToFeed);
      setUserPosts(feedPosts);
    } catch (error) {
      console.error('Error fetching user posts:', error);
    } finally {
      setLoading(false);
    }
  };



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

    const feedPost: FeedPost = {
      id: post.id,
      active: true,
      deletedAt: null,
      type: feedType,
      category: feedCategory,
      title: post.title || undefined,
      content: post.content,
      author: {
        id: post.authorId,
        name: post.authorName || 'Unknown',
        avatar: post.authorPhoto || undefined,
      },
      media: post.media?.map((url) => ({ type: 'image' as const, url })),
      tags: post.tags,
      location: post.location || undefined,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      likes: post.likes,
      shares: post.shares,
    };

    // Add event details if it's an event post
    if (post.type === 'event' && post.eventStartDate && post.eventEndDate) {
      feedPost.eventDetails = {
        startDate: post.eventStartDate,
        endDate: post.eventEndDate,
        venue: post.eventVenue || undefined,
        rsvpGoing: post.rsvpGoing || 0,
        rsvpInterested: post.rsvpInterested || 0,
      };
    }

    // Add announcement details if it's an announcement post
    if (post.type === 'announcement') {
      feedPost.announcementDetails = {
        expiryDate: undefined, // Can be added if needed
      };
    }

    return feedPost;
  };

  const handleDeletePost = (postId: string) => {
    if (!user) return;
    setPostIdToDelete(postId);
    setShowDeleteConfirm(true);
  };

  const confirmDeletePost = async () => {
    if (!user || !postIdToDelete) return;

    setShowDeleteConfirm(false);

    try {
      await deletePost(postIdToDelete);
      toast.success(t('profile.postDeletedSuccess'));
      // Remove from local state
      setUserPosts(prev => prev.filter(post => post.id !== postIdToDelete));
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error(t('profile.postDeletedError'));
    } finally {
      setPostIdToDelete(null);
    }
  };

  const handleEditPost = (postId: string) => {
    setEditingPostId(postId);
  };

  const handleLoginSuccess = () => {
    // Check if user needs to complete profile
    if (user && !isProfileComplete(user)) {
      setShowEditForm(true);
    } else if (redirectAfterAuth) {
      navigate(redirectAfterAuth);
      setRedirectAfterAuth(null);
    }
  };



  if (!user) {
    // Login modal will be shown by the useEffect above
    return null;
  }

  const profileComplete = isProfileComplete(user);

  return (
    <>
      <ContentLayout showSideNav={true}>
        {/* Cover Banner - Compact */}
        <div className="relative -mx-4 md:-mx-6">
          <div
            className="h-32 md:h-32 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 relative overflow-hidden"
            style={{
              backgroundImage: 'linear-gradient(135deg, #667eea Info%, #764ba2 100%)'
            }}
          >
            {/* Overlay pattern for visual depth */}
            <div className="absolute inset-0 bg-black/10"></div>
          </div>

          {/* Profile Container - Compact */}
          <div className="max-w-5xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8">
            <div className="relative">
              {/* Profile Section - Compact */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-start -mt-10 md:-mt-12 pb-6 md:pb-4 border-b border-gray-200 bg-white/80 backdrop-blur-sm rounded-t-2xl shadow-lg relative">
                <div className="flex flex-row items-center gap-3 md:gap-4 px-2 md:px-4 pt-4 md:pt-4 pb-4 md:pb-3 sm:pb-0 flex-1">
                  {/* Avatar - Leftmost */}
                  <div className="relative flex-shrink-0">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.name}
                        className="w-20 h-20 md:w-24 md:h-24 rounded-full border-3 md:border-4 border-white shadow-lg object-cover bg-white"
                      />
                    ) : (
                      <div className="w-20 h-20 md:w-24 md:h-24 rounded-full border-3 md:border-4 border-white shadow-lg bg-gradient-to-br from-blue-900 to-blue-700 text-white flex items-center justify-center text-2xl md:text-3xl font-bold">
                        {user.name?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                    )}
                  </div>

                  {/* Profile Info - Left Aligned */}
                  <div className="text-left min-w-0">
                    {/* Name and Badge */}
                    <div className="flex flex-row items-center gap-1.5 md:gap-2 mb-2 md:mb-2">
                      <h1 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 truncate">
                        {user.name || 'No name set'}
                      </h1>
                      {(() => {
                        if (user.roles?.includes(UserRole.ADMIN)) {
                          return (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gradient-to-r from-red-500 to-pink-500 text-white">
                              {t('profile.admin')}
                            </span>
                          );
                        }
                        return null;
                      })()}
                    </div>

                    {/* Stats - Left Aligned */}
                    <div className="flex items-center justify-start gap-3 md:gap-4 text-xs md:text-sm">
                      <div className="flex items-baseline gap-1">
                        <span className="font-bold text-gray-900">{userPosts.length || 0}</span>
                        <span className="text-gray-600">{t('profile.posts')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Location - Top Right Absolute */}
                {user.location && (
                  <div className="flex items-center gap-1 text-gray-600 absolute right-2 md:right-4 top-2 md:top-4">
                    <svg className="w-3 h-3 md:w-3.5 md:h-3.5 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-xs md:text-sm">{user.location}</span>
                  </div>
                )}

                {/* Action Buttons - Bottom Right Absolute */}
                <div className="flex items-center gap-2 absolute right-2 md:right-4 bottom-3 md:bottom-4">
                  {(user.roles.includes(UserRole.BUSINESS_OWNER)) && userBusinesses.length > 0 && (
                    <button
                      onClick={() => navigate('/manage-business')}
                      className="inline-flex items-center justify-center h-8 md:h-9 px-3 border-2 border-blue-600 text-blue-600 hover:bg-blue-50 rounded-full transition-all shadow-lg"
                      title={t('profile.manageBusiness')}
                    >
                      <span className="text-xs font-semibold">{t('profile.manageBusiness')}</span>
                    </button>
                  )}
                  <button
                    onClick={() => setShowEditForm(true)}
                    className="inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 border-2 border-blue-600 text-blue-600 hover:bg-blue-50 rounded-full transition-all shadow-lg"
                    title={t('profile.editProfile')}
                  >
                    <Pencil size={14} className="md:w-4 md:h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Warning for incomplete profile */}
        {!profileComplete && (
          <div className="max-w-5xl mx-auto px-2 sm:px-6 lg:px-8 mt-6">
            <div className="p-5 bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-500 rounded-lg shadow-sm">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <svg className="w-6 h-6 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 Info-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 Info12 0zm-1-8a1 1 0 InfoInfo-1 1v3a1 1 0 InfoInfo2 InfoV6a1 1 0 InfoInfo-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-amber-900 mb-1">{t('profile.completeProfileTitle')}</h3>
                  <p className="text-sm text-amber-800 mb-3">{t('profile.completeProfileMessage')}</p>
                  <button
                    onClick={() => setShowEditForm(true)}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-medium text-sm transition-all shadow-sm hover:shadow-md"
                  >
                    {t('profile.completeNow')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="max-w-5xl mx-auto px-0 sm:px-4 lg:px-6 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key="posts"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="space-y-4"
            >
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                <p className="text-gray-600 font-medium">{t('profile.loadingPosts')}</p>
              </div>
            ) : userPosts.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-gray-200 shadow-sm">
                <div className="max-w-sm mx-auto px-6">
                  <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                    <FileText className="w-10 h-10 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('profile.noPostsTitle')}</h3>
                  <p className="text-gray-500 mb-6">{t('profile.noPostsMessage')}</p>
                  <button
                    onClick={() => setShowCreatePost(true)}
                    className="inline-flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm transition-all shadow-md hover:shadow-lg"
                  >
                    {t('profile.createFirstPost')}
                  </button>
                </div>
              </div>
            ) : (
              userPosts.map((post, index) => (
                <div
                  key={post.id}
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
                >
                  <FeedCard
                    feed={post}
                    index={index}
                    disableAnimation={true}
                    showMenu={true}
                    onEdit={() => handleEditPost(post.id)}
                    onDelete={() => handleDeletePost(post.id)}
                  />
                </div>
              ))
            )}
            </motion.div>
          </AnimatePresence>
        </div>
      </ContentLayout>

      {showEditForm && (
        <UpdateProfileForm
          isOpen={showEditForm}
          onClose={() => setShowEditForm(false)}
          onSuccess={() => {
            setShowEditForm(false);
            fetchUserPosts();
          }}
        />
      )}

      {editingPostId && (
        <PostComposer
          isOpen={!!editingPostId}
          onClose={() => setEditingPostId(null)}
          editMode={true}
          postId={editingPostId}
          onPostCreated={() => {
            setEditingPostId(null);
            fetchUserPosts();
          }}
        />
      )}

      {showCreatePost && (
        <PostComposer
          isOpen={showCreatePost}
          onClose={() => setShowCreatePost(false)}
          onPostCreated={() => {
            setShowCreatePost(false);
            fetchUserPosts();
          }}
        />
      )}

      <LoginModal
        isOpen={showLogin}
        onClose={() => setShowLogin(false)}
        onSuccess={handleLoginSuccess}
      />

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setPostIdToDelete(null);
        }}
        onConfirm={confirmDeletePost}
        message={t('profile.deleteConfirmation')}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        variant={ConfirmDialogVariant.DANGER}
      />
    </>
  );
};

export default Profile;
