import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import { Language } from '@/types/enums';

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
    <button
      onClick={toggleLanguage}
      className="relative w-14 h-7 flex items-center rounded-full bg-gray-200 shadow-inner transition-all"
    >
      {/* Background text */}
      <div className="absolute w-full flex justify-between text-[10px] font-bold px-2 z-0">
        <span className={`${!isKannada ? 'text-gray-900' : 'text-gray-500'}`}>EN</span>
        <span className={`${isKannada ? 'text-gray-900' : 'text-gray-500'}`}>KN</span>
      </div>

      {/* Sliding Knob showing ACTIVE language */}
      <div
        className={`absolute top-[2px] h-6 w-6 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center shadow-md transition-all duration-300 ${
          isKannada ? 'translate-x-[30px]' : 'translate-x-[3px]'
        }`}
      >
        {isKannada ? 'KN' : 'EN'}
      </div>
    </button>
  );
};

export default LanguageSwitcher;
