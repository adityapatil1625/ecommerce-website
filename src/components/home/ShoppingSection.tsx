import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { HiOutlineShoppingBag, HiOutlineMapPin, HiOutlineBuildingStorefront } from 'react-icons/hi2';
import styles from './ShoppingSection.module.scss';

const ShoppingSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  const shoppingAreas = [
    {
      id: 1,
      name: 'Main Market Street',
      description: 'Vibrant mix of traditional shops selling clothing, jewelry, and local produce',
      icon: HiOutlineShoppingBag,
      highlights: ['Traditional Clothing', 'Jewelry', 'Local Produce'],
    },
    {
      id: 2,
      name: 'Gandhi Chowk',
      description: 'Central hub surrounded by shops, eateries, and local businesses',
      icon: HiOutlineMapPin,
      highlights: ['Street Food', 'Handicrafts', 'Electronics'],
    },
    {
      id: 3,
      name: 'NH 50 Commercial Corridor',
      description: 'Modern shops, restaurants, and service centers along the highway',
      icon: HiOutlineBuildingStorefront,
      highlights: ['Modern Retail', 'Restaurants', 'Services'],
    },
  ];

  return (
    <section className={styles.shoppingSection} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className={styles.sectionTitle}>Shopping & Markets</h2>
          <p className={styles.sectionSubtitle}>
            Explore the vibrant markets and shopping destinations of Humnabad
          </p>
        </motion.div>

        {/* Diagonal grid layout - non-traditional */}
        <div className={styles.shoppingGrid}>
          {shoppingAreas.map((area, index) => {
            const Icon = area.icon;

            return (
              <motion.div
                key={area.id}
                className={styles.shoppingArea}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={inView ? { opacity: 1, scale: 1 } : {}}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <div className={styles.areaIcon}>
                  <Icon />
                </div>
                <h3 className={styles.areaName}>{area.name}</h3>
                <p className={styles.areaDescription}>{area.description}</p>

                <div className={styles.highlights}>
                  {area.highlights.map((highlight, idx) => (
                    <span key={idx} className={styles.highlightTag}>
                      {highlight}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ShoppingSection;
