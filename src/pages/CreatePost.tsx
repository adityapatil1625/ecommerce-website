import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@hooks/useAuth';
import { isProfileComplete } from '@contexts/AuthContext';
import { paramToPostType, postTypeToParam } from '@/types/enums';
import RegistrationModal from '@components/auth/RegistrationModal';
import Loading from '@components/common/Loading';
import MainLayout from '@components/layout/MainLayout';

const CreatePost = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, loading } = useAuth();
  const [showRegistration, setShowRegistration] = useState(false);

  // Get postType from URL params, convert to PostType enum
  const postType = paramToPostType(searchParams.get('postType'));

  // Redirect to home with postType param to open composer (managed by MainLayout)
  useEffect(() => {
    if (isAuthenticated && user && isProfileComplete(user)) {
      navigate(`/?postType=${postTypeToParam(postType)}`, { replace: true });
    }
  }, [isAuthenticated, user, postType, navigate]);

  // Show loading while checking auth
  if (loading) {
    return <Loading />;
  }

  // Redirect to home if not authenticated
  if (!isAuthenticated) {
    navigate('/');
    return <Loading />;
  }

  // Check if profile is complete
  if (!isProfileComplete(user)) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh] px-4">
          <div className="max-w-md w-full p-10 bg-white rounded-2xl shadow-md border border-gray-200 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              {t('profile.completeProfileTitle')}
            </h2>
            <p className="text-gray-600 mb-8">
              {t('profile.completeProfileMessage')}
            </p>
            <button
              onClick={() => setShowRegistration(true)}
              className="w-full py-3 rounded-lg font-semibold bg-blue-900 hover:bg-blue-950 text-white transition-colors mb-3"
            >
              {t('profile.completeNow')}
            </button>
            <button
              onClick={() => navigate('/')}
              className="w-full py-2.5 bg-white border border-gray-300 rounded-lg font-medium text-gray-600 transition-all hover:bg-gray-50 hover:border-gray-400"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
        {showRegistration && (
          <RegistrationModal
            isOpen={showRegistration}
            onClose={() => setShowRegistration(false)}
            onSuccess={() => setShowRegistration(false)}
          />
        )}
      </MainLayout>
    );
  }

  // If profile is complete, user will be redirected to home with composer open
  return <Loading />;
};

export default CreatePost;
