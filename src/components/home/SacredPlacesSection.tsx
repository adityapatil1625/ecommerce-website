import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Link } from 'react-router-dom';
import styles from './SacredPlacesSection.module.scss';

interface SacredPlace {
  name: string;
  description: string;
  era: string;
  slug: string;
}

const sacredPlaces: SacredPlace[] = [
  {
    name: 'Veerabhadreshwar Temple',
    description: 'Ancient temple dedicated to Lord Veerabhadra, built in 1725',
    era: '1725 CE',
    slug: 'veerabhadreshwar-temple',
  },
  {
    name: 'Humnabad Fort',
    description: 'Historic fort constructed by Jayasimha in 1040 CE',
    era: '1040 CE',
    slug: 'humnabad-fort',
  },
  {
    name: 'Ancient Monuments',
    description: 'Scattered heritage sites across the taluk',
    era: 'Various Eras',
    slug: 'monuments',
  },
  {
    name: 'Sacred Temples',
    description: 'Multiple temples preserving spiritual traditions',
    era: 'Historical',
    slug: 'temples',
  },
  {
    name: 'Heritage Sites',
    description: 'Archaeological and cultural landmarks',
    era: 'Ancient',
    slug: 'heritage-sites',
  },
];

const SacredPlacesSection = () => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  return (
    <section className={styles.sacredPlaces} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
        >
          <h2 className={styles.title}>Temples & Monuments</h2>
          <div className={styles.titleDivider}>
            <span className={styles.dividerLine} />
            <span className={styles.dividerOrnament} />
            <span className={styles.dividerLine} />
          </div>
          <p className={styles.subtitle}>
            Sacred pillars of our ancient heritage
          </p>
        </motion.div>

        {/* Horizontal scroll of temple pillars */}
        <div className={styles.pillarsWrapper}>
          <motion.div
            className={styles.pillarsScroll}
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            {sacredPlaces.map((place, index) => (
              <motion.div
                key={index}
                className={styles.pillar}
                initial={{ opacity: 0, y: 50 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.8, delay: 0.3 + index * 0.1 }}
              >
                {/* Pillar Capital (top ornament) */}
                <div className={styles.pillarCapital}>
                  <div className={styles.capitalTop} />
                  <div className={styles.capitalMiddle} />
                  <div className={styles.capitalBase} />
                </div>

                {/* Pillar Body */}
                <div className={styles.pillarBody}>
                  <div className={styles.pillarContent}>
                    <h3 className={styles.placeName}>{place.name}</h3>
                    <p className={styles.placeEra}>{place.era}</p>
                    <p className={styles.placeDescription}>{place.description}</p>
                  </div>

                  {/* Pillar grooves */}
                  <div className={styles.pillarGrooves}>
                    <span className={styles.groove} />
                    <span className={styles.groove} />
                    <span className={styles.groove} />
                  </div>
                </div>

                {/* Pillar Base */}
                <div className={styles.pillarBase}>
                  <div className={styles.baseTop} />
                  <div className={styles.baseBottom} />
                </div>

                {/* Link to details */}
                <Link to={`/places/${place.slug}`} className={styles.pillarLink}>
                  <span>Explore</span>
                  <div className={styles.linkArrow} />
                </Link>
              </motion.div>
            ))}
          </motion.div>

          {/* Scroll indicator */}
          <div className={styles.scrollHint}>
            <span className={styles.hintArrow} />
            <span className={styles.hintText}>Scroll to explore</span>
            <span className={styles.hintArrow} />
          </div>
        </div>

        {/* View all link */}
        <motion.div
          className={styles.viewAll}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.8 }}
        >
          <Link to="/places" className={styles.viewAllButton}>
            <span className={styles.buttonText}>Discover All Sacred Places</span>
            <div className={styles.buttonOrnament}>
              <span className={styles.ornamentDot} />
              <span className={styles.ornamentDot} />
              <span className={styles.ornamentDot} />
            </div>
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default SacredPlacesSection;
