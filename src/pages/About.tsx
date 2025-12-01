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
} from 'lucide-react';
import { cityInfo } from '@data/cityInfo';
import ContentLayout from '@components/common/ContentLayout';
import { useState, useEffect } from 'react';

const About = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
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
      icon: Megaphone,
      title: t('about.features.marketing.title'),
      description: t('about.features.marketing.description'),
    },
  ];

  return (
    <ContentLayout showSideNav={true}>
      <div className="max-w-5xl mx-auto px-3 md:px-0">
        {/* Hero Section */}
        <motion.section
          ref={heroRef}
          className="mb-8 md:mb-12 text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="inline-block mb-3 md:mb-4 px-3 md:px-4 py-1.5 md:py-2 bg-blue-100 text-blue-700 rounded-full text-xs md:text-sm font-medium"
          >
            {t('about.hero.badge')}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-2xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-4 md:mb-6"
            style={{ lineHeight: '1.4' }}
          >
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent inline-block min-w-[180px] md:min-w-[240px] lg:min-w-[320px]">
              {displayText}
              <span className="animate-pulse">|</span>
            </span>
            <br />
            <span className="text-xl md:text-2xl lg:text-3xl">{t('about.hero.title')}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-sm md:text-base lg:text-lg text-gray-600 mb-6 md:mb-8 max-w-2xl mx-auto leading-relaxed px-2"
          >
            {t('about.hero.subtitle1')}<br />
            {t('about.hero.subtitle2')} - {t('about.hero.subtitle3')}
          </motion.p>
        </motion.section>

        {/* City Statistics */}
        <section ref={statsRef} className="mb-8 md:mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={statsInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center mb-4 md:mb-8"
          >
            <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-700">
              {t('home.stats.title')}
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 max-w-3xl mx-auto">
            {cityStats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={statsInView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="bg-white rounded-xl p-4 md:p-5 shadow-sm hover:shadow-md transition-all duration-200 border border-gray-100"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Icon className="w-6 h-6 md:w-7 md:h-7" strokeWidth={2} />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 overflow-hidden">
                      <div className="text-xl md:text-2xl font-bold text-gray-900 mb-0.5 truncate">
                        {stat.value}
                      </div>
                      <div className="text-xs md:text-sm text-gray-600 font-medium">{stat.label}</div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Our Mission */}
        <section ref={whyRef} className="mb-8 md:mb-12">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={whyInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-purple-50 to-blue-50 rounded-2xl md:rounded-3xl p-6 md:p-10 border border-blue-100 shadow-lg"
          >
            {/* Decorative Background Elements */}
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-blue-200/30 to-purple-200/30 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-purple-200/30 to-blue-200/30 rounded-full blur-3xl" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gradient-to-br from-blue-100/20 to-purple-100/20 rounded-full blur-3xl" />

            {/* Content */}
            <div className="relative">
              {/* Header */}
              <div className="text-center mb-6 md:mb-8">
                <h2 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-600 mb-3 md:mb-4">
                  {t('about.why.title')}
                </h2>
                <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
                  {t('about.why.subtitle1')}{' '}
                  <span className="text-blue-600 font-medium">{t('about.why.subtitle2')}</span>{' '}
                  {t('about.why.subtitle3')}
                </p>
              </div>

              {/* Divider */}
              <div className="h-px bg-gradient-to-r from-transparent via-blue-300 to-transparent mb-6 md:mb-8" />

              {/* Mission Statement */}
              <div className="bg-white/60 backdrop-blur-sm rounded-xl p-5 md:p-6 border border-white/80 shadow-sm">
                <h3 className="text-lg md:text-xl font-bold text-gray-800 mb-3 md:mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-gradient-to-b from-blue-500 to-purple-600 rounded-full"></span>
                  {t('about.why.missionTitle')}
                </h3>
                <p className="text-sm md:text-base text-gray-700 leading-relaxed">
                  {t('about.why.missionText1')} {t('about.why.missionText2')}. {t('about.why.missionText3')} {t('about.why.missionText4')}
                </p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Platform Features */}
        <section ref={featuresRef} className="mb-8 md:mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={featuresInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-700 mb-4 md:mb-6 text-center"
          >
            {t('about.features.title')}
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
            {platformFeatures.map((feature, index) => {
              const Icon = feature.icon;
              const gradients = [
                'from-blue-500 to-cyan-600',
                'from-purple-500 to-pink-600',
                'from-green-500 to-emerald-600',
                'from-orange-500 to-red-600',
              ];
              const shadowColors = [
                'shadow-blue-500/30',
                'shadow-purple-500/30',
                'shadow-green-500/30',
                'shadow-orange-500/30',
              ];
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={featuresInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="group bg-white rounded-2xl p-5 md:p-6 shadow-md hover:shadow-2xl transition-all duration-300 border border-gray-200 hover:border-blue-300 hover:-translate-y-1"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className={`w-12 h-12 md:w-14 md:h-14 rounded-xl bg-gradient-to-br ${gradients[index]} shadow-lg ${shadowColors[index]} text-white flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                        <Icon className="w-6 h-6 md:w-7 md:h-7" strokeWidth={2.5} />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-base md:text-lg font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">{feature.title}</h3>
                      <p className="text-gray-600 text-sm md:text-base leading-relaxed">{feature.description}</p>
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
            className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl md:rounded-2xl p-6 md:p-10 text-white text-center"
          >
            <h2 className="text-xl md:text-2xl lg:text-3xl font-bold mb-3 md:mb-4 text-white">
              {t('about.cta.title')}
            </h2>
            <p className="text-sm md:text-base lg:text-lg text-blue-100 mb-6 md:mb-8 max-w-2xl mx-auto px-2">
              {t('about.cta.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center">
              <button
                onClick={() => navigate('/feeds')}
                className="group px-6 md:px-8 py-3 md:py-4 bg-white/20 text-white rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-white/30 hover:scale-105 transition-all duration-300 backdrop-blur-sm border border-white/30 text-sm md:text-base"
              >
                <MessageSquare className="w-4 h-4 md:w-5 md:h-5" />
                {t('about.cta.joinCommunity')}
                <ArrowRight className="w-4 h-4 md:w-5 md:h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => navigate('/marketplace')}
                className="group px-6 md:px-8 py-3 md:py-4 bg-blue-700 text-white rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-blue-800 transition-all duration-300 border border-blue-500 text-sm md:text-base"
              >
                <ShoppingBag className="w-4 h-4 md:w-5 md:h-5" />
                {t('about.cta.browseMarketplace')}
                <ArrowRight className="w-4 h-4 md:w-5 md:h-5 group-hover:translate-x-1 transition-transform" />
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
