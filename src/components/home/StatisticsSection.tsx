import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import {
  HiOutlineUsers,
  HiOutlineBuildingOffice2,
  HiOutlineMapPin,
  HiOutlineChartBarSquare,
} from 'react-icons/hi2';
import { cityInfo } from '@data/cityInfo';
import styles from './StatisticsSection.module.scss';

const StatisticsSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  const stats = [
    {
      value: cityInfo.statistics.population.toLocaleString(),
      label: t('home.stats.population'),
      icon: HiOutlineUsers,
      color: 'primary',
    },
    {
      value: cityInfo.statistics.villages,
      label: t('home.stats.villages'),
      icon: HiOutlineBuildingOffice2,
      color: 'secondary',
    },
    {
      value: cityInfo.statistics.area,
      label: t('home.stats.area'),
      icon: HiOutlineMapPin,
      color: 'accent',
    },
    {
      value: cityInfo.statistics.elevation,
      label: t('home.stats.elevation'),
      icon: HiOutlineChartBarSquare,
      color: 'primary',
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
      },
    },
  };

  return (
    <section className={styles.statistics} ref={ref}>
      <div className={styles.container}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className={styles.header}
        >
          <h2>{t('home.stats.title')}</h2>
        </motion.div>

        <motion.div
          className={styles.statsGrid}
          variants={containerVariants}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={index}
                className={`${styles.statCard} ${styles[stat.color]}`}
                variants={itemVariants}
                whileHover={{ y: -8, scale: 1.02, transition: { duration: 0.3 } }}
              >
                <div className={styles.statIconWrapper}>
                  <Icon className={styles.statIcon} />
                </div>
                <div className={styles.statValue}>{stat.value}</div>
                <div className={styles.statLabel}>{stat.label}</div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
};

export default StatisticsSection;
