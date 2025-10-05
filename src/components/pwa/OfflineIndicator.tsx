import { HiWifi, HiOutlineWifi } from 'react-icons/hi2';
import styles from './OfflineIndicator.module.scss';

interface OfflineIndicatorProps {
  isOnline: boolean;
}

const OfflineIndicator = ({ isOnline }: OfflineIndicatorProps) => {
  if (isOnline) return null;

  return (
    <div className={styles.offlineIndicator}>
      <HiOutlineWifi />
      <span>You're offline. Some features may be limited.</span>
    </div>
  );
};

export default OfflineIndicator;
