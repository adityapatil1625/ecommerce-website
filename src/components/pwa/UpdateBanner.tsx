import { RefreshCw } from 'lucide-react';
import styles from './UpdateBanner.module.scss';

interface UpdateBannerProps {
  isUpdateAvailable: boolean;
  onUpdate: () => void;
}

const UpdateBanner = ({ isUpdateAvailable, onUpdate }: UpdateBannerProps) => {
  if (!isUpdateAvailable) return null;

  return (
    <div className={styles.updateBanner}>
      <div className={styles.content}>
        <span>New version available!</span>
        <button onClick={onUpdate} className={styles.updateBtn}>
          <RefreshCw />
          <span>Update</span>
        </button>
      </div>
    </div>
  );
};

export default UpdateBanner;
