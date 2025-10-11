import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Heart,
  Share2,
  MapPin,
  BadgeCheck,
  Calendar,
  Star,
  Megaphone,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { FeedPost } from '@/types/feed';
import { togglePostLike, isPostLiked, getLatestLikers } from '@services/firebase/firestore';
import { useAuth } from '@hooks/useAuth';
import EventCard from './EventCard';
import AnnouncementCard from './AnnouncementCard';
import styles from './FeedCard.module.scss';

interface FeedCardProps {
  feed: FeedPost;
  layout?: 'default' | 'compact' | 'featured';
  onLike?: (feedId: string, increment: boolean) => void;
}

const FeedCard = ({ feed, layout = 'default', onLike }: FeedCardProps) => {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(feed.likes);
  const [latestLikers, setLatestLikers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showFullContent, setShowFullContent] = useState(false);

  // RSVP states for events
  const [rsvpStatus, setRsvpStatus] = useState<'going' | 'interested' | null>(null);
  const [rsvpGoing, setRsvpGoing] = useState(feed.eventDetails?.rsvpGoing || 0);
  const [rsvpInterested, setRsvpInterested] = useState(feed.eventDetails?.rsvpInterested || 0);

  useEffect(() => {
    if (user) {
      checkLikeStatus();
      fetchLatestLikers();
    }
  }, [feed.id, user]);

  const checkLikeStatus = async () => {
    if (!user) return;
    try {
      const isLiked = await isPostLiked(feed.id, user.uid);
      setLiked(isLiked);
    } catch (error) {
      console.error('Error checking like status:', error);
    }
  };

  const fetchLatestLikers = async () => {
    try {
      const likers = await getLatestLikers(feed.id);
      setLatestLikers(likers);
    } catch (error) {
      console.error('Error fetching latest likers:', error);
    }
  };

  const handleLike = async () => {
    if (!user) {
      alert('Please log in to like posts');
      return;
    }

    if (loading) return;

    setLoading(true);
    try {
      // Optimistic update
      const newLikedState = !liked;
      setLiked(newLikedState);
      setLikeCount(prev => newLikedState ? prev + 1 : prev - 1);

      // Update Firestore
      const result = await togglePostLike(feed.id, user.uid, user.name);

      // Update latest likers
      await fetchLatestLikers();

      // Notify parent (optional)
      if (onLike) {
        onLike(feed.id, result);
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      // Revert optimistic update on error
      setLiked(!liked);
      setLikeCount(prev => liked ? prev + 1 : prev - 1);
    } finally {
      setLoading(false);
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

  const handleRSVP = async (status: 'going' | 'interested') => {
    if (!user) {
      alert('Please log in to RSVP');
      return;
    }

    if (loading) return;

    setLoading(true);
    try {
      // If clicking same status, remove RSVP
      const newStatus = rsvpStatus === status ? null : status;

      // Optimistic update
      if (rsvpStatus === 'going') {
        setRsvpGoing(prev => prev - 1);
      } else if (rsvpStatus === 'interested') {
        setRsvpInterested(prev => prev - 1);
      }

      if (newStatus === 'going') {
        setRsvpGoing(prev => prev + 1);
      } else if (newStatus === 'interested') {
        setRsvpInterested(prev => prev + 1);
      }

      setRsvpStatus(newStatus);

      // TODO: Implement Firebase function to handle RSVP
      // await toggleEventRSVP(feed.id, user.uid, user.name, newStatus);

    } catch (error) {
      console.error('Error updating RSVP:', error);
      // Revert on error
      setRsvpStatus(rsvpStatus);
      setRsvpGoing(feed.eventDetails?.rsvpGoing || 0);
      setRsvpInterested(feed.eventDetails?.rsvpInterested || 0);
    } finally {
      setLoading(false);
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

  // Get category icon
  const getCategoryIcon = () => {
    switch (feed.category) {
      case 'event':
        return <Calendar className={styles.categoryIcon} />;
      case 'announcement':
        return <Megaphone className={styles.categoryIcon} />;
      default:
        return null;
    }
  };

  return (
    <motion.article
      className={`${styles.feedCard} ${styles[layout]} ${styles[feed.category]}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      data-category={feed.category}
    >
      {/* Category Badge - Top Right */}
      {feed.category !== 'post' && (
        <div className={styles.categoryBadge}>
          {getCategoryIcon()}
          <span>{feed.category === 'event' ? 'Event' : 'Announcement'}</span>
        </div>
      )}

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
                <BadgeCheck className={styles.verifiedBadge} />
              )}
            </div>
            <div className={styles.postMeta}>
              <span className={styles.timestamp}>{formatTime(feed.createdAt)}</span>
              {feed.location && (
                <>
                  <span className={styles.separator}>•</span>
                  <span className={styles.location}>
                    <MapPin size={12} />
                    {feed.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {feed.type !== 'text' && feed.category === 'post' && (
          <div className={styles.feedType}>
            <span className={`${styles.typeTag} ${styles[feed.type]}`}>
              {feed.type}
            </span>
          </div>
        )}
      </div>

      {/* Category-Specific Components */}
      {feed.category === 'event' && <EventCard feed={feed} />}
      {feed.category === 'announcement' && <AnnouncementCard feed={feed} />}

      {/* Content */}
      <div className={styles.content}>
        {feed.title && <h3 className={styles.title}>{feed.title}</h3>}
        <p className={styles.text}>
          {showFullContent || feed.content.length <= 300
            ? feed.content
            : `${feed.content.substring(0, 300)}...`}
        </p>
        {feed.content.length > 300 && (
          <button
            className={styles.showMoreBtn}
            onClick={() => setShowFullContent(!showFullContent)}
          >
            {showFullContent ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>

      {/* Media Carousel */}
      {feed.media && feed.media.length > 0 && (
        <div className={styles.mediaContainer}>
          <div className={styles.carousel}>
            {feed.media[currentImageIndex].type === 'image' ? (
              <img
                src={feed.media[currentImageIndex].url}
                alt={feed.media[currentImageIndex].alt || ''}
                className={styles.carouselImage}
              />
            ) : (
              <video
                src={feed.media[currentImageIndex].url}
                controls
                className={styles.carouselVideo}
                poster={feed.media[currentImageIndex].thumbnail}
              />
            )}

            {/* Navigation Arrows */}
            {feed.media.length > 1 && (
              <>
                <button
                  className={`${styles.carouselNav} ${styles.carouselPrev}`}
                  onClick={() => setCurrentImageIndex((prev) => (prev === 0 ? feed.media!.length - 1 : prev - 1))}
                  aria-label="Previous image"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  className={`${styles.carouselNav} ${styles.carouselNext}`}
                  onClick={() => setCurrentImageIndex((prev) => (prev === feed.media!.length - 1 ? 0 : prev + 1))}
                  aria-label="Next image"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}

            {/* Dots Indicator */}
            {feed.media.length > 1 && (
              <div className={styles.carouselDots}>
                {feed.media.map((_, index) => (
                  <button
                    key={index}
                    className={`${styles.dot} ${index === currentImageIndex ? styles.activeDot : ''}`}
                    onClick={() => setCurrentImageIndex(index)}
                    aria-label={`Go to image ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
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
        {/* Event RSVP Buttons */}
        {feed.category === 'event' && (
          <>
            <button
              className={`${styles.actionBtn} ${styles.rsvpBtn} ${rsvpStatus === 'going' ? styles.active : ''}`}
              onClick={() => handleRSVP('going')}
              disabled={loading}
            >
              <Calendar size={18} />
              <span>
                {rsvpStatus === 'going' ? 'Going' : 'RSVP Going'}
                {rsvpGoing > 0 && ` (${rsvpGoing})`}
              </span>
            </button>
            <button
              className={`${styles.actionBtn} ${styles.interestedBtn} ${rsvpStatus === 'interested' ? styles.active : ''}`}
              onClick={() => handleRSVP('interested')}
              disabled={loading}
            >
              <Star size={18} />
              <span>
                {rsvpStatus === 'interested' ? 'Interested' : 'Interested'}
                {rsvpInterested > 0 && ` (${rsvpInterested})`}
              </span>
            </button>
          </>
        )}

        {/* Standard Like Button */}
        <button
          className={`${styles.actionBtn} ${liked ? styles.liked : ''}`}
          onClick={handleLike}
          disabled={loading}
        >
          <Heart size={18} />
          <span>
            {likeCount > 0 ? (
              <>
                {likeCount}
                {latestLikers.length > 0 && (
                  <span className={styles.likerName}> · {latestLikers[0]}{latestLikers.length > 1 ? ` +${latestLikers.length - 1}` : ''}</span>
                )}
              </>
            ) : (
              'Like'
            )}
          </span>
        </button>

        <button className={styles.actionBtn} onClick={handleShare}>
          <Share2 size={18} />
          <span>Share</span>
        </button>
      </div>
    </motion.article>
  );
};

export default FeedCard;
