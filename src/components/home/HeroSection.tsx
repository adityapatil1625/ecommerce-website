import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import styles from './HeroSection.module.scss';

const HeroSection = () => {
  const { t } = useTranslation();

  return (
    <section className={styles.hero}>
      <div className={styles.heroContent}>
        {/* Welcome badge */}
        <motion.div
          className={styles.welcomeBadge}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {t('home.hero.welcomeTo')}
        </motion.div>

        {/* Main title */}
        <motion.h1
          className={styles.mainTitle}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          {t('home.hero.cityName')}
        </motion.h1>

        {/* Tagline */}
        <motion.p
          className={styles.tagline}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          {t('home.hero.tagline')}
        </motion.p>

        {/* Quick intro */}
        <motion.div
          className={styles.quickIntro}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <p>
            {t('home.hero.quickIntro')}
          </p>
        </motion.div>

        {/* CTA Buttons */}
        <motion.div
          className={styles.ctaButtons}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
        >
          <Link to="/places" className={styles.primaryBtn}>
            {t('home.hero.explorePlaces')}
            <ArrowRight />
          </Link>
          <Link to="/about" className={styles.secondaryBtn}>
            {t('common.learnMore')}
          </Link>
        </motion.div>
      </div>

      {/* Decorative element - non-box background pattern */}
      <div className={styles.decorativePattern} />
    </section>
  );
};

export default HeroSection;
