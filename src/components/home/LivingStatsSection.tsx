import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import styles from './LivingStatsSection.module.scss';

interface Statistic {
  label: string;
  value: string;
  unit: string;
  inscription: string;
}

const statistics: Statistic[] = [
  {
    label: 'Population',
    value: '332,362',
    unit: 'Citizens',
    inscription: 'Living Heritage',
  },
  {
    label: 'Area',
    value: '1,164',
    unit: 'sq km',
    inscription: 'Sacred Lands',
  },
  {
    label: 'Villages',
    value: '86',
    unit: 'Communities',
    inscription: 'United Souls',
  },
  {
    label: 'Elevation',
    value: '458',
    unit: 'meters',
    inscription: 'Above Sea',
  },
];

const LivingStatsSection = () => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  return (
    <section className={styles.stats} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
        >
          <h2 className={styles.title}>Living Statistics</h2>
          <p className={styles.subtitle}>Carved in Stone, Written in Time</p>
        </motion.div>

        <div className={styles.tabletsGrid}>
          {statistics.map((stat, index) => (
            <motion.div
              key={index}
              className={styles.stoneTablet}
              initial={{ opacity: 0, y: 50, rotateX: -20 }}
              animate={inView ? { opacity: 1, y: 0, rotateX: 0 } : {}}
              transition={{
                duration: 0.8,
                delay: 0.2 + index * 0.15,
                type: 'spring',
                stiffness: 100,
              }}
            >
              {/* Tablet border with carved effect */}
              <div className={styles.tabletBorder}>
                {/* Corner ornaments */}
                <div className={styles.cornerOrnament} data-position="top-left" />
                <div className={styles.cornerOrnament} data-position="top-right" />
                <div className={styles.cornerOrnament} data-position="bottom-left" />
                <div className={styles.cornerOrnament} data-position="bottom-right" />

                {/* Inscription (top decorative text) */}
                <div className={styles.inscription}>{stat.inscription}</div>

                {/* Main stat display */}
                <div className={styles.statDisplay}>
                  <div className={styles.statValue}>{stat.value}</div>
                  <div className={styles.statUnit}>{stat.unit}</div>
                </div>

                {/* Label (bottom) */}
                <div className={styles.statLabel}>{stat.label}</div>

                {/* Decorative divider */}
                <div className={styles.tabletDivider}>
                  <span className={styles.dividerDot} />
                  <span className={styles.dividerLine} />
                  <span className={styles.dividerDot} />
                </div>

                {/* Stone texture overlay */}
                <div className={styles.stoneTexture} />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Ancient inscription footer */}
        <motion.div
          className={styles.footer}
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.8, delay: 0.8 }}
        >
          <div className={styles.footerInscription}>
            <span className={styles.footerOrnament} />
            <span className={styles.footerText}>
              These numbers tell our story, preserved through time
            </span>
            <span className={styles.footerOrnament} />
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default LivingStatsSection;
