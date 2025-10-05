import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { HiOutlineArrowRight } from 'react-icons/hi2';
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
          Welcome to
        </motion.div>

        {/* Main title */}
        <motion.h1
          className={styles.mainTitle}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          Humnabad
        </motion.h1>

        {/* Tagline */}
        <motion.p
          className={styles.tagline}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          A Heritage City in the Heart of Karnataka
        </motion.p>

        {/* Quick intro */}
        <motion.div
          className={styles.quickIntro}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <p>
            Discover the spiritual and cultural richness of Humnabad, home to magnificent temples,
            vibrant markets, and warm hospitality. A perfect blend of ancient heritage and modern living.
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
            Explore Places
            <HiOutlineArrowRight />
          </Link>
          <Link to="/about" className={styles.secondaryBtn}>
            Learn More
          </Link>
        </motion.div>
      </div>

      {/* Decorative element - non-box background pattern */}
      <div className={styles.decorativePattern} />
    </section>
  );
};

export default HeroSection;
