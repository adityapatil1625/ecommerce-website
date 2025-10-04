import { useTranslation } from 'react-i18next';
import styles from './LanguageToggle.module.scss';

const LanguageToggle = () => {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'kn' : 'en';
    i18n.changeLanguage(newLang);
  };

  return (
    <button
      className={styles.toggle}
      onClick={toggleLanguage}
      aria-label="Toggle language"
    >
      <span className={i18n.language === 'en' ? styles.active : ''}>EN</span>
      <span className={styles.divider}>|</span>
      <span className={i18n.language === 'kn' ? styles.active : ''}>KN</span>
    </button>
  );
};

export default LanguageToggle;
