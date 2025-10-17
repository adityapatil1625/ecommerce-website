import { useTranslation } from 'react-i18next';
import styles from './Logo.module.scss';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const Logo = ({ size = 'md' }: LogoProps) => {
  const { t } = useTranslation();

  return (
    <div className={`${styles.logo} ${styles[size]}`}>
      <span className={styles.text}>{t('home.hero.cityName').toUpperCase()}</span>
    </div>
  );
};

export default Logo;
