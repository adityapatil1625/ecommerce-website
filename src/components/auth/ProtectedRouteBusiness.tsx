import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { UserRole, hasRole, getRoleLabelsString } from '@/types/enums';
import LoginModal from './LoginModal'; // Assuming LoginModal is in the same directory
import Loading from '@components/common/Loading';

interface ProtectedRouteBusinessProps {
  /** The content to render if the user is authorized */
  children: ReactNode;
  /** The path to redirect to if the user is not authenticated */
  redirectTo?: string;
}

/**
 * A route guard that ensures the user is authenticated and has a role
 * of BUSINESS_OWNER. Admins and Managers will be denied.
 */
const ProtectedRouteBusiness = ({
  children,
  redirectTo = '/',
}: ProtectedRouteBusinessProps) => {
  const { isAuthenticated, loading, user } = useAuth();

  // 1. Handle Loading State
  if (loading) {
    return <Loading />;
  }

  // 2. Handle Not Authenticated State
  if (!isAuthenticated) {
    return (
      <>
        <LoginModal
          isOpen={true}
          onClose={() => {}}
          onSuccess={() => {}}
        />
        <Navigate to={redirectTo} replace />
      </>
    );
  }

  // 3. Handle Role-Based Access Check - using roles array
  const isBusinessOwner = hasRole(user?.roles, UserRole.BUSINESS_OWNER);

  if (!isBusinessOwner) {
    // User is authenticated but lacks the required role
    return (
      // MODIFIED FOR RESPONSIVENESS:
      // - Outer container gets `p-4` for mobile screen edges
      // - Inner card gets `w-full` to fill the container on mobile
      // - Text sizes are adjusted with `sm:` prefixes
      <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="text-center p-6 sm:p-8 bg-white rounded-lg shadow-md max-w-md w-full">
          <h2 className="text-xl sm:text-2xl font-bold text-red-600 mb-4">
            Access Denied
          </h2>
          <p className="text-gray-600 mb-4 text-sm sm:text-base">
            You must be a verified business owner to access this page.
          </p>
          <p className="text-xs sm:text-sm text-gray-500 mb-6">
            User: {user?.name || 'Unknown'}
            <br />
            Your current roles: {getRoleLabelsString(user?.roles)}
          </p>
          <button
            onClick={() => (window.location.href = '/')}
            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  // 4. Access Granted
  // The responsiveness of the children is handled by the child components themselves
  // (e.g., ManageBusiness.tsx, BusinessDashboard.tsx)
  return <>{children}</>;
};

export default ProtectedRouteBusiness;