import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getFeaturedPlaces } from '@data/popularPlaces';
import styles from './PopularPlacesSection.module.scss';

const PopularPlacesSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const featuredPlaces = getFeaturedPlaces();

  return (
    <section className={styles.placesSection} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className={styles.sectionTitle}>{t('places.mustVisit')}</h2>
          <p className={styles.sectionSubtitle}>
            {t('places.mustVisitSubtitle')}
          </p>
        </motion.div>

        {/* Staggered horizontal layout - no cards, wave pattern */}
        <div className={styles.placesWave}>
          {featuredPlaces.map((place, index) => {
            const isEven = index % 2 === 0;

            return (
              <motion.div
                key={place.id}
                className={`${styles.placeItem} ${isEven ? styles.waveUp : styles.waveDown}`}
                initial={{ opacity: 0, y: 50 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <div className={styles.placeContent}>
                  <div className={styles.placeNumber}>
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <h3 className={styles.placeName}>
                    {place.nameKey ? t(place.nameKey) : place.name}
                  </h3>
                  <p className={styles.placeDescription}>
                    {place.descriptionKey
                      ? t(place.descriptionKey).substring(0, 120) + '...'
                      : place.description.substring(0, 120) + '...'}
                  </p>
                  <Link to={`/places/${place.id}`} className={styles.placeLink}>
                    {t('places.viewDetails')}
                    <ArrowRight />
                  </Link>
                </div>

                {/* Decorative element */}
                <div className={styles.placeDecor} />
              </motion.div>
            );
          })}
        </div>

        <motion.div
          className={styles.ctaContainer}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.8 }}
        >
          <Link to="/places" className={styles.viewAllBtn}>
            {t('places.exploreAll')}
            <ArrowRight />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default PopularPlacesSection;
