import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { Language } from '@/types/enums';
import englishTranslations from '@/locales/english.json';
import kannadaTranslations from '@/locales/kannada.json';

// Get saved language from localStorage or default to English
const savedLanguage = typeof window !== 'undefined'
  ? localStorage.getItem('language') || Language.ENGLISH
  : Language.ENGLISH;

// Validate saved language
const isValidLanguage = (lang: string): lang is Language => {
  return Object.values(Language).includes(lang as Language);
};

const initialLanguage = isValidLanguage(savedLanguage) ? savedLanguage : Language.ENGLISH;

i18n
  .use(initReactI18next)
  .init({
    resources: {
      [Language.ENGLISH]: {
        translation: englishTranslations,
      },
      [Language.KANNADA]: {
        translation: kannadaTranslations,
      },
    },
    lng: initialLanguage,
    fallbackLng: Language.ENGLISH,
    interpolation: {
      escapeValue: false, // React already escapes values
    },
    react: {
      useSuspense: false,
    },
  });

// Save language preference to localStorage when changed
i18n.on('languageChanged', (lng) => {
  if (isValidLanguage(lng)) {
    localStorage.setItem('language', lng);
    document.documentElement.lang = lng;
  }
});

export default i18n;
