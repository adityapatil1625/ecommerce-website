import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  HiOutlineHeart,
  HiHeart,
  HiOutlineShare,
  HiOutlineMapPin,
  HiOutlineCheckBadge,
} from 'react-icons/hi2';
import type { FeedPost } from '@/types/feed';
import { isLikedInSession, toggleLikeInSession } from '@/utils/sessionLikes';
import styles from './FeedCard.module.scss';

interface FeedCardProps {
  feed: FeedPost;
  layout?: 'default' | 'compact' | 'featured';
  onLike?: (feedId: string, increment: boolean) => void;
}

const FeedCard = ({ feed, layout = 'default', onLike }: FeedCardProps) => {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(feed.likes);

  useEffect(() => {
    setLiked(isLikedInSession(feed.id));
  }, [feed.id]);

  const handleLike = () => {
    const newLikedState = toggleLikeInSession(feed.id);
    setLiked(newLikedState);

    // Update local count
    const newCount = newLikedState ? likeCount + 1 : likeCount - 1;
    setLikeCount(newCount);

    // Notify parent to update Firestore (optional callback)
    if (onLike) {
      onLike(feed.id, newLikedState);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/feed/${feed.id}`;
    const shareData = {
      title: feed.title || 'Humnabad Community Post',
      text: feed.content.substring(0, 100) + '...',
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback: Copy to clipboard
        await navigator.clipboard.writeText(shareUrl);
        alert('Link copied to clipboard!');
      }
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <motion.article
      className={`${styles.feedCard} ${styles[layout]}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Author Header */}
      <div className={styles.authorHeader}>
        <div className={styles.authorInfo}>
          <div className={styles.avatar}>
            {feed.author.avatar ? (
              <img src={feed.author.avatar} alt={feed.author.name} />
            ) : (
              <div className={styles.avatarPlaceholder}>
                {feed.author.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className={styles.authorDetails}>
            <div className={styles.authorName}>
              {feed.author.name}
              {feed.isVerified && (
                <HiOutlineCheckBadge className={styles.verifiedBadge} />
              )}
            </div>
            <div className={styles.postMeta}>
              <span className={styles.timestamp}>{formatTime(feed.createdAt)}</span>
              {feed.location && (
                <>
                  <span className={styles.separator}>•</span>
                  <span className={styles.location}>
                    <HiOutlineMapPin />
                    {feed.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {feed.type !== 'text' && (
          <div className={styles.feedType}>
            <span className={`${styles.typeTag} ${styles[feed.type]}`}>
              {feed.type}
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className={styles.content}>
        {feed.title && <h3 className={styles.title}>{feed.title}</h3>}
        <p className={styles.text}>{feed.content}</p>
      </div>

      {/* Media */}
      {feed.media && feed.media.length > 0 && (
        <div className={styles.mediaContainer}>
          {feed.media.length === 1 ? (
            <div className={styles.singleMedia}>
              {feed.media[0].type === 'image' ? (
                <img
                  src={feed.media[0].url}
                  alt={feed.media[0].alt || ''}
                  className={styles.mediaImage}
                />
              ) : (
                <video
                  src={feed.media[0].url}
                  controls
                  className={styles.mediaVideo}
                  poster={feed.media[0].thumbnail}
                />
              )}
            </div>
          ) : (
            <div className={`${styles.multiMedia} ${styles[`count-${feed.media.length}`]}`}>
              {feed.media.slice(0, 4).map((media, index) => (
                <div key={index} className={styles.mediaItem}>
                  {media.type === 'image' ? (
                    <img src={media.url} alt={media.alt || ''} />
                  ) : (
                    <video src={media.url} poster={media.thumbnail} />
                  )}
                  {index === 3 && feed.media!.length > 4 && (
                    <div className={styles.moreOverlay}>
                      +{feed.media!.length - 4}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tags */}
      {feed.tags && feed.tags.length > 0 && (
        <div className={styles.tags}>
          {feed.tags.map((tag, index) => (
            <a
              key={index}
              href={`https://www.google.com/search?q=%23${tag}+Humnabad`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.tag}
            >
              #{tag}
            </a>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className={styles.actions}>
        <button
          className={`${styles.actionBtn} ${liked ? styles.liked : ''}`}
          onClick={handleLike}
        >
          {liked ? <HiHeart /> : <HiOutlineHeart />}
          <span>{likeCount > 0 ? likeCount : 'Like'}</span>
        </button>
        <button className={styles.actionBtn} onClick={handleShare}>
          <HiOutlineShare />
          <span>Share</span>
        </button>
      </div>
    </motion.article>
  );
};

export default FeedCard;
