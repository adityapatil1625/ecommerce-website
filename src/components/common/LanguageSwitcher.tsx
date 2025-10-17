import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Check if translator should be shown based on environment variable
  const showTranslator = import.meta.env.VITE_SHOW_TRANSLATOR === 'true';

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    setShowDropdown(false);
  };

  const currentLanguage = i18n.language || 'en';

  // Don't render if translator is disabled
  if (!showTranslator) {
    return null;
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Translator Icon Button */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="p-2 rounded-full hover:bg-gray-100 transition-all cursor-pointer flex items-center justify-center"
        aria-label="Change language"
        title="Translate"
      >
        <Languages className="w-5 h-5 text-gray-700" />
      </button>

      {/* Dropdown Menu */}
      {showDropdown && (
        <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50 overflow-hidden">
          <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">
            Translate
          </div>

          <button
            onClick={() => changeLanguage('en')}
            className={`w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-gray-50 transition-colors ${
              currentLanguage === 'en' ? 'bg-blue-50 text-blue-900 font-semibold' : 'text-gray-700'
            }`}
          >
            <span>English</span>
            {currentLanguage === 'en' && (
              <svg className="w-4 h-4 text-blue-900" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>

          <button
            onClick={() => changeLanguage('hi')}
            className={`w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-gray-50 transition-colors ${
              currentLanguage === 'hi' ? 'bg-blue-50 text-blue-900 font-semibold' : 'text-gray-700'
            }`}
          >
            <span>हिंदी</span>
            {currentLanguage === 'hi' && (
              <svg className="w-4 h-4 text-blue-900" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>

          <button
            onClick={() => changeLanguage('kn')}
            className={`w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-gray-50 transition-colors ${
              currentLanguage === 'kn' ? 'bg-blue-50 text-blue-900 font-semibold' : 'text-gray-700'
            }`}
          >
            <span>ಕನ್ನಡ</span>
            {currentLanguage === 'kn' && (
              <svg className="w-4 h-4 text-blue-900" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
