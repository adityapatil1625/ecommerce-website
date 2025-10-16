import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Landmark,
  ShoppingBag,
  Store,
  Home,
  MapPin,
  Clock,
  Star,
} from 'lucide-react';
import type { PopularPlace } from '@/types';
import styles from './PlaceCard.module.scss';

interface PlaceCardProps {
  place: PopularPlace;
}

const categoryIcons: Record<PopularPlace['category'], any> = {
  temple: Landmark,
  shopping: ShoppingBag,
  hotel: Home,
  mall: Store,
  street: MapPin,
  park: MapPin,
  monument: Landmark,
  other: MapPin,
};

const PlaceCard = ({ place }: PlaceCardProps) => {
  const { t } = useTranslation();
  const IconComponent = categoryIcons[place.category];

  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className={styles.card}
    >
      {place.featured && (
        <div className={styles.featuredBadge}>
          <Star className={styles.starIcon} />
          <span>Featured</span>
        </div>
      )}

      <div className={styles.cardHeader}>
        <div className={styles.iconWrapper}>
          <IconComponent className={styles.icon} />
        </div>
        <span className={styles.categoryBadge}>
          {t(`places.${place.category}` as any)}
        </span>
      </div>

      <div className={styles.cardBody}>
        <h3 className={styles.placeName}>
          {place.nameKey ? t(place.nameKey) : place.name}
        </h3>
        <p className={styles.description}>
          {place.descriptionKey
            ? t(place.descriptionKey).length > 100
              ? `${t(place.descriptionKey).substring(0, 100)}...`
              : t(place.descriptionKey)
            : place.description.length > 100
            ? `${place.description.substring(0, 100)}...`
            : place.description}
        </p>
      </div>

      {place.timings && (
        <div className={styles.cardFooter}>
          <div className={styles.timings}>
            <Clock className={styles.clockIcon} />
            <span>{place.timings}</span>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default PlaceCard;
