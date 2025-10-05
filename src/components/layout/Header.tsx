import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HiOutlineHome,
  HiHome,
  HiOutlineInformationCircle,
  HiInformationCircle,
  HiOutlineUser,
  HiUser,
  HiOutlinePlus,
  HiOutlineShoppingBag,
  HiShoppingBag,
} from 'react-icons/hi2';
import { useAuth } from '@hooks/useAuth';
import LoginModal from '@components/auth/LoginModal';
import RegistrationForm from '@components/auth/RegistrationForm';
import styles from './Header.module.scss';

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);
  const [redirectAfterAuth, setRedirectAfterAuth] = useState<string | null>(null);

  const handleCreatePost = () => {
    if (isAuthenticated) {
      // Check if user has completed profile
      if (user && !user.location) {
        setRedirectAfterAuth('/create-post');
        setShowRegistration(true);
      } else {
        navigate('/create-post');
      }
    } else {
      // User not logged in
      setRedirectAfterAuth('/create-post');
      setShowLogin(true);
    }
  };

  const handleLoginSuccess = () => {
    // Check if user needs to complete profile
    if (user && !user.location) {
      setShowRegistration(true);
    } else if (redirectAfterAuth) {
      navigate(redirectAfterAuth);
      setRedirectAfterAuth(null);
    }
  };

  const handleRegistrationSuccess = () => {
    if (redirectAfterAuth) {
      navigate(redirectAfterAuth);
      setRedirectAfterAuth(null);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      {/* Minimal top header */}
      <header className={styles.header}>
        <div className={styles.container}>
          <Link to="/" className={styles.logo}>
            Humnabad
          </Link>

          <button className={styles.createBtn} onClick={handleCreatePost}>
            <HiOutlinePlus />
            <span>Post</span>
          </button>
        </div>
      </header>

      {/* Bottom navigation bar - mobile first */}
      <nav className={styles.bottomNav}>
        <Link to="/" className={`${styles.navItem} ${isActive('/') ? styles.active : ''}`}>
          {isActive('/') ? <HiHome /> : <HiOutlineHome />}
          <span>Feed</span>
        </Link>

        <Link to="/marketplace" className={`${styles.navItem} ${isActive('/marketplace') ? styles.active : ''}`}>
          {isActive('/marketplace') ? <HiShoppingBag /> : <HiOutlineShoppingBag />}
          <span>Market</span>
        </Link>

        <button
          className={`${styles.navItem} ${isActive('/profile') ? styles.active : ''}`}
          onClick={() => {
            if (isAuthenticated) {
              navigate('/profile');
            } else {
              setShowLogin(true);
            }
          }}
        >
          {isActive('/profile') ? <HiUser /> : <HiOutlineUser />}
          <span>Profile</span>
        </button>
      </nav>

      {/* Modals */}
      <LoginModal
        isOpen={showLogin}
        onClose={() => setShowLogin(false)}
        onSuccess={handleLoginSuccess}
      />
      <RegistrationForm
        isOpen={showRegistration}
        onClose={() => setShowRegistration(false)}
        onSuccess={handleRegistrationSuccess}
        redirectPath={redirectAfterAuth || undefined}
      />
    </>
  );
};

export default Header;
