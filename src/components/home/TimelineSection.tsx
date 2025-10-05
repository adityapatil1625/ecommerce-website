import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import styles from './TimelineSection.module.scss';

interface TimelineEvent {
  year: string;
  title: string;
  description: string;
  era: 'ancient' | 'historical' | 'modern';
}

const timelineEvents: TimelineEvent[] = [
  {
    year: '1040',
    title: 'Fort Built by Jayasimha',
    description: 'The foundation of Humnabad begins with the construction of a mighty fort by Jayasimha, establishing it as Jayasimha Nagar.',
    era: 'ancient',
  },
  {
    year: '1725',
    title: 'Veerabhadreshwar Temple',
    description: 'The sacred Veerabhadreshwar Temple is constructed, becoming a spiritual beacon for the region.',
    era: 'historical',
  },
  {
    year: '1956',
    title: 'Karnataka Formation',
    description: 'Humnabad becomes part of the newly formed Karnataka state, marking a new chapter in its administrative history.',
    era: 'historical',
  },
  {
    year: 'Present',
    title: '86 Villages, One Legacy',
    description: 'Today, Humnabad thrives as a taluk with 86 villages and a population of 332,362, preserving its ancient heritage while embracing progress.',
    era: 'modern',
  },
];

const TimelineSection = () => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  return (
    <section className={styles.timeline} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
        >
          <h2 className={styles.title}>Journey Through Time</h2>
          <div className={styles.titleDivider}>
            <span className={styles.dividerLine} />
            <span className={styles.dividerOrnament} />
            <span className={styles.dividerLine} />
          </div>
          <p className={styles.subtitle}>
            Witness the layers of history that shaped Humnabad
          </p>
        </motion.div>

        <div className={styles.timelineTrack}>
          {timelineEvents.map((event, index) => (
            <motion.div
              key={index}
              className={`${styles.timelineEvent} ${styles[event.era]}`}
              initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.8, delay: index * 0.2 }}
            >
              <div className={styles.eventYear}>
                <span className={styles.yearText}>{event.year}</span>
                {event.year !== 'Present' && <span className={styles.yearLabel}>CE</span>}
              </div>

              <div className={styles.eventConnector}>
                <div className={styles.connectorLine} />
                <div className={styles.connectorDot} />
              </div>

              <div className={styles.eventContent}>
                <h3 className={styles.eventTitle}>{event.title}</h3>
                <p className={styles.eventDescription}>{event.description}</p>

                {/* Decorative element based on era */}
                <div className={styles.eventOrnament}>
                  {event.era === 'ancient' && <div className={styles.fortIcon} />}
                  {event.era === 'historical' && <div className={styles.templeIcon} />}
                  {event.era === 'modern' && <div className={styles.villageIcon} />}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Archaeological layer effect */}
        <div className={styles.layersIndicator}>
          <span className={styles.layerLine} />
          <span className={styles.layerLabel}>Archaeological Layers</span>
          <span className={styles.layerLine} />
        </div>
      </div>
    </section>
  );
};

export default TimelineSection;
