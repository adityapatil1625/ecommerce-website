import { useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { UserRole } from '@/types/enums';
import BusinessRegistrationForm from '@components/business/BusinessRegistrationForm';
import RequireAuth from '@components/common/RequireAuth';
import Loading from '@components/common/Loading';
import { isProfileComplete } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import { useEffect } from 'react';

const RegisterBusiness = () => {
  const { user, userProfile, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user) {
      return;
    }

    if (userProfile?.roles?.includes(UserRole.BUSINESS_OWNER)) {
      navigate('/business/dashboard', { replace: true });
      return;
    }

    if (!isProfileComplete(user)) {
      toast('Please complete your profile first to register your business.', {
        // --- THIS IS THE FIX ---
        id: 'profile-incomplete-toast', 
        // --- END OF FIX ---
        icon: '⚠️',
        style: {
          background: '#FFF4E5',
          color: '#92400E',
        },
      });
      navigate('/profile', { replace: true });
      return;
    }
  }, [loading, user, userProfile, navigate]);

  if (loading) {
    return <Loading />;
  }

  if (!user) {
    return <RequireAuth type="login" />;
  }

  if (
    userProfile?.roles?.includes(UserRole.BUSINESS_OWNER) ||
    !isProfileComplete(user)
  ) {
    return <Loading />;
  }

  if (userProfile?.hasPendingBusinessRegistration) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-yellow-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Registration Pending
          </h1>
          <p className="text-gray-600 mb-6">
            Your business registration is currently under review by our team. You
            will be notified once it's approved.
          </p>
          <button
            onClick={() => navigate('/marketplace')}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Back to Marketplace
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <BusinessRegistrationForm
        isOpen={true}
        onClose={() => navigate('/marketplace')}
        onSuccess={() => navigate('/marketplace')}
      />
    </div>
  );
};

export default RegisterBusiness;