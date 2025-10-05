import { useState } from 'react';
import { HiXMark } from 'react-icons/hi2';
import styles from './AdBanner.module.scss';

export type AdSize = 'banner' | 'card' | 'native' | 'sticky-bottom';
export type AdPosition = 'feed-top' | 'feed-middle' | 'feed-bottom' | 'sidebar';

interface AdBannerProps {
  size?: AdSize;
  position?: AdPosition;
  dismissible?: boolean;
  imageUrl?: string;
  title?: string;
  description?: string;
  ctaText?: string;
  ctaUrl?: string;
  sponsor?: string;
}

/**
 * Mobile-first Ad Banner Component
 * Supports multiple sizes and positions optimized for feed integration
 */
const AdBanner = ({
  size = 'card',
  position = 'feed-middle',
  dismissible = true,
  imageUrl = '/placeholder-ad.jpg',
  title = 'Sponsored Content',
  description = 'Support local businesses in Humnabad',
  ctaText = 'Learn More',
  ctaUrl = '#',
  sponsor = 'Sponsored',
}: AdBannerProps) => {
  const [isDismissed, setIsDismissed] = useState(false);

  if (isDismissed) return null;

  const handleDismiss = () => {
    setIsDismissed(true);
    // Track dismissal analytics here
  };

  const handleClick = () => {
    // Track ad click analytics here
    window.open(ctaUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className={`${styles.adBanner} ${styles[size]} ${styles[position]}`}>
      {dismissible && (
        <button
          className={styles.dismissBtn}
          onClick={handleDismiss}
          aria-label="Close ad"
        >
          <HiXMark />
        </button>
      )}

      <div className={styles.sponsorLabel}>
        <span>{sponsor}</span>
      </div>

      <div className={styles.adContent} onClick={handleClick}>
        {size !== 'native' && (
          <div className={styles.imageWrapper}>
            <img src={imageUrl} alt={title} className={styles.adImage} />
          </div>
        )}

        <div className={styles.textContent}>
          <h4 className={styles.adTitle}>{title}</h4>
          <p className={styles.adDescription}>{description}</p>
          {ctaText && (
            <button className={styles.ctaButton}>
              {ctaText}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdBanner;
