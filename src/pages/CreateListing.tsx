import { useAuth } from '@hooks/useAuth';
import { UserRole } from '@/types/enums';
import CreateListingForm from '@components/marketplace/CreateListingForm';
import RequireAuth from '@components/common/RequireAuth';
import Loading from '@components/common/Loading';

const CreateListing = () => {
  const { user, userProfile, loading } = useAuth();

  if (loading) {
    return <Loading />;
  }

  // Not logged in
  if (!user) {
    return <RequireAuth type="login" />;
  }

  // Logged in but not a business owner
  if (userProfile?.role !== UserRole.BUSINESS_OWNER) {
    return <RequireAuth type="business_owner" />;
  }

  // Business owner - show the form
  return <CreateListingForm />;
};

export default CreateListing;
