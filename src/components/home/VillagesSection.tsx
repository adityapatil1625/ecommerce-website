import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Link } from 'react-router-dom';
import { villages } from '@data/villages';
import Button from '@components/common/Button';
import styles from './VillagesSection.module.scss';

const VillagesSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  // Get first 8 villages to showcase
  const showcaseVillages = villages.slice(0, 8);

  return (
    <section className={styles.villages} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2>{t('home.villages.title')}</h2>
          <p>{t('home.villages.subtitle', { count: villages.length })}</p>
        </motion.div>

        <motion.div
          className={styles.villagesGrid}
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          {showcaseVillages.map((village, index) => (
            <motion.div
              key={village.id}
              className={styles.villageCard}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={inView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.5, delay: 0.1 * index }}
              whileHover={{ y: -5 }}
            >
              <Link to={`/villages/${village.slug}`} className={styles.villageLink}>
                <div className={styles.villageIcon}>🏘️</div>
                <h4 className={styles.villageName}>{village.name}</h4>
                {village.nearestTown && (
                  <p className={styles.villageInfo}>
                    Near: {village.nearestTown}
                  </p>
                )}
              </Link>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          className={styles.footer}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <Link to="/villages">
            <Button variant="primary">
              {t('home.villages.explore')}
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default VillagesSection;
