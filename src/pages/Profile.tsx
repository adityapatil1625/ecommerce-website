import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@hooks/useAuth';
import { useLoginModal } from '@contexts/LoginModalContext';
import { isProfileComplete } from '@contexts/AuthContext';
import LoginModal from '@components/auth/LoginModal';
import FeedCard from '@components/feed/FeedCard';
import { PostComposer } from '@components/feed/PostComposer';
import { Pencil, MoreVertical, LogOut, MapPin, FileText } from 'lucide-react';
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
  const { user, signOut } = useAuth();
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
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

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

  const handleLogout = async () => {
    try {
      await signOut.mutateAsync();
      navigate('/');
    } catch (error) {
      console.error('Error logging out:', error);
      toast.error(t('profile.logoutError') || 'Failed to logout');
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
        <div className="max-w-3xl mx-auto">
          {/* Profile Card */}
          <div className="bg-white rounded-2xl shadow-sm mb-6" style={{ overflow: 'visible' }}>
            {/* Gradient Header Section */}
            <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 h-24 md:h-32 rounded-t-2xl"></div>

            {/* White Hero Section with Avatar and Info */}
            <div className="px-4 md:px-6 pb-2 md:pb-4 relative rounded-b-2xl">
              {/* Avatar and Info Section */}
              <div className="flex items-start gap-[0.5rem] md:gap-[1rem] -mt-12 md:-mt-16">
                {/* Avatar */}
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-white p-1 shadow-lg flex-shrink-0">
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center text-white font-bold text-3xl md:text-4xl overflow-hidden">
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

                {/* Name and Stats - Right of Avatar */}
                <div className="flex-1 pt-[1rem] md:pt-[1.6rem] flex flex-col gap-[0.8rem] md:gap-[1.2rem]">
                  {/* Name and Badge */}
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl md:text-2xl font-bold text-white">
                      {user.name || 'No name set'}
                    </h1>
                    {user.roles?.includes(UserRole.ADMIN) && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gradient-to-r from-red-500 to-pink-500 text-white">
                        {t('profile.admin')}
                      </span>
                    )}
                  </div>

                  {/* Location and Posts Count */}
                  <div className="flex items-center gap-3">
                    {/* Location */}
                    {user.location && (
                      <p className="text-gray-600 flex items-center gap-1 text-sm">
                        <MapPin size={14} className="flex-shrink-0" />
                        <span>{user.location}</span>
                      </p>
                    )}

                    {/* Total Posts Count */}
                    <div className="flex items-center gap-1 text-sm">
                      <span className="text-gray-600"><span className="font-bold">{userPosts.length || 0}</span> <span className="text-xs">{t('profile.posts')}</span></span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Actions - Manage Business and 3-dot menu */}
              <div className="flex items-center justify-end gap-2 mr-[-0.5rem]">
                {/* Manage Business Button */}
                {user.roles.includes(UserRole.BUSINESS_OWNER) && userBusinesses.length > 0 && (
                  <button
                    onClick={() => navigate('/manage-business')}
                    className="inline-flex items-center justify-center px-2.5 py-1 md:px-3 md:py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-all text-[11px] md:text-xs font-semibold"
                    style={{ border: '1px solid #2563eb' }}
                    title={t('profile.manageBusiness')}
                  >
                    {t('profile.manageBusiness')}
                  </button>
                )}

                {/* 3-dot menu */}
                <div className="relative" ref={profileMenuRef}>
                  <button
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="p-2 rounded-full transition-all"
                    aria-label="Profile menu"
                  >
                    <MoreVertical size={20} className="text-gray-700" />
                  </button>

                  {showProfileMenu && (
                    <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-2xl border border-gray-200 py-1.5 z-[1000]">
                      <button
                        onClick={() => {
                          setShowEditForm(true);
                          setShowProfileMenu(false);
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                      >
                        <Pencil size={16} />
                        <span>{t('nav.editProfile')}</span>
                      </button>
                      <button
                        onClick={() => {
                          handleLogout();
                          setShowProfileMenu(false);
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                      >
                        <LogOut size={16} />
                        <span>{t('nav.logout')}</span>
                      </button>
                    </div>
                  )}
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
        <div className="max-w-5xl mx-auto px-0 sm:px-4 lg:px-6 pb-4 md:pb-8">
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
