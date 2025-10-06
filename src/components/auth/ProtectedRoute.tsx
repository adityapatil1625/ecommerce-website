import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { UserRole } from '@/types/enums';
import LoginModal from './LoginModal';
import Loading from '@components/common/Loading';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean; // Legacy - kept for backward compatibility
  requireRole?: UserRole; // New role-based access
  redirectTo?: string;
}

const ProtectedRoute = ({
  children,
  requireAdmin = false,
  requireRole,
  redirectTo = '/',
}: ProtectedRouteProps) => {
  const { isAuthenticated, hasAdminAccess, loading, user } = useAuth();

  // Debug logging
  if (requireAdmin || requireRole) {
    console.log('ProtectedRoute - Access Check:', {
      isAuthenticated,
      hasAdminAccess,
      loading,
      userRole: user?.role,
      requireAdmin,
      requireRole,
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

  // Check role-based access
  let hasAccess = true;
  let accessDeniedMessage = '';

  if (requireRole && user?.role !== requireRole) {
    // Specific role required
    hasAccess = false;
    accessDeniedMessage = `This page requires ${requireRole} role. Your current role: ${user?.role}`;
  } else if (requireAdmin && !hasAdminAccess) {
    // Legacy admin check (admin or manager roles)
    hasAccess = false;
    accessDeniedMessage = 'You don\'t have admin privileges to access this page.';
  }

  if (!hasAccess) {
    console.log('ProtectedRoute - Access denied:', accessDeniedMessage);
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center p-8 bg-white rounded-lg shadow-md max-w-md">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-4">
            {accessDeniedMessage}
          </p>
          <p className="text-sm text-gray-500 mb-6">
            User: {user?.name || 'Unknown'}<br />
            Role: {user?.role}<br />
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
