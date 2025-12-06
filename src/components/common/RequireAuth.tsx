import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LogIn, ShieldAlert, Briefcase } from 'lucide-react';
import { useLoginModal } from '@contexts/LoginModalContext';
import styles from './RequireAuth.module.scss';

interface RequireAuthProps {
  type: 'login' | 'business_owner';
}

const RequireAuth = ({ type }: RequireAuthProps) => {
  const { t } = useTranslation();
  const { openLoginModal } = useLoginModal();

  const Icon = type === 'login' ? LogIn : Briefcase;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        {/* Icon */}
        <div className={styles.iconWrapper}>
          <Icon className={styles.icon} />
        </div>

        {/* Title */}
        <h1 className={styles.title}>
          {t(`auth.requireAuth.${type === 'login' ? 'login' : 'businessOwner'}.title`)}
        </h1>

        {/* Description */}
        <p className={styles.description}>
          {t(`auth.requireAuth.${type === 'login' ? 'login' : 'businessOwner'}.description`)}
        </p>

        {/* Action Buttons */}
        <div className={styles.actions}>
          {type === 'login' ? (
            <button
              onClick={openLoginModal}
              className={styles.primaryButton}
            >
              {t('auth.requireAuth.login.buttonText')}
            </button>
          ) : (
            <Link
              to="/business/register"
              className={styles.primaryButton}
            >
              {t('auth.requireAuth.businessOwner.buttonText')}
            </Link>
          )}

          <Link to="/marketplace" className={styles.secondaryButton}>
            {t('nav.browseMarketplace')}
          </Link>
        </div>

        {/* Info for business owners */}
        {type === 'business_owner' && (
          <div className={styles.infoBox}>
            <ShieldAlert size={16} />
            <span>{t('nav.businessReviewTime')}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default RequireAuth;
