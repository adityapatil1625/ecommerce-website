import styles from './FeedCardSkeleton.module.scss';

interface FeedCardSkeletonProps {
  showMedia?: boolean;
}

const FeedCardSkeleton = ({ showMedia = true }: FeedCardSkeletonProps) => {
  return (
    <article className={styles.skeletonCard}>
      {/* Author Header Skeleton */}
      <div className={styles.authorHeader}>
        <div className={styles.authorInfo}>
          {/* Avatar Circle */}
          <div className={`${styles.skeleton} ${styles.avatar}`}></div>

          <div className={styles.authorDetails}>
            {/* Author Name */}
            <div className={`${styles.skeleton} ${styles.authorName}`}></div>
            {/* Post Meta */}
            <div className={`${styles.skeleton} ${styles.postMeta}`}></div>
          </div>
        </div>
      </div>

      {/* Content Skeleton */}
      <div className={styles.content}>
        {/* Title (optional, random chance) */}
        {Math.random() > 0.5 && (
          <div className={`${styles.skeleton} ${styles.title}`}></div>
        )}

        {/* Text Lines */}
        <div className={`${styles.skeleton} ${styles.textLine} ${styles.textLineFull}`}></div>
        <div className={`${styles.skeleton} ${styles.textLine} ${styles.textLineFull}`}></div>
        <div className={`${styles.skeleton} ${styles.textLine} ${styles.textLinePartial}`}></div>
      </div>

      {/* Media Skeleton (random chance) */}
      {showMedia && Math.random() > 0.4 && (
        <div className={styles.mediaContainer}>
          <div className={`${styles.skeleton} ${styles.media}`}></div>
        </div>
      )}

      {/* Tags Skeleton (random chance) */}
      {Math.random() > 0.6 && (
        <div className={styles.tags}>
          <div className={`${styles.skeleton} ${styles.tag}`}></div>
          <div className={`${styles.skeleton} ${styles.tag}`}></div>
          <div className={`${styles.skeleton} ${styles.tag}`}></div>
        </div>
      )}

      {/* Actions Skeleton */}
      <div className={styles.actions}>
        <div className={`${styles.skeleton} ${styles.actionBtn}`}></div>
        <div className={`${styles.skeleton} ${styles.actionBtn}`}></div>
      </div>
    </article>
  );
};

export default FeedCardSkeleton;
