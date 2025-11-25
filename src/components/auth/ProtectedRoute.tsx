import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { UserRole, hasRole, hasAnyRole, hasAllRoles, getRoleLabelsString } from '@/types/enums';
import LoginModal from './LoginModal';
import Loading from '@components/common/Loading';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean; // Legacy - kept for backward compatibility
  requireRole?: UserRole; // User must have this specific role
  requireAnyRole?: UserRole[]; // User must have at least one of these roles
  requireAllRoles?: UserRole[]; // User must have all of these roles
  redirectTo?: string;
}

const ProtectedRoute = ({
  children,
  requireAdmin = false,
  requireRole,
  requireAnyRole,
  requireAllRoles,
  redirectTo = '/',
}: ProtectedRouteProps) => {
  const { isAuthenticated, hasAdminAccess, loading, user } = useAuth();

  if (loading) {
    return <Loading />;
  }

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

  // Check role-based access using roles array
  let hasAccess = true;
  let accessDeniedMessage = '';

  if (requireRole && !hasRole(user?.roles, requireRole)) {
    // Specific role required
    hasAccess = false;
    accessDeniedMessage = `This page requires ${requireRole} role. Your current roles: ${getRoleLabelsString(user?.roles)}`;
  } else if (requireAnyRole && !hasAnyRole(user?.roles, requireAnyRole)) {
    // At least one of the specified roles required
    hasAccess = false;
    accessDeniedMessage = `This page requires one of the following roles: ${requireAnyRole.join(', ')}. Your current roles: ${getRoleLabelsString(user?.roles)}`;
  } else if (requireAllRoles && !hasAllRoles(user?.roles, requireAllRoles)) {
    // All specified roles required
    hasAccess = false;
    accessDeniedMessage = `This page requires all of the following roles: ${requireAllRoles.join(', ')}. Your current roles: ${getRoleLabelsString(user?.roles)}`;
  } else if (requireAdmin && !hasAdminAccess) {
    // Legacy admin check
    hasAccess = false;
    accessDeniedMessage = 'You don\'t have admin privileges to access this page.';
  }

  if (!hasAccess) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center p-8 bg-white rounded-lg shadow-md max-w-md">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-4">
            {accessDeniedMessage}
          </p>
          <p className="text-sm text-gray-500 mb-6">
            User: {user?.name || 'Unknown'}<br />
            Roles: {getRoleLabelsString(user?.roles)}<br />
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
