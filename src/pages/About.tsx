import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import {
  ArrowRight,
  Users,
  MapPin,
  Home as HomeIcon,
  Globe,
  MessageSquare,
  ShoppingBag,
  Shield,
  Lock,
  Megaphone,
  Target,
} from 'lucide-react';
import { cityInfo } from '@data/cityInfo';
import ContentLayout from '@components/common/ContentLayout';

const About = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [heroRef, heroInView] = useInView({ triggerOnce: true, threshold: 0.1 });
  const [statsRef, statsInView] = useInView({ triggerOnce: true, threshold: 0.2 });
  const [whyRef, whyInView] = useInView({ triggerOnce: true, threshold: 0.2 });
  const [featuresRef, featuresInView] = useInView({ triggerOnce: true, threshold: 0.1 });

  const cityStats = [
    {
      icon: Users,
      value: cityInfo.statistics.population.toLocaleString(),
      label: t('home.stats.population'),
    },
    {
      icon: MapPin,
      value: `${cityInfo.statistics.area} km²`,
      label: t('home.stats.totalArea'),
    },
    {
      icon: HomeIcon,
      value: cityInfo.statistics.villages.toString(),
      label: t('home.stats.villages'),
    },
    {
      icon: Globe,
      value: `${cityInfo.statistics.elevation}m`,
      label: t('home.stats.elevation'),
    },
  ];

  const platformFeatures = [
    {
      icon: Lock,
      title: '100% Verified Users',
      description: 'Aadhaar-verified accounts. No fake profiles, no spam. Just real people from your region.',
    },
    {
      icon: Shield,
      title: 'End-to-End Security',
      description: "Your posts and data are protected with industry-standard security measures.",
    },
    {
      icon: MessageSquare,
      title: 'Local Community Feed',
      description: "See what's happening in your circle. Events, announcements, and posts that actually matter to you.",
    },
    {
      icon: ShoppingBag,
      title: 'Marketplace for Local Business',
      description: "Promote your products, services, and jobs to people who'll actually visit your shop.",
    },
    {
      icon: Megaphone,
      title: 'Product Marketing',
      description: 'Business owners can showcase products, post jobs, and reach the entire Humnabad taluk without getting lost in algorithms.',
    },
    {
      icon: Target,
      title: 'Events & Announcements',
      description: 'Never miss local festivals, community events, or important announcements again.',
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
            Welcome to Humnabad
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
          >
            Your Community.<br />
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Not Lost in the Crowd.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed"
          >
            Tired of disappearing in Facebook and Instagram's endless scroll?<br />
            <strong className="text-gray-900">Welcome to Humnabad</strong> - where your voice actually matters.
          </motion.p>
        </motion.section>

        {/* City Statistics */}
        <section ref={statsRef} className="mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={statsInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-3xl font-bold text-gray-900 mb-8 text-center"
          >
            {t('home.stats.title')}
          </motion.h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
                  <div className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</div>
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
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Humnabad?</h2>
            <p className="text-lg text-gray-600">
              Because giant platforms don't care about <em className="text-blue-600 font-semibold not-italic">your</em> neighborhood.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={whyInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-8 mb-8"
          >
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Built for Humnabad, By People Who Care
            </h3>
            <div className="space-y-4 text-gray-700 leading-relaxed">
              <p>
                We're not here to make billions by selling your attention. We're here to give you a platform
                that actually serves <strong className="text-gray-900">your community</strong>. Connect with neighbors, support local businesses,
                and stay informed about what's happening around you—without the noise.
              </p>
              <p>
                This is just the beginning. Help us make Humnabad the place where our community thrives online,
                just like it does offline.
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
            What Makes Us Different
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
            <h2 className="text-3xl font-bold mb-4">Ready to Connect?</h2>
            <p className="text-lg text-blue-100 mb-8 max-w-2xl mx-auto">
              Join your community. Share your stories. Support local businesses.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/feeds')}
                className="group px-8 py-4 bg-white text-blue-600 rounded-lg font-semibold flex items-center justify-center gap-2 hover:shadow-xl hover:scale-105 transition-all duration-300"
              >
                <MessageSquare className="w-5 h-5" />
                Join Community
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => navigate('/marketplace')}
                className="group px-8 py-4 bg-blue-700 text-white rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-blue-800 transition-all duration-300 border border-blue-500"
              >
                <ShoppingBag className="w-5 h-5" />
                Browse Marketplace
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </motion.div>
        </section>

        {/* Footer Note */}
        <div className="text-center text-gray-500 text-sm mb-8">
          <p>Made with ❤️ for the people of Humnabad</p>
          <p className="mt-1">A platform by locals, for locals. No corporate nonsense.</p>
        </div>
      </div>
    </ContentLayout>
  );
};

export default About;
