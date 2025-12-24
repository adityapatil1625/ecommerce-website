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
import { FileText } from 'lucide-react';
import { getPostsByStatus, deletePost } from '@services/firebase/firestore';
import { PostStatus } from '@/types/post';
import ConfirmDialog, { ConfirmDialogVariant } from '@/components/common/ConfirmDialog';
import { getBusinessesByOwnerId } from '@services/firebase/business';
import { Business } from '@/types/business';
import { FeedPost } from '@/types/feed';
import { UserRole } from '@/types/enums';
import toast from 'react-hot-toast';
import ContentLayout from '@components/common/ContentLayout';
import UpdateProfileForm from '@components/auth/UpdateProfileForm';
import ProfileCard from '@components/profile/ProfileCard';
import { convertPostToFeed } from '@utils/feedUtils';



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
          <ProfileCard
            user={user}
            postsCount={userPosts.length}
            isOwnProfile={true}
            showMenu={true}
            menuOpen={showProfileMenu}
            onMenuToggle={() => setShowProfileMenu(!showProfileMenu)}
            onEditProfile={() => {
              setShowEditForm(true);
              setShowProfileMenu(false);
            }}
            onLogout={() => {
              handleLogout();
              setShowProfileMenu(false);
            }}
            onManageBusiness={() => navigate('/manage-business')}
            showManageBusiness={user.roles.includes(UserRole.BUSINESS_OWNER) && userBusinesses.length > 0}
            menuRef={profileMenuRef}
          />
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
        title={t('profile.deletePostTitle')}
        message={t('profile.deleteConfirmation')}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        variant={ConfirmDialogVariant.DANGER}
      />
    </>
  );
};

export default Profile;
