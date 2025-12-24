import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { useState, useEffect } from 'react';
import BusinessRegistrationForm from '@components/business/BusinessRegistrationForm';
import RequireAuth from '@components/common/RequireAuth';
import Loading from '@components/common/Loading';
import { getBusiness } from '@services/firebase/business';
import { Business } from '@/types/business';
import { BusinessStatus } from '@/types/enums';
import toast from 'react-hot-toast';

const EditBusiness = () => {
  const { user, loading: authLoading } = useAuth();
  const { businessId } = useParams<{ businessId: string }>();
  const navigate = useNavigate();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadBusiness = async () => {
      if (!businessId || !user) {
        setLoading(false);
        return;
      }

      try {
        const businessData = await getBusiness(businessId);

        if (!businessData) {
          setError('Business not found');
          setLoading(false);
          return;
        }

        // Verify ownership
        if (businessData.ownerId !== user.uid) {
          setError('Unauthorized: You do not own this business');
          setLoading(false);
          return;
        }

        // Verify status - only allow editing for pending/verification
        if (
          businessData.status !== BusinessStatus.REQUESTED &&
          businessData.status !== BusinessStatus.VERIFICATION
        ) {
          toast.error('Business can only be edited while pending approval');
          navigate('/marketplace');
          return;
        }

        setBusiness(businessData);
      } catch (err) {
        console.error('Error loading business:', err);
        setError('Failed to load business details');
      } finally {
        setLoading(false);
      }
    };

    loadBusiness();
  }, [businessId, user, navigate]);

  if (authLoading || loading) {
    return <Loading />;
  }

  if (!user) {
    return <RequireAuth type="login" />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-red-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Error</h1>
          <p className="text-gray-600 mb-6">{error}</p>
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

  if (!business) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <BusinessRegistrationForm
        isOpen={true}
        onClose={() => navigate('/marketplace')}
        onSuccess={() => {
          toast.success('Your business details have been updated successfully. Our team will review the changes.');
          navigate('/marketplace');
        }}
        editMode={true}
        businessId={businessId}
        initialData={business}
      />
    </div>
  );
};

export default EditBusiness;
