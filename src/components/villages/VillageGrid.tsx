import type { Village } from '@/types';
import VillageCard from './VillageCard';
import styles from './VillageGrid.module.scss';

interface VillageGridProps {
  villages: Village[];
}

const VillageGrid = ({ villages }: VillageGridProps) => {
  return (
    <div className={styles.grid}>
      {villages.map((village) => (
        <VillageCard key={village.id} village={village} />
      ))}
    </div>
  );
};

export default VillageGrid;
