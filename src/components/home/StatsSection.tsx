import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { HiOutlineUsers, HiOutlineMapPin, HiOutlineHome, HiOutlineGlobeAlt } from 'react-icons/hi2';
import { cityInfo } from '@data/cityInfo';
import styles from './StatsSection.module.scss';

const StatsSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  const stats = [
    {
      icon: HiOutlineUsers,
      value: cityInfo.statistics.population.toLocaleString(),
      label: 'Population',
      color: '#F09D22',
    },
    {
      icon: HiOutlineMapPin,
      value: `${cityInfo.statistics.area} km²`,
      label: 'Total Area',
      color: '#A86645',
    },
    {
      icon: HiOutlineHome,
      value: cityInfo.statistics.villages.toString(),
      label: 'Villages',
      color: '#C99A7B',
    },
    {
      icon: HiOutlineGlobeAlt,
      value: `${cityInfo.statistics.elevation}m`,
      label: 'Elevation',
      color: '#4A3027',
    },
  ];

  return (
    <section className={styles.statsSection} ref={ref}>
      <div className={styles.container}>
        <motion.h2
          className={styles.sectionTitle}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          Humnabad at a Glance
        </motion.h2>

        {/* Flowing river layout - stats flow like a river */}
        <div className={styles.riverFlow}>
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            const isEven = index % 2 === 0;

            return (
              <motion.div
                key={stat.label}
                className={`${styles.statRipple} ${isEven ? styles.rippleLeft : styles.rippleRight}`}
                initial={{ opacity: 0, x: isEven ? -50 : 50 }}
                animate={inView ? { opacity: 1, x: 0 } : {}}
                transition={{ duration: 0.6, delay: index * 0.15 }}
              >
                <div className={styles.rippleContent} style={{ '--stat-color': stat.color } as React.CSSProperties}>
                  <div className={styles.iconCircle}>
                    <Icon />
                  </div>
                  <div className={styles.statInfo}>
                    <div className={styles.statValue}>{stat.value}</div>
                    <div className={styles.statLabel}>{stat.label}</div>
                  </div>
                </div>

                {/* Connecting line to next stat */}
                {index < stats.length - 1 && (
                  <div className={styles.connector} />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
