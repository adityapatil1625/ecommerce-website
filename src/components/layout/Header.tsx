import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HiOutlineHome,
  HiHome,
  HiOutlineInformationCircle,
  HiInformationCircle,
  HiOutlineUser,
  HiUser,
  HiOutlinePlus,
} from 'react-icons/hi2';
import { useAuth } from '@/hooks/useAuth';
import styles from './Header.module.scss';

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const handleCreatePost = () => {
    if (user) {
      navigate('/create-post');
    } else {
      navigate('/login');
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

        <Link to="/about" className={`${styles.navItem} ${isActive('/about') ? styles.active : ''}`}>
          {isActive('/about') ? <HiInformationCircle /> : <HiOutlineInformationCircle />}
          <span>About</span>
        </Link>

        <Link
          to={user ? '/profile' : '/login'}
          className={`${styles.navItem} ${isActive('/profile') ? styles.active : ''}`}
        >
          {isActive('/profile') || isActive('/login') ? <HiUser /> : <HiOutlineUser />}
          <span>Profile</span>
        </Link>
      </nav>
    </>
  );
};

export default Header;
