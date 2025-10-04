import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { PopularPlace } from '@/types';
import styles from './PlaceCard.module.scss';

interface PlaceCardProps {
  place: PopularPlace;
}

const categoryIcons: Record<PopularPlace['category'], string> = {
  temple: '🛕',
  shopping: '🛍️',
  hotel: '🏨',
  mall: '🏬',
  street: '🏙️',
  park: '🌳',
  monument: '🏛️',
  other: '📍',
};

const PlaceCard = ({ place }: PlaceCardProps) => {
  const { t } = useTranslation();

  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ duration: 0.2 }}
      className={styles.card}
    >
      <div className={styles.cardHeader}>
        <span className={styles.icon}>{categoryIcons[place.category]}</span>
        <span className={styles.categoryBadge}>
          {t(`places.${place.category}` as any)}
        </span>
      </div>

      <div className={styles.cardBody}>
        <h3 className={styles.placeName}>{place.name}</h3>
        <p className={styles.description}>{place.description}</p>
      </div>

      {place.timings && (
        <div className={styles.cardFooter}>
          <div className={styles.timings}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
              <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" />
            </svg>
            <span>{place.timings}</span>
          </div>
        </div>
      )}

      {place.featured && (
        <div className={styles.featuredBadge}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          <span>Featured</span>
        </div>
      )}
    </motion.div>
  );
};

export default PlaceCard;
