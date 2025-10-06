import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '@hooks/useAuth';
import { UserRole } from '@/types/enums';
import CreateListingForm from '@components/marketplace/CreateListingForm';
import Loading from '@components/common/Loading';

const CreateListing = () => {
  const { user, userProfile, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect if not logged in
    if (!loading && !user) {
      navigate('/profile');
      return;
    }

    // Redirect if not a business owner
    if (!loading && userProfile && userProfile.role !== UserRole.BUSINESS_OWNER) {
      navigate('/marketplace');
    }
  }, [user, userProfile, loading, navigate]);

  if (loading) {
    return <Loading />;
  }

  if (!user || !userProfile || userProfile.role !== UserRole.BUSINESS_OWNER) {
    return null; // Will redirect in useEffect
  }

  return <CreateListingForm />;
};

export default CreateListing;
