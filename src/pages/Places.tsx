import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { popularPlaces, getPlacesByCategory } from '@data/popularPlaces';
import type { PopularPlace } from '@/types';
import PlaceCard from '@components/places/PlaceCard';
import styles from './Places.module.scss';

const Places = () => {
  const { category } = useParams<{ category?: string }>();
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  // Filter places based on category parameter
  const displayedPlaces = useMemo(() => {
    if (!category) {
      return popularPlaces;
    }

    // Validate category is a valid PopularPlace category
    const validCategories: PopularPlace['category'][] = [
      'temple',
      'shopping',
      'hotel',
      'mall',
      'street',
      'park',
      'monument',
      'other',
    ];

    if (validCategories.includes(category as PopularPlace['category'])) {
      return getPlacesByCategory(category as PopularPlace['category']);
    }

    return popularPlaces;
  }, [category]);

  const pageTitle = category
    ? `${t('places.title')} - ${t(`places.${category}` as any)}`
    : t('places.title');

  return (
    <div className={styles.placesPage}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {pageTitle}
          </motion.h1>
          <motion.p
            className={styles.subtitle}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Discover the beautiful landmarks and attractions of Humnabad
          </motion.p>
        </div>
      </section>

      {/* Places Grid Section */}
      <section className={styles.content}>
        <div className={styles.container}>
          {/* Category Filter Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className={styles.filterWrapper}
          >
            <div className={styles.filterButtons}>
              <a
                href="/places"
                className={`${styles.filterButton} ${!category ? styles.active : ''}`}
              >
                {t('places.all')}
              </a>
              <a
                href="/places/temple"
                className={`${styles.filterButton} ${category === 'temple' ? styles.active : ''}`}
              >
                {t('places.temples')}
              </a>
              <a
                href="/places/shopping"
                className={`${styles.filterButton} ${category === 'shopping' ? styles.active : ''}`}
              >
                {t('places.shopping')}
              </a>
              <a
                href="/places/monument"
                className={`${styles.filterButton} ${category === 'monument' ? styles.active : ''}`}
              >
                {t('places.monuments')}
              </a>
              <a
                href="/places/street"
                className={`${styles.filterButton} ${category === 'street' ? styles.active : ''}`}
              >
                {t('places.streets')}
              </a>
            </div>

            <div className={styles.resultCount}>
              {displayedPlaces.length} {displayedPlaces.length === 1 ? 'place' : 'places'}
            </div>
          </motion.div>

          {/* Places Grid */}
          <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
            className={styles.placesGrid}
          >
            {displayedPlaces.map((place) => (
              <PlaceCard key={place.id} place={place} />
            ))}
          </motion.div>

          {displayedPlaces.length === 0 && (
            <div className={styles.noResults}>
              <p>No places found in this category</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Places;
