import { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HiOutlineBars3, HiOutlineXMark } from 'react-icons/hi2';
import Logo from '@components/common/Logo';
import LanguageToggle from '@components/common/LanguageToggle';
import { navigationItems } from '@data/navigation';
import styles from './Header.module.scss';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { i18n } = useTranslation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  return (
    <header className={`${styles.header} ${isScrolled ? styles.scrolled : ''}`}>
      <div className={styles.container}>
        <Link to="/" className={styles.logoLink} onClick={closeMenu}>
          <Logo size="md" />
        </Link>

        <button
          className={styles.hamburger}
          onClick={toggleMenu}
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? (
            <HiOutlineXMark className={styles.hamburgerIcon} />
          ) : (
            <HiOutlineBars3 className={styles.hamburgerIcon} />
          )}
        </button>

        <nav className={`${styles.nav} ${isMenuOpen ? styles.open : ''}`}>
          <ul className={styles.navList}>
            {navigationItems.map((item) => (
              <li key={item.path} className={styles.navItem}>
                {item.children ? (
                  <div className={styles.dropdown}>
                    <button className={styles.dropdownToggle}>
                      {i18n.language === 'kn' ? item.labelKn : item.label}
                    </button>
                    <ul className={styles.dropdownMenu}>
                      {item.children.map((child) => (
                        <li key={child.path}>
                          <NavLink
                            to={child.path}
                            className={({ isActive }) =>
                              isActive ? `${styles.navLink} ${styles.active}` : styles.navLink
                            }
                            onClick={closeMenu}
                          >
                            {i18n.language === 'kn' ? child.labelKn : child.label}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      isActive ? `${styles.navLink} ${styles.active}` : styles.navLink
                    }
                    onClick={closeMenu}
                  >
                    {i18n.language === 'kn' ? item.labelKn : item.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>

          <div className={styles.languageToggleWrapper}>
            <LanguageToggle />
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Header;
