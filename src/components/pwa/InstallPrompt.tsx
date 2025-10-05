import { useState, useEffect } from 'react';
import { HiOutlineDownload, HiX } from 'react-icons/hi';
import styles from './InstallPrompt.module.scss';

interface InstallPromptProps {
  onInstall: () => void;
  isInstallable: boolean;
}

const InstallPrompt = ({ onInstall, isInstallable }: InstallPromptProps) => {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if user has dismissed before
    const isDismissed = localStorage.getItem('pwa-install-dismissed');
    if (isDismissed) {
      setDismissed(true);
      return;
    }

    // Show prompt immediately for MVP (as requested)
    if (isInstallable) {
      setVisible(true);
    }
  }, [isInstallable]);

  const handleInstall = () => {
    onInstall();
    setVisible(false);
  };

  const handleDismiss = () => {
    setVisible(false);
    setDismissed(true);
    localStorage.setItem('pwa-install-dismissed', 'true');
  };

  if (!visible || dismissed || !isInstallable) return null;

  return (
    <div className={styles.installPrompt}>
      <div className={styles.content}>
        <div className={styles.icon}>
          <img src="/icons/icon-placeholder.svg" alt="Humnabad" />
        </div>

        <div className={styles.text}>
          <h3>Install Humnabad App</h3>
          <p>Get quick access to community updates, work offline, and receive notifications</p>
        </div>

        <div className={styles.actions}>
          <button className={styles.installBtn} onClick={handleInstall}>
            <HiOutlineDownload />
            <span>Install</span>
          </button>
          <button className={styles.dismissBtn} onClick={handleDismiss}>
            <HiX />
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstallPrompt;
