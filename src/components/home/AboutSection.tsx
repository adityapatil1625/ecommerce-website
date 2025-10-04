import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Link } from 'react-router-dom';
import { cityInfo } from '@data/cityInfo';
import Button from '@components/common/Button';
import styles from './AboutSection.module.scss';

const AboutSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  return (
    <section className={styles.about} ref={ref}>
      <div className={styles.container}>
        <div className={styles.content}>
          <motion.div
            className={styles.textContent}
            initial={{ opacity: 0, x: -30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <h2>{t('home.about.title')}</h2>
            <p className={styles.description}>{cityInfo.description}</p>

            <div className={styles.highlights}>
              <div className={styles.highlight}>
                <h4>{t('home.about.history')}</h4>
                <p>{t('home.about.historyText')}</p>
              </div>
            </div>

            <div className={styles.metadata}>
              <div className={styles.metaItem}>
                <strong>District:</strong> {cityInfo.district}
              </div>
              <div className={styles.metaItem}>
                <strong>State:</strong> {cityInfo.state}
              </div>
              <div className={styles.metaItem}>
                <strong>Highways:</strong> {cityInfo.highways.join(', ')}
              </div>
              <div className={styles.metaItem}>
                <strong>Languages:</strong> {cityInfo.languages.join(', ')}
              </div>
            </div>

            <Link to="/about">
              <Button variant="outline">{t('common.learnMore')}</Button>
            </Link>
          </motion.div>

          <motion.div
            className={styles.visualContent}
            initial={{ opacity: 0, x: 30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className={styles.imageGrid}>
              <div className={styles.gridItem}>
                <div className={styles.placeholderImage}>
                  <span>🕉️</span>
                  <p>Ancient Temples</p>
                </div>
              </div>
              <div className={styles.gridItem}>
                <div className={styles.placeholderImage}>
                  <span>🏰</span>
                  <p>Historic Forts</p>
                </div>
              </div>
              <div className={styles.gridItem}>
                <div className={styles.placeholderImage}>
                  <span>🌾</span>
                  <p>Rural Heritage</p>
                </div>
              </div>
              <div className={styles.gridItem}>
                <div className={styles.placeholderImage}>
                  <span>🎭</span>
                  <p>Cultural Events</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
