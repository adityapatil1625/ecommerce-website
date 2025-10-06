import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { LogIn, ShieldAlert, Briefcase } from 'lucide-react';
import { UserRole } from '@/types/enums';
import styles from './RequireAuth.module.scss';

interface RequireAuthProps {
  type: 'login' | 'business_owner';
}

const RequireAuth = ({ type }: RequireAuthProps) => {
  const { i18n } = useTranslation();
  const location = useLocation();
  const currentLanguage = i18n.language as 'en' | 'kn';

  const messages = {
    login: {
      icon: LogIn,
      title: {
        en: 'Login Required',
        kn: 'ಲಾಗಿನ್ ಅಗತ್ಯವಿದೆ',
      },
      description: {
        en: 'You need to be logged in to access this feature.',
        kn: 'ಈ ವೈಶಿಷ್ಟ್ಯವನ್ನು ಪ್ರವೇಶಿಸಲು ನೀವು ಲಾಗಿನ್ ಆಗಿರಬೇಕು.',
      },
      buttonText: {
        en: 'Login / Register',
        kn: 'ಲಾಗಿನ್ / ನೋಂದಣಿ',
      },
      buttonLink: '/profile',
    },
    business_owner: {
      icon: Briefcase,
      title: {
        en: 'Business Account Required',
        kn: 'ವ್ಯಾಪಾರ ಖಾತೆ ಅಗತ್ಯವಿದೆ',
      },
      description: {
        en: 'Only registered business owners can create marketplace listings. Register your business to start selling.',
        kn: 'ನೋಂದಾಯಿತ ವ್ಯಾಪಾರ ಮಾಲೀಕರು ಮಾತ್ರ ಮಾರುಕಟ್ಟೆ ಪಟ್ಟಿಗಳನ್ನು ರಚಿಸಬಹುದು. ಮಾರಾಟ ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ವ್ಯಾಪಾರವನ್ನು ನೋಂದಾಯಿಸಿ.',
      },
      buttonText: {
        en: 'Register Business',
        kn: 'ವ್ಯಾಪಾರ ನೋಂದಣಿ',
      },
      buttonLink: '/profile', // Will show business registration option in profile
    },
  };

  const config = messages[type];
  const Icon = config.icon;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.iconWrapper}>
          <Icon className={styles.icon} />
        </div>

        <h1 className={styles.title}>{config.title[currentLanguage]}</h1>

        <p className={styles.description}>{config.description[currentLanguage]}</p>

        <div className={styles.actions}>
          <Link
            to={config.buttonLink}
            state={{ from: location.pathname, openAuth: type }}
            className={styles.primaryButton}
          >
            {config.buttonText[currentLanguage]}
          </Link>

          <Link to="/marketplace" className={styles.secondaryButton}>
            {currentLanguage === 'en' ? 'Browse Marketplace' : 'ಮಾರುಕಟ್ಟೆಯನ್ನು ವೀಕ್ಷಿಸಿ'}
          </Link>
        </div>

        {type === 'business_owner' && (
          <div className={styles.infoBox}>
            <ShieldAlert size={16} />
            <span>
              {currentLanguage === 'en'
                ? 'Business registrations are reviewed by our team within 24-48 hours.'
                : 'ವ್ಯಾಪಾರ ನೋಂದಣಿಗಳನ್ನು ನಮ್ಮ ತಂಡವು 24-48 ಗಂಟೆಗಳಲ್ಲಿ ಪರಿಶೀಲಿಸುತ್ತದೆ.'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default RequireAuth;
