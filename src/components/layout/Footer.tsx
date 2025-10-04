import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Logo from '@components/common/Logo';
import { navigationItems } from '@data/navigation';
import styles from './Footer.module.scss';

const Footer = () => {
  const { t, i18n } = useTranslation();
  const currentYear = new Date().getFullYear();

  const mainNavItems = navigationItems.filter(
    (item) => !item.children && item.path !== '/'
  );

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.content}>
          {/* About Section */}
          <div className={styles.section}>
            <Logo size="md" />
            <p className={styles.description}>
              {t('footer.aboutDescription')}
            </p>
          </div>

          {/* Quick Links */}
          <div className={styles.section}>
            <h3 className={styles.heading}>{t('footer.quickLinks')}</h3>
            <ul className={styles.linkList}>
              {mainNavItems.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className={styles.link}>
                    {i18n.language === 'kn' ? item.labelKn : item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect Section */}
          <div className={styles.section}>
            <h3 className={styles.heading}>{t('footer.connect')}</h3>
            <div className={styles.social}>
              <p className={styles.socialText}>
                Follow us on social media for updates
              </p>
              {/* Social media icons placeholder */}
              <div className={styles.socialIcons}>
                <span className={styles.socialIcon}>FB</span>
                <span className={styles.socialIcon}>TW</span>
                <span className={styles.socialIcon}>IG</span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.bottom}>
          <p className={styles.copyright}>
            &copy; {currentYear} {t('footer.copyright')}
          </p>
          <p className={styles.builtWith}>{t('footer.builtWith')}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
