import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import {
  ArrowRight,
  Users,
  MapPin,
  Home as HomeIcon,
  MessageSquare,
  ShoppingBag,
  Shield,
  Lock,
  Megaphone,
  Target,
  Info,
} from 'lucide-react';
import { cityInfo } from '@data/cityInfo';
import ContentLayout from '@components/common/ContentLayout';
import { useState, useEffect } from 'react';

const About = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [showTooltip, setShowTooltip] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [displayText, setDisplayText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const [heroRef, heroInView] = useInView({ triggerOnce: true, threshold: 0.1 });
  const [statsRef, statsInView] = useInView({ triggerOnce: true, threshold: 0.2 });
  const [whyRef, whyInView] = useInView({ triggerOnce: true, threshold: 0.2 });
  const [featuresRef, featuresInView] = useInView({ triggerOnce: true, threshold: 0.1 });

  // Rotating words animation
  const rotatingWords = t('about.hero.rotatingWords', { returnObjects: true }) as string[];

  // Typewriter effect
  useEffect(() => {
    const currentWord = rotatingWords[currentWordIndex];

    const typingSpeed = 100; // milliseconds per character
    const deletingSpeed = 50;
    const pauseDuration = 2000; // pause before deleting

    if (!isDeleting) {
      // Typing
      if (displayText.length < currentWord.length) {
        const timeout = setTimeout(() => {
          setDisplayText(currentWord.slice(0, displayText.length + 1));
        }, typingSpeed);
        return () => clearTimeout(timeout);
      } else {
        // Pause before deleting
        const timeout = setTimeout(() => {
          setIsDeleting(true);
        }, pauseDuration);
        return () => clearTimeout(timeout);
      }
    } else {
      // Deleting
      if (displayText.length > 0) {
        const timeout = setTimeout(() => {
          setDisplayText(displayText.slice(0, -1));
        }, deletingSpeed);
        return () => clearTimeout(timeout);
      } else {
        // Move to next word
        setIsDeleting(false);
        setCurrentWordIndex((prev) => (prev + 1) % rotatingWords.length);
      }
    }
  }, [displayText, isDeleting, currentWordIndex, rotatingWords]);

  const cityStats = [
    {
      icon: Users,
      value: cityInfo.statistics.population.toLocaleString(),
      label: t('home.stats.population'),
    },
    {
      icon: HomeIcon,
      value: cityInfo.statistics.villages.toString(),
      label: t('home.stats.villages'),
    },
    {
      icon: MapPin,
      value: `${cityInfo.statistics.area} km²`,
      label: t('home.stats.totalArea'),
    },
  ];

  const platformFeatures = [
    {
      icon: Lock,
      title: t('about.features.verifiedUsers.title'),
      description: t('about.features.verifiedUsers.description'),
    },
    {
      icon: Shield,
      title: t('about.features.security.title'),
      description: t('about.features.security.description'),
    },
    {
      icon: MessageSquare,
      title: t('about.features.communityFeed.title'),
      description: t('about.features.communityFeed.description'),
    },
    {
      icon: ShoppingBag,
      title: t('about.features.marketplace.title'),
      description: t('about.features.marketplace.description'),
    },
    {
      icon: Megaphone,
      title: t('about.features.marketing.title'),
      description: t('about.features.marketing.description'),
    },
    {
      icon: Target,
      title: t('about.features.events.title'),
      description: t('about.features.events.description'),
    },
  ];

  return (
    <ContentLayout showSideNav={true}>
      <div className="max-w-5xl mx-auto">
        {/* Hero Section */}
        <motion.section
          ref={heroRef}
          className="mb-16 text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="inline-block mb-4 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium"
          >
            {t('about.hero.badge')}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
            style={{ lineHeight: '1.4' }}
          >
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent inline-block min-w-[240px] md:min-w-[320px]">
              {displayText}
              <span className="animate-pulse">|</span>
            </span>
            <br />
            {t('about.hero.title')}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed"
          >
            {t('about.hero.subtitle1')}<br />
            <strong className="text-gray-900">{t('about.hero.subtitle2')}</strong> - {t('about.hero.subtitle3')}
          </motion.p>
        </motion.section>

        {/* City Statistics */}
        <section ref={statsRef} className="mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={statsInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center mb-8"
          >
            <div className="inline-flex items-center gap-2">
              <h2 className="text-3xl font-bold text-gray-900">
                {t('home.stats.title')}
              </h2>

              {/* Info Icon with Tooltip */}
              <div className="relative">
                <button
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                  onClick={() => setShowTooltip(!showTooltip)}
                  className="text-blue-600 hover:text-blue-700 transition-colors focus:outline-none"
                  aria-label="Data information"
                >
                  <Info className="w-5 h-5" />
                </button>

                {/* Tooltip */}
                {showTooltip && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    transition={{ duration: 0.2 }}
                    className="absolute left-1/2 -translate-x-1/2 top-9 z-10 w-80 bg-gray-900 text-white text-xs rounded-lg p-4 shadow-2xl"
                  >
                    <div className="relative">
                      {/* Arrow */}
                      <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[7px] border-r-[7px] border-b-[7px] border-transparent border-b-gray-900"></div>

                      <p className="leading-relaxed text-gray-100">{t('home.stats.dataNote')}</p>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            {cityStats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={statsInView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow border border-gray-100"
                >
                  <div className="inline-flex p-3 rounded-lg bg-blue-100 text-blue-600 mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900 mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-600">{stat.label}</div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Why Humnabad? */}
        <section ref={whyRef} className="mb-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={whyInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {t('about.why.title')}
            </h2>
            <p className="text-lg text-gray-600">
              {t('about.why.subtitle1')}{' '}
              <em className="text-blue-600 font-semibold not-italic">{t('about.why.subtitle2')}</em>{' '}
              {t('about.why.subtitle3')}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={whyInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-8 mb-8"
          >
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              {t('about.why.missionTitle')}
            </h3>
            <div className="space-y-4 text-gray-700 leading-relaxed">
              <p>
                {t('about.why.missionText1')}{' '}
                <strong className="text-gray-900">{t('about.why.missionText2')}</strong>. {t('about.why.missionText3')}
              </p>
              <p>
                {t('about.why.missionText4')}
              </p>
            </div>
          </motion.div>
        </section>

        {/* Platform Features */}
        <section ref={featuresRef} className="mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={featuresInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-3xl font-bold text-gray-900 mb-8 text-center"
          >
            {t('about.features.title')}
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {platformFeatures.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={featuresInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-all border border-gray-100 hover:border-blue-200"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-2xl">
                        <Icon className="w-6 h-6" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
                      <p className="text-gray-600 text-sm leading-relaxed">{feature.description}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Call to Action */}
        <section className="mb-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl p-10 text-white text-center"
          >
            <h2 className="text-3xl font-bold mb-4">
              {t('about.cta.title')}
            </h2>
            <p className="text-lg text-blue-100 mb-8 max-w-2xl mx-auto">
              {t('about.cta.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/feeds')}
                className="group px-8 py-4 bg-white text-blue-700 rounded-lg font-semibold flex items-center justify-center gap-2 hover:shadow-xl hover:scale-105 transition-all duration-300 shadow-md"
              >
                <MessageSquare className="w-5 h-5" />
                {t('about.cta.joinCommunity')}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => navigate('/marketplace')}
                className="group px-8 py-4 bg-blue-700 text-white rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-blue-800 transition-all duration-300 border border-blue-500"
              >
                <ShoppingBag className="w-5 h-5" />
                {t('about.cta.browseMarketplace')}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </motion.div>
        </section>

        {/* Footer Note */}
        <div className="text-center text-gray-500 text-sm mb-8">
          <p>{t('about.footer.madeWith')}</p>
          <p className="mt-1">{t('about.footer.platformBy')}</p>
        </div>
      </div>
    </ContentLayout>
  );
};

export default About;
