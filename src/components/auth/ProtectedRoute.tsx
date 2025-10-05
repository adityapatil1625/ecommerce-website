import { ReactNode, useState } from 'react';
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
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const [showLogin, setShowLogin] = useState(false);

  if (loading) {
    return <Loading />;
  }

  if (!isAuthenticated) {
    return (
      <>
        <LoginModal
          isOpen={true}
          onClose={() => setShowLogin(false)}
          onSuccess={() => setShowLogin(false)}
        />
        <Navigate to={redirectTo} replace />
      </>
    );
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
