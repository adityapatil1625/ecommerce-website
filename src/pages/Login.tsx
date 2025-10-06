import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import LoginModal from '@components/auth/LoginModal';
import Loading from '@components/common/Loading';

const Login = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // If already logged in, redirect to profile or marketplace
    if (user) {
      navigate('/marketplace', { replace: true });
    }
  }, [user, navigate]);

  if (loading) {
    return <Loading />;
  }

  // If user is logged in, show loading while redirecting
  if (user) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <LoginModal
        isOpen={true}
        onClose={() => navigate('/marketplace')}
        onSuccess={() => navigate('/marketplace')}
      />
    </div>
  );
};

export default Login;
