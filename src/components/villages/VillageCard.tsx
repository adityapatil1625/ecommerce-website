import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { Village } from '@/types';
import styles from './VillageCard.module.scss';

interface VillageCardProps {
  village: Village;
}

const VillageCard = ({ village }: VillageCardProps) => {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      <Link to={`/villages/${village.slug}`} className={styles.card}>
        <div className={styles.cardContent}>
          <h3 className={styles.villageName}>{village.name}</h3>
          {village.gramPanchayat && (
            <div className={styles.detail}>
              <span className={styles.label}>Gram Panchayat:</span>
              <span className={styles.value}>{village.gramPanchayat}</span>
            </div>
          )}
          {village.nearestTown && (
            <div className={styles.detail}>
              <span className={styles.label}>Nearest Town:</span>
              <span className={styles.value}>{village.nearestTown}</span>
            </div>
          )}
        </div>
        <div className={styles.cardArrow}>
          <span>→</span>
        </div>
      </Link>
    </motion.div>
  );
};

export default VillageCard;
