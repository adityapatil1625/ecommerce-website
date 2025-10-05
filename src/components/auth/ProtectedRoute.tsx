import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import LoginModal from './LoginModal';
import Loading from '@components/common/Loading';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
  redirectTo?: string;
}

const ProtectedRoute = ({
  children,
  requireAdmin = false,
  redirectTo = '/',
}: ProtectedRouteProps) => {
  const { isAuthenticated, isAdmin, loading, user } = useAuth();

  // Debug logging
  if (requireAdmin) {
    console.log('ProtectedRoute - Admin Check:', {
      isAuthenticated,
      isAdmin,
      loading,
      user,
      requireAdmin,
    });
  }

  if (loading) {
    return <Loading />;
  }

  if (!isAuthenticated) {
    console.log('ProtectedRoute - User not authenticated, redirecting to login');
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

  if (requireAdmin && !isAdmin) {
    console.log('ProtectedRoute - User not admin, redirecting to:', redirectTo);
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center p-8 bg-white rounded-lg shadow-md max-w-md">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-4">
            You don't have admin privileges to access this page.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            User: {user?.name || 'Unknown'}<br />
            isAdmin: {String(isAdmin)}<br />
            isAuthenticated: {String(isAuthenticated)}
          </p>
          <button
            onClick={() => window.location.href = '/'}
            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
