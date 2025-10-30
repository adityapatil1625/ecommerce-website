import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import {
  Heart,
  Share2,
  MapPin,
  BadgeCheck,
  Calendar,
  Megaphone,
  ChevronLeft,
  ChevronRight,
  Copy,
  Facebook,
} from 'lucide-react';
import type { FeedPost } from '@/types/feed';
import { togglePostLike, isPostLiked, getLatestLikersWithPhotos, toggleEventRSVP, getUserRSVPStatus } from '@services/firebase/firestore';
import { useAuth } from '@hooks/useAuth';
import EventCard from './EventCard';
import AnnouncementCard from './AnnouncementCard';
import LikesModal from './LikesModal';
import styles from './FeedCard.module.scss';

interface FeedCardProps {
  feed: FeedPost;
  layout?: 'default' | 'compact' | 'featured';
  onLike?: (feedId: string, increment: boolean) => void;
  index?: number;
  disableAnimation?: boolean;
}

const FeedCard = ({ feed, layout = 'default', onLike, index = 0, disableAnimation = false }: FeedCardProps) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(feed.likes);
  const [latestLikersWithPhotos, setLatestLikersWithPhotos] = useState<Array<{
    uid: string;
    name: string;
    photoURL: string | null;
  }>>([]);
  const [loading, setLoading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showFullContent, setShowFullContent] = useState(false);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);

  // RSVP states for events
  const [rsvpStatus, setRsvpStatus] = useState<'going' | 'interested' | null>(null);
  const [rsvpGoing, setRsvpGoing] = useState(feed.eventDetails?.rsvpGoing || 0);
  const [rsvpInterested, setRsvpInterested] = useState(feed.eventDetails?.rsvpInterested || 0);

  useEffect(() => {
    if (user) {
      checkLikeStatus();
      fetchLatestLikers();
      if (feed.category === 'event') {
        checkRSVPStatus();
      }
    }
  }, [feed.id, user, feed.category]);

  // Close share menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(event.target as Node)) {
        setShowShareMenu(false);
      }
    };

    if (showShareMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showShareMenu]);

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
      // Fetch likers with photos for display
      const likersWithPhotos = await getLatestLikersWithPhotos(feed.id, 3);
      setLatestLikersWithPhotos(likersWithPhotos);
    } catch (error) {
      console.error('Error fetching latest likers:', error);
    }
  };

  const checkRSVPStatus = async () => {
    if (!user) return;
    try {
      const status = await getUserRSVPStatus(feed.id, user.uid);
      setRsvpStatus(status);
    } catch (error) {
      console.error('Error checking RSVP status:', error);
    }
  };

  const handleLike = async () => {
    if (!user) {
      alert('Please log in to like posts');
      return;
    }

    if (loading) return;

    // Trigger animation
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 200);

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

  const handleShare = () => {
    setShowShareMenu(!showShareMenu);
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/feed/${feed.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Link copied to clipboard!');
      setShowShareMenu(false);
    } catch (error) {
      console.error('Error copying link:', error);
      toast.error('Failed to copy link');
    }
  };

  const handleShareToFacebook = () => {
    const shareUrl = `${window.location.origin}/feed/${feed.id}`;
    const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    window.open(facebookShareUrl, '_blank', 'width=600,height=400');
    setShowShareMenu(false);
  };

  const handleRSVP = async (status: 'going' | 'interested') => {
    if (!user) {
      alert('Please log in to RSVP');
      return;
    }

    if (loading) return;

    setLoading(true);
    const previousStatus = rsvpStatus;
    const previousGoing = rsvpGoing;
    const previousInterested = rsvpInterested;

    try {
      // Optimistic update
      const newStatus = rsvpStatus === status ? null : status;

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

      // Update Firebase
      await toggleEventRSVP(feed.id, user.uid, user.name, status);

    } catch (error) {
      console.error('Error updating RSVP:', error);
      // Revert on error
      setRsvpStatus(previousStatus);
      setRsvpGoing(previousGoing);
      setRsvpInterested(previousInterested);
      alert('Failed to update RSVP. Please try again.');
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

    if (diffMins < 1) return t('feeds.time.justNow');
    if (diffMins < 60) return t('feeds.time.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('feeds.time.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('feeds.time.daysAgo', { count: diffDays });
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
      initial={disableAnimation ? false : { opacity: 0, y: 20 }}
      animate={disableAnimation ? false : { opacity: 1, y: 0 }}
      transition={disableAnimation ? {} : {
        duration: 0.1,
        delay: index * 0.05,
        ease: [0.25, 0.46, 0.45, 0.94]
      }}
      data-category={feed.category}
    >
      {/* Category Badge - Top Right */}
      {feed.category !== 'post' && (
        <div className={styles.categoryBadge}>
          {getCategoryIcon()}
          <span>
            {feed.category === 'event'
              ? t('feeds.badges.event')
              : t('feeds.badges.announcement')}
          </span>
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

      </div>

      {/* Content */}
      <div className={styles.content}>
        {feed.title && <h3 className={styles.title}>{feed.title}</h3>}

        {/* Category-Specific Components - Event after title */}
        {feed.category === 'event' && (
          <EventCard
            feed={feed}
            rsvpStatus={rsvpStatus}
            rsvpGoing={rsvpGoing}
            rsvpInterested={rsvpInterested}
            onRSVP={handleRSVP}
            loading={loading}
          />
        )}
        {feed.category === 'announcement' && <AnnouncementCard feed={feed} />}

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
            {showFullContent ? t('feeds.buttons.showLess') : t('feeds.buttons.showMore')}
          </button>
        )}
      </div>

      {/* Media Carousel */}
      {feed.media && feed.media.length > 0 && (
        <div className="my-4">
          <div className="relative w-full h-[300px] md:h-[450px] overflow-hidden bg-black flex items-center justify-center">
            {feed.media[currentImageIndex].type === 'image' ? (
              <img
                src={feed.media[currentImageIndex].url}
                alt={feed.media[currentImageIndex].alt || ''}
                className="w-full h-full object-contain block"
              />
            ) : (
              <video
                src={feed.media[currentImageIndex].url}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-contain block"
                poster={feed.media[currentImageIndex].thumbnail}
              />
            )}

            {/* Navigation Arrows */}
            {feed.media.length > 1 && (
              <>
                <button
                  className="absolute top-1/2 -translate-y-1/2 left-4 bg-black/50 text-white border-0 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/70 z-[2]"
                  onClick={() => setCurrentImageIndex((prev) => (prev === 0 ? feed.media!.length - 1 : prev - 1))}
                  aria-label="Previous media"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  className="absolute top-1/2 -translate-y-1/2 right-4 bg-black/50 text-white border-0 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/70 z-[2]"
                  onClick={() => setCurrentImageIndex((prev) => (prev === feed.media!.length - 1 ? 0 : prev + 1))}
                  aria-label="Next media"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}

            {/* Dots Indicator */}
            {feed.media.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-[2]">
                {feed.media.map((_, index) => (
                  <button
                    key={index}
                    className={`w-2 h-2 rounded-full border-0 cursor-pointer transition-all p-0 ${
                      index === currentImageIndex
                        ? 'bg-white w-6 rounded'
                        : 'bg-white/50 hover:bg-white/80'
                    }`}
                    onClick={() => setCurrentImageIndex(index)}
                    aria-label={`Go to media ${index + 1}`}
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
        <div className={styles.actionsLeft}>
          {/* Standard Like Button */}
          <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-50 transition-all duration-200">
            <Heart
              size={18}
              className={`${isAnimating ? styles.heartAnimation : ''} ${
                liked ? 'text-red-600 fill-current' : 'text-gray-600'
              } cursor-pointer transition-colors duration-200`}
              onClick={handleLike}
            />
            {likeCount > 0 && latestLikersWithPhotos.length > 0 && (
              <span
                className="text-xs font-medium text-black cursor-pointer hover:underline"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLikesModal(true);
                }}
              >
                {latestLikersWithPhotos[0].uid === user?.uid ? (
                  <>You {likeCount > 1 && `+${likeCount - 1}`}</>
                ) : (
                  <>{latestLikersWithPhotos[0].name} {likeCount > 1 && `+${likeCount - 1}`}</>
                )}
              </span>
            )}
          </div>

          <div className={styles.shareButtonWrapper} ref={shareMenuRef}>
            <button className={styles.actionBtn} onClick={handleShare}>
              <Share2 size={18} />
              <span>{t('feeds.buttons.share')}</span>
            </button>

            {showShareMenu && (
              <div className={styles.shareMenu}>
                <button
                  className={styles.shareMenuItem}
                  onClick={handleShareToFacebook}
                >
                  <Facebook size={18} />
                  <span>Share to Facebook</span>
                </button>
                <button
                  className={styles.shareMenuItem}
                  onClick={handleCopyLink}
                >
                  <Copy size={18} />
                  <span>Copy Link</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Likes Modal */}
      <LikesModal
        isOpen={showLikesModal}
        onClose={() => setShowLikesModal(false)}
        postId={feed.id}
        totalLikes={likeCount}
      />
    </motion.article>
  );
};

export default FeedCard;
