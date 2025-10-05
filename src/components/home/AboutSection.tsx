import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Link } from 'react-router-dom';
import {
  HiOutlineMapPin,
  HiOutlineFlag,
  HiOutlineGlobeAlt,
  HiOutlineRocketLaunch,
  HiOutlineBookOpen,
  HiOutlineChevronDown,
  HiOutlineChevronUp
} from 'react-icons/hi2';
import { cityInfo } from '@data/cityInfo';
import Button from '@components/common/Button';
import styles from './AboutSection.module.scss';
import { useState } from 'react';

const AboutSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });
  const [historyExpanded, setHistoryExpanded] = useState(false);

  return (
    <section className={styles.about} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2>{t('home.about.title')}</h2>
        </motion.div>

        <div className={styles.content}>
          {/* Section 1: Our Heritage */}
          <motion.div
            className={styles.heritageSection}
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <div className={styles.heritageHeader}>
              <HiOutlineBookOpen className={styles.heritageIcon} />
              <h3>Our Heritage</h3>
            </div>
            <p className={styles.heritageText}>{cityInfo.description}</p>
          </motion.div>

          {/* Section 2: Key Facts */}
          <motion.div
            className={styles.keyFactsSection}
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h3 className={styles.sectionTitle}>Key Facts</h3>
            <div className={styles.factsGrid}>
              <div className={styles.factCard}>
                <div className={styles.factIcon}>
                  <HiOutlineFlag />
                </div>
                <div className={styles.factContent}>
                  <span className={styles.factLabel}>Founded</span>
                  <span className={styles.factValue}>1040 CE</span>
                </div>
              </div>
              <div className={styles.factCard}>
                <div className={styles.factIcon}>
                  <HiOutlineMapPin />
                </div>
                <div className={styles.factContent}>
                  <span className={styles.factLabel}>District</span>
                  <span className={styles.factValue}>{cityInfo.district}, {cityInfo.state}</span>
                </div>
              </div>
              <div className={styles.factCard}>
                <div className={styles.factIcon}>
                  <HiOutlineGlobeAlt />
                </div>
                <div className={styles.factContent}>
                  <span className={styles.factLabel}>Languages</span>
                  <span className={styles.factValue}>{cityInfo.languages.join(', ')}</span>
                </div>
              </div>
              <div className={styles.factCard}>
                <div className={styles.factIcon}>
                  <HiOutlineRocketLaunch />
                </div>
                <div className={styles.factContent}>
                  <span className={styles.factLabel}>Highways</span>
                  <span className={styles.factValue}>{cityInfo.highways.join(', ')}</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Section 3: Rich History */}
          <motion.div
            className={styles.historySection}
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div className={styles.historyHeader}>
              <h3 className={styles.sectionTitle}>Rich History</h3>
              <button
                className={styles.expandButton}
                onClick={() => setHistoryExpanded(!historyExpanded)}
                aria-expanded={historyExpanded}
              >
                {historyExpanded ? (
                  <>
                    <span>Show Less</span>
                    <HiOutlineChevronUp />
                  </>
                ) : (
                  <>
                    <span>Read More</span>
                    <HiOutlineChevronDown />
                  </>
                )}
              </button>
            </div>
            <div className={`${styles.historyContent} ${historyExpanded ? styles.expanded : ''}`}>
              <div className={styles.historyItem}>
                <h4>{t('home.about.history')}</h4>
                <p>{t('home.about.historyText')}</p>
              </div>
            </div>
          </motion.div>

          {/* CTA */}
          <motion.div
            className={styles.ctaSection}
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <Link to="/about">
              <Button variant="primary">{t('common.learnMore')}</Button>
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
