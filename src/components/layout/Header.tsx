import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HiOutlineHome,
  HiHome,
  HiOutlineInformationCircle,
  HiInformationCircle,
  HiOutlinePlus,
  HiOutlineShoppingBag,
  HiShoppingBag,
  HiOutlineUser,
  HiUser,
  HiChevronUp,
  HiArrowRightOnRectangle,
  HiUserCircle,
} from 'react-icons/hi2';
import { useAuth } from '@hooks/useAuth';
import { UserRole, getRoleBadgeColor } from '@/types/enums';
import LoginModal from '@components/auth/LoginModal';
import RegistrationForm from '@components/auth/RegistrationForm';
import styles from './Header.module.scss';

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, hasAdminAccess, logout } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);
  const [redirectAfterAuth, setRedirectAfterAuth] = useState<string | null>(null);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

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

  const handleLogout = async () => {
    await logout();
    setShowProfileDropdown(false);
    navigate('/');
  };

  const handleManageProfile = () => {
    setShowProfileDropdown(false);
    navigate('/profile');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      {/* ========================================
          MOBILE TOP HEADER
          ======================================== */}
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

      {/* ========================================
          DESKTOP FLOATING CREATE BUTTON
          ======================================== */}
      <button className={styles.floatingCreateBtn} onClick={handleCreatePost} title="Create Post">
        <HiOutlinePlus />
      </button>

      {/* ========================================
          DESKTOP SIDEBAR
          ======================================== */}
      <div className={styles.desktopHeader}>
        {/* Logo Section */}
        <Link to="/" className={styles.sidebarLogo}>
          <div className={styles.logoIcon}>H</div>
          <span className={styles.logo}>Humnabad</span>
        </Link>

        {/* Navigation */}
        <nav className={styles.desktopNav}>
          <Link to="/" className={`${styles.desktopNavItem} ${isActive('/') ? styles.active : ''}`}>
            {isActive('/') ? <HiHome /> : <HiOutlineHome />}
            <span>Feed</span>
          </Link>

          <Link to="/marketplace" className={`${styles.desktopNavItem} ${isActive('/marketplace') ? styles.active : ''}`}>
            {isActive('/marketplace') ? <HiShoppingBag /> : <HiOutlineShoppingBag />}
            <span>Marketplace</span>
          </Link>

          <Link to="/about" className={`${styles.desktopNavItem} ${isActive('/about') ? styles.active : ''}`}>
            {isActive('/about') ? <HiInformationCircle /> : <HiOutlineInformationCircle />}
            <span>About</span>
          </Link>
        </nav>

        {/* Profile Section - Bottom of Sidebar */}
        <div className={styles.profileSection}>
          {/* Profile Dropdown Menu */}
          <div className={`${styles.profileDropdown} ${showProfileDropdown ? styles.open : ''}`}>
            <button className={styles.profileDropdownItem} onClick={handleManageProfile}>
              <HiUserCircle />
              <span>Profile</span>
            </button>
            {hasAdminAccess && (
              <button
                className={styles.profileDropdownItem}
                onClick={() => {
                  setShowProfileDropdown(false);
                  navigate('/admin');
                }}
                style={{ color: '#1E3A8A', fontWeight: '600' }}
              >
                <HiOutlineHome />
                <span>Admin</span>
              </button>
            )}
            <button className={`${styles.profileDropdownItem} ${styles.danger}`} onClick={handleLogout}>
              <HiArrowRightOnRectangle />
              <span>Logout</span>
            </button>
          </div>

          {/* Profile Button */}
          {isAuthenticated && user ? (
            <button
              className={styles.profileButton}
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
            >
              <div className={styles.profileAvatar}>
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.name} />
                ) : (
                  user.name?.charAt(0)?.toUpperCase() || 'U'
                )}
              </div>
              <div className={styles.profileInfo}>
                <span className={styles.profileName}>{user.name || 'User'}</span>
                <span className={styles.profileStatus}>
                  {(() => {
                    const userRole = user.role || (user.isAdmin ? UserRole.ADMIN : UserRole.USER);
                    return userRole.charAt(0).toUpperCase() + userRole.slice(1);
                  })()}
                </span>
              </div>
              <HiChevronUp className={`${styles.profileDropdownIcon} ${showProfileDropdown ? styles.open : ''}`} />
            </button>
          ) : (
            <button
              className={styles.profileButton}
              onClick={() => setShowLogin(true)}
            >
              <div className={styles.profileAvatar}>
                <HiUser />
              </div>
              <div className={styles.profileInfo}>
                <span className={styles.profileName}>Sign In</span>
                <span className={styles.profileStatus}>Get started</span>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* ========================================
          MOBILE BOTTOM NAVIGATION
          ======================================== */}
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

      {/* ========================================
          MODALS
          ======================================== */}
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
