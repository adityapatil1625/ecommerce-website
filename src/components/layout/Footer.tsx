import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Heart,
  MapPin,
  Mail,
  Phone
} from 'lucide-react';
import {
  FaFacebookF,
  FaTwitter,
  FaInstagram,
  FaYoutube
} from 'react-icons/fa';
import Logo from '@components/common/Logo';
import { navigationItems } from '@data/navigation';
import styles from './Footer.module.scss';

const Footer = () => {
  const { t, i18n } = useTranslation();
  const currentYear = new Date().getFullYear();

  const mainNavItems = navigationItems.filter(
    (item) => !item.children && item.path !== '/'
  );

  const socialLinks = [
    { icon: FaFacebookF, label: 'Facebook', url: '#' },
    { icon: FaTwitter, label: 'Twitter', url: '#' },
    { icon: FaInstagram, label: 'Instagram', url: '#' },
    { icon: FaYoutube, label: 'YouTube', url: '#' },
  ];

  return (
    <footer className={styles.footer}>
      <div className={styles.gradientBar} />
      <div className={styles.container}>
        <div className={styles.content}>
          {/* About Section */}
          <div className={styles.section}>
            <Logo size="md" />
            <p className={styles.description}>
              {t('footer.aboutDescription')}
            </p>
            <div className={styles.contactInfo}>
              <div className={styles.contactItem}>
                <MapPin className={styles.contactIcon} />
                <span>{t('footer.location')}</span>
              </div>
              <div className={styles.contactItem}>
                <Mail className={styles.contactIcon} />
                <span>{t('footer.email')}</span>
              </div>
              <div className={styles.contactItem}>
                <Phone className={styles.contactIcon} />
                <span>{t('footer.phone')}</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className={styles.section}>
            <h3 className={styles.heading}>{t('footer.quickLinks')}</h3>
            <ul className={styles.linkList}>
              {mainNavItems.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className={styles.link}>
                    {i18n.language === 'kn' ? item.labelKn : i18n.language === 'hi' ? item.labelHi || item.label : item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect Section */}
          <div className={styles.section}>
            <h3 className={styles.heading}>{t('footer.connect')}</h3>
            <p className={styles.socialText}>
              {t('footer.followSocialMedia')}
            </p>
            <div className={styles.socialIcons}>
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.url}
                    className={styles.socialIcon}
                    aria-label={social.label}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        <div className={styles.bottom}>
          <p className={styles.copyright}>
            &copy; {currentYear} {t('footer.copyright')}
          </p>
          <p className={styles.builtWith}>
            {t('footer.madeWithIn', {
              heart: '',
              city: t('home.hero.cityName')
            }).split('{heart}')[0]}
            <Heart className={styles.heartIcon} />
            {t('footer.madeWithIn', {
              heart: '',
              city: t('home.hero.cityName')
            }).split('{city}')[0].split('{heart}')[1]}
            {t('home.hero.cityName')}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
