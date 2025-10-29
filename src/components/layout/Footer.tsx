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
    <footer className="relative bg-gradient-to-b from-white to-gray-50 mt-20 py-12 px-4 pb-20 md:py-16 md:pb-16">
      {/* Gradient Bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-900 via-blue-600 to-blue-400" />

      <div className="max-w-[1400px] mx-auto">
        {/* Main Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr] gap-12 pb-12 border-b-2 border-gray-200">
          {/* About Section */}
          <div className="flex flex-col gap-4">
            <Logo size="md" />
            <p className="text-sm md:text-base text-gray-600 leading-relaxed max-w-md">
              {t('footer.aboutDescription')}
            </p>
            <div className="flex flex-col gap-3 mt-2">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MapPin className="w-5 h-5 text-blue-900 flex-shrink-0" />
                <span>{t('footer.location')}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Mail className="w-5 h-5 text-blue-900 flex-shrink-0" />
                <span>{t('footer.email')}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Phone className="w-5 h-5 text-blue-900 flex-shrink-0" />
                <span>{t('footer.phone')}</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="flex flex-col gap-4">
            <div className="relative pb-2">
              <h3 className="text-xl font-bold text-gray-900">
                {t('footer.quickLinks')}
              </h3>
              <div className="absolute bottom-0 left-0 w-10 h-0.5 bg-gradient-to-r from-blue-900 to-blue-600 rounded-full" />
            </div>
            <ul className="flex flex-col gap-3 list-none p-0 m-0">
              {mainNavItems.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-sm md:text-base text-gray-600 no-underline inline-block transition-all duration-200 hover:text-blue-900 hover:translate-x-1"
                  >
                    {i18n.language === 'kn' ? item.labelKn : i18n.language === 'hi' ? item.labelHi || item.label : item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect Section */}
          <div className="flex flex-col gap-4">
            <div className="relative pb-2">
              <h3 className="text-xl font-bold text-gray-900">
                {t('footer.connect')}
              </h3>
              <div className="absolute bottom-0 left-0 w-10 h-0.5 bg-gradient-to-r from-blue-900 to-blue-600 rounded-full" />
            </div>
            <p className="text-sm md:text-base text-gray-600 leading-relaxed">
              {t('footer.followSocialMedia')}
            </p>
            <div className="flex gap-3 flex-wrap">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.url}
                    className="flex items-center justify-center w-11 h-11 bg-white border-2 border-gray-300 rounded-lg text-blue-900 text-lg cursor-pointer transition-all duration-300 hover:bg-gradient-to-br hover:from-blue-900 hover:to-blue-600 hover:text-white hover:border-blue-900 hover:-translate-y-1 hover:scale-105 hover:shadow-lg"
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

        {/* Bottom Section - Always Visible */}
        <div className="flex flex-col md:flex-row gap-4 md:gap-0 md:justify-between md:items-center pt-6 text-center md:text-left">
          <p className="text-xs md:text-sm text-gray-600 m-0 flex items-center justify-center md:justify-start gap-2">
            &copy; {currentYear} {t('footer.copyright')}
          </p>
          <p className="text-xs md:text-sm text-gray-600 m-0 flex items-center justify-center md:justify-start gap-2">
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
