import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Link } from 'react-router-dom';
import { villages } from '@data/villages';
import styles from './VillagesSection.module.scss';

const VillagesSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  // Select 12 key villages for circular display
  const showcaseVillages = villages.slice(0, 12);

  // Calculate position for each village in the circle
  const getCirclePosition = (index: number, total: number) => {
    const angle = (index * 360) / total - 90; // -90 to start from top
    const radians = (angle * Math.PI) / 180;
    return {
      x: Math.cos(radians),
      y: Math.sin(radians),
    };
  };

  return (
    <section className={styles.villages} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
        >
          <h2 className={styles.title}>86 Sacred Lands</h2>
          <div className={styles.titleDivider}>
            <span className={styles.dividerLine} />
            <span className={styles.dividerOrnament} />
            <span className={styles.dividerLine} />
          </div>
          <p className={styles.subtitle}>
            Villages united in heritage and tradition
          </p>
        </motion.div>

        {/* Circular Mandala Layout */}
        <div className={styles.mandalaContainer}>
          <motion.div
            className={styles.mandala}
            initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
            animate={inView ? { opacity: 1, scale: 1, rotate: 0 } : {}}
            transition={{ duration: 1, delay: 0.2 }}
          >
            {/* Concentric circles (decorative) */}
            <div className={styles.outerCircle} />
            <div className={styles.middleCircle} />
            <div className={styles.innerCircle} />

            {/* Center hub */}
            <motion.div
              className={styles.centerHub}
              initial={{ opacity: 0, scale: 0 }}
              animate={inView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
              <div className={styles.hubContent}>
                <h3 className={styles.hubTitle}>Humnabad</h3>
                <div className={styles.hubCount}>86</div>
                <p className={styles.hubLabel}>Villages</p>
              </div>

              {/* Geometric pattern */}
              <div className={styles.hubPattern}>
                <div className={styles.patternRing} />
                <div className={styles.patternRing} />
              </div>

              {/* Center button */}
              <Link to="/villages" className={styles.hubButton}>
                Explore All
              </Link>
            </motion.div>

            {/* Villages arranged in circle */}
            {showcaseVillages.map((village, index) => {
              const position = getCirclePosition(index, showcaseVillages.length);
              return (
                <motion.div
                  key={village.id}
                  className={styles.villageNode}
                  style={{
                    '--x': position.x,
                    '--y': position.y,
                  } as React.CSSProperties}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={inView ? { opacity: 1, scale: 1 } : {}}
                  transition={{
                    duration: 0.6,
                    delay: 0.8 + index * 0.08,
                    type: 'spring',
                    stiffness: 120,
                  }}
                >
                  <Link
                    to={`/villages/${village.slug}`}
                    className={styles.nodeLink}
                    title={village.name}
                  >
                    <div className={styles.nodeDot} />
                    <span className={styles.nodeName}>{village.name}</span>
                  </Link>

                  {/* Connection line to center */}
                  <div className={styles.connectionLine} />
                </motion.div>
              );
            })}

            {/* Sacred geometry decorations */}
            <div className={styles.geometryPattern}>
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className={styles.geometryLine}
                  style={{ '--rotation': `${i * 45}deg` } as React.CSSProperties}
                />
              ))}
            </div>
          </motion.div>

          {/* Legend */}
          <motion.div
            className={styles.legend}
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.8, delay: 1.2 }}
          >
            <div className={styles.legendItem}>
              <div className={styles.legendDot} />
              <span>Showing {showcaseVillages.length} of {villages.length} villages</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default VillagesSection;
