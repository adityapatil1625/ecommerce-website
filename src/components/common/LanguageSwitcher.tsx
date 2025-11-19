import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import { Language } from '@/types/enums';
import { motion } from 'framer-motion';

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const showLanguageToggle = import.meta.env.VITE_SHOW_LANGUAGE_TOGGLE === 'true';

  const currentLang = (i18n.language || 'en') as Language;
  const isKannada = currentLang === Language.KANNADA;

  useEffect(() => {
    if (!showLanguageToggle && currentLang !== Language.ENGLISH) {
      i18n.changeLanguage(Language.ENGLISH);
    }
  }, [showLanguageToggle, currentLang, i18n]);

  if (!showLanguageToggle) return null;

  const toggleLanguage = () => {
    i18n.changeLanguage(isKannada ? Language.ENGLISH : Language.KANNADA);
  };

  return (
    <motion.button
      onClick={toggleLanguage}
      whileTap={{ scale: 0.95 }}
      className="group relative px-3 py-1.5 rounded-lg bg-gray-50 shadow-md hover:shadow-lg transition-shadow overflow-hidden"
      aria-label={`Switch to ${isKannada ? 'English' : 'Kannada'}`}
    >

      {/* Active indicator - Sliding underline with rounded edges */}
      <motion.div
        className="absolute bottom-0 left-0 h-0.5 bg-blue-600 rounded-t-full"
        initial={false}
        animate={{ x: isKannada ? '100%' : '0%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{ width: '50%' }}
      />

      {/* Language Letters - Side by side */}
      <div className="relative flex items-center gap-2">
        <motion.div
          animate={{
            color: !isKannada ? '#1e40af' : '#9ca3af',
            fontWeight: !isKannada ? 700 : 500
          }}
          className="text-sm transition-colors duration-200 group-hover:text-blue-700"
        >
          E
        </motion.div>

        <div className="w-px h-4 bg-gray-300" />

        <motion.div
          animate={{
            color: isKannada ? '#1e40af' : '#9ca3af',
            fontWeight: isKannada ? 700 : 500
          }}
          className="text-sm transition-colors duration-200 group-hover:text-blue-700"
        >
          ಕ
        </motion.div>
      </div>
    </motion.button>
  );
};

export default LanguageSwitcher;
