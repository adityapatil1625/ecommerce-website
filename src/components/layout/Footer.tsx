import { useTranslation } from 'react-i18next';
import {
  Heart,
  Mail,
  Phone
} from 'lucide-react';
import {
  FaFacebookF,
  FaInstagram
} from 'react-icons/fa';

const Footer = () => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  const socialLinks = [
    { icon: FaInstagram, label: 'Instagram', url: '#' },
    { icon: FaFacebookF, label: 'Facebook', url: '#' },
  ];

  return (
    <footer className="relative bg-white mt-0 pt-2 px-4 pb-20 md:mt-0 md:pt-2 md:pb-6">
      {/* Gradient Border */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-900 via-blue-600 to-blue-400" />

      <div className="max-w-[1400px] mx-auto">
        {/* Main Content - Above HR */}
        <div className="relative flex flex-col md:flex-row justify-between items-center gap-2 pt-1 pb-1.5">
          {/* Contact Info - Left */}
          <div className="flex flex-col gap-2.5 items-center md:items-start md:flex-1">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Mail className="w-4 h-4 text-blue-900 flex-shrink-0" strokeWidth={1.5} />
              <span>{t('footer.email')}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Phone className="w-4 h-4 text-blue-900 flex-shrink-0" strokeWidth={1.5} />
              <span>{t('footer.phone')}</span>
            </div>
          </div>

          {/* Made with love - Absolute Center */}
          <p className="text-xs text-gray-600 m-0 flex items-center justify-center gap-2 md:absolute md:left-1/2 md:-translate-x-1/2">
            <span>
              {t('footer.madeWithIn', {
                heart: '',
                city: t('home.hero.cityName')
              }).split('{heart}')[0]}
            </span>
            <Heart className="w-4 h-4 text-red-500 animate-[heartBeat_1.5s_ease-in-out_infinite]" />
            <span>
              {t('footer.madeWithIn', {
                heart: '',
                city: t('home.hero.cityName')
              }).split('{city}')[0].split('{heart}')[1]}
              {t('home.hero.cityName')}
            </span>
          </p>

          {/* Social Links - Right */}
          <div className="flex gap-3 md:flex-1 md:justify-end items-center">
            {socialLinks.map((social) => {
              const Icon = social.icon;
              const isInstagram = social.label === 'Instagram';
              const isFacebook = social.label === 'Facebook';

              return (
                <a
                  key={social.label}
                  href={social.url}
                  className={`text-2xl cursor-pointer transition-all duration-300 hover:scale-110 ${
                    isInstagram
                      ? 'text-pink-600 hover:text-pink-700'
                      : isFacebook
                      ? 'text-[#1877F2] hover:text-[#0C63D4]'
                      : ''
                  }`}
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

        {/* Divider */}
        <div className="flex justify-center mt-2">
          <div className="border-b border-gray-200 opacity-30 w-1/2 md:w-1/3"></div>
        </div>

        {/* Copyright - Below HR */}
        <div className="pt-2 text-center">
          <p className="text-xs text-gray-600 m-0">
            &copy; {currentYear} {t('footer.copyright')}
          </p>
        </div>
      </div>

      {/* Keyframe animation for heart - adding via style tag since Tailwind doesn't have this built-in */}
      <style>{`
        @keyframes heartBeat {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.1);
          }
        }
      `}</style>
    </footer>
  );
};

export default Footer;
