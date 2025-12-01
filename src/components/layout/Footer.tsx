import { useTranslation } from 'react-i18next';
import {
  Mail,
  Phone,
  Heart,
  MapPin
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
    <footer className="bg-gradient-to-b from-gray-50 to-white mt-0">
      <div className="max-w-[1400px] mx-auto px-4 md:px-6">
        {/* Made with Love - Top Center */}
        <div className="pb-4">
          <p className="text-xs text-gray-500 m-0 flex items-center justify-center gap-1.5">
            <span>{t('footer.madeWithFor', { heart: '', city: '' }).split('{heart}')[0].trim()}</span>
            <Heart className="w-3 h-3 text-red-500 animate-[heartBeat_1.5s_ease-in-out_infinite] inline-block flex-shrink-0" />
            <span>
              {t('footer.madeWithFor', { heart: '', city: '' }).split('{city}')[0].split('{heart}')[1].trim()}
              {' '}{t('home.hero.cityName')}
            </span>
          </p>
        </div>

        {/* Decorative Divider */}
        <div className="h-0.5 bg-gradient-to-r from-transparent via-blue-600 to-transparent opacity-60" />

        {/* Main Footer Content */}
        <div className="py-8">
          {/* Primary Content Row */}
          <div className="flex flex-col md:flex-row justify-evenly gap-6 md:gap-12">
            {/* Brand & Tagline - Desktop Only */}
            <div className="hidden md:flex flex-col items-start gap-2">
              <div className="flex items-center justify-start gap-2 w-full">
                <MapPin className="w-5 h-5 text-blue-600" strokeWidth={2} />
                <h3 className="text-base font-bold text-gray-900">
                  {t('home.hero.cityName')}
                </h3>
              </div>
              <p className="text-xs text-gray-600 text-left leading-relaxed max-w-xs">
                {t('footer.aboutDescription')}
              </p>
            </div>

            {/* Contact & Social - Side by Side on Mobile */}
            <div className="flex flex-row md:contents justify-around md:justify-center gap-4 md:gap-8">
              {/* Contact Information */}
              <div className="flex flex-col items-start gap-2">
                <h4 className="text-sm font-semibold text-gray-900">
                  {t('footer.connect')}
                </h4>
                <div className="flex flex-col gap-2 items-start">
                  <a
                    href={`mailto:${t('footer.email')}`}
                    className="group flex items-center justify-start gap-2 text-sm text-gray-600 hover:text-blue-600 transition-all duration-200"
                  >
                    <Mail className="w-3.5 h-3.5 text-blue-600" strokeWidth={2} />
                    <span className="font-medium">{t('footer.email')}</span>
                  </a>
                  <a
                    href={`tel:${t('footer.phone').replace(/\s/g, '')}`}
                    className="group flex items-center justify-start gap-2 text-sm text-gray-600 hover:text-blue-600 transition-all duration-200"
                  >
                    <Phone className="w-3.5 h-3.5 text-blue-600" strokeWidth={2} />
                    <span className="font-medium">{t('footer.phone')}</span>
                  </a>
                </div>
              </div>

              {/* Social Media */}
              <div className="flex flex-col items-center md:items-start gap-2">
                <h4 className="text-sm font-semibold text-gray-900">
                  Follow Us
                </h4>
                <div className="flex gap-4 items-center justify-center md:justify-start">
                  {socialLinks.map((social) => {
                    const Icon = social.icon;
                    const isInstagram = social.label === 'Instagram';
                    const isFacebook = social.label === 'Facebook';

                    return (
                      <a
                        key={social.label}
                        href={social.url}
                        className={`text-2xl transition-all duration-300 hover:scale-110 hover:-translate-y-0.5 ${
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
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-200 opacity-30" />

        {/* Copyright - Bottom Center */}
        <div className="py-4 text-center">
          <p className="text-xs text-gray-500 m-0">
            &copy; {currentYear} {t('footer.copyright')}
          </p>
        </div>
      </div>

      {/* Mobile Bottom Padding for Navigation */}
      <div className="h-20 md:h-0" />

      {/* Keyframe animation for heart */}
      <style>{`
        @keyframes heartBeat {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.15);
          }
        }
      `}</style>
    </footer>
  );
};

export default Footer;
