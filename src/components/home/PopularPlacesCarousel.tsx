import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import { getFeaturedPlaces } from '@data/popularPlaces';
import Card from '@components/common/Card';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import styles from './PopularPlacesCarousel.module.scss';

const PopularPlacesCarousel = () => {
  const { t } = useTranslation();
  const featuredPlaces = getFeaturedPlaces();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      temple: '🛕',
      shopping: '🛍️',
      hotel: '🏨',
      mall: '🏬',
      street: '🛤️',
      park: '🌳',
      monument: '🏛️',
      other: '📍',
    };
    return icons[category] || icons.other;
  };

  return (
    <section className={styles.carousel} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2>{t('home.places.title')}</h2>
          <p>{t('home.places.subtitle')}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <Swiper
            modules={[Navigation, Pagination, Autoplay]}
            spaceBetween={24}
            slidesPerView={1}
            navigation
            pagination={{ clickable: true }}
            autoplay={{ delay: 4000, disableOnInteraction: false }}
            breakpoints={{
              640: { slidesPerView: 2 },
              1024: { slidesPerView: 3 },
            }}
            className={styles.swiper}
          >
            {featuredPlaces.map((place) => (
              <SwiperSlide key={place.id}>
                <Card className={styles.placeCard}>
                  <div className={styles.placeIcon}>
                    {getCategoryIcon(place.category)}
                  </div>
                  <h3 className={styles.placeName}>{place.name}</h3>
                  <p className={styles.placeCategory}>
                    {t(`places.${place.category}`)}
                  </p>
                  <p className={styles.placeDescription}>
                    {place.description.length > 120
                      ? `${place.description.substring(0, 120)}...`
                      : place.description}
                  </p>
                  {place.timings && (
                    <div className={styles.placeTimings}>
                      <strong>{t('places.timings')}:</strong> {place.timings}
                    </div>
                  )}
                </Card>
              </SwiperSlide>
            ))}
          </Swiper>
        </motion.div>
      </div>
    </section>
  );
};

export default PopularPlacesCarousel;
