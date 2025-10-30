import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReactNode } from 'react';

interface MobileBlockerProps {
  children: ReactNode;
}

const MobileBlocker = ({ children }: MobileBlockerProps) => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkMobile = () => {
      // Check if device is mobile using window width
      const isMobile = window.innerWidth < 768;

      if (isMobile) {
        navigate('/', { replace: true });
      }
    };

    // Check on mount
    checkMobile();

    // Check on resize
    window.addEventListener('resize', checkMobile);

    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, [navigate]);

  // Only render children if not mobile
  if (window.innerWidth < 768) {
    return null;
  }

  return <>{children}</>;
};

export default MobileBlocker;
