import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import {
  Heart,
  Send,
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
  const [latestLikers, setLatestLikers] = useState<Array<{
    uid: string;
    name: string;
    photoURL: string | null;
  }>>([]);
  const [loading, setLoading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showFullContent, setShowFullContent] = useState(false);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);

  // RSVP states for events
  const [rsvpStatus, setRsvpStatus] = useState<'going' | 'interested' | null>(null);
  const [rsvpGoing, setRsvpGoing] = useState(feed.eventDetails?.rsvpGoing || 0);
  const [rsvpInterested, setRsvpInterested] = useState(feed.eventDetails?.rsvpInterested || 0);

  useEffect(() => {
    const loadLikeData = async () => {
      if (user) {
        // Load like status and likers in parallel for better performance
        await Promise.all([
          checkLikeStatus(),
          fetchLatestLikers()
        ]);

        if (feed.category === 'event') {
          checkRSVPStatus();
        }
      } else {
        // Reset like state when user logs out (but keep likers list for display)
        setLiked(false);
        // Fetch likers even when logged out to show usernames
        fetchLatestLikersLoggedOut();
      }
    };

    loadLikeData();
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
    if (!user) return;
    try {
      const likersWithPhotos = await getLatestLikersWithPhotos(feed.id, 3);
      const userIndex = likersWithPhotos.findIndex(liker => liker.uid === user.uid);

      // If current user is in the list, move them to first position
      if (userIndex > 0) {
        const [userLiker] = likersWithPhotos.splice(userIndex, 1);
        likersWithPhotos.unshift(userLiker);
      } else if (userIndex === -1) {
        // Check if user has liked (they might not be in top 3)
        const userLiked = await isPostLiked(feed.id, user.uid);
        if (userLiked && likersWithPhotos.length > 0) {
          likersWithPhotos.unshift({
            uid: user.uid,
            name: user.name,
            photoURL: user.photoURL || null
          });
        }
      }

      setLatestLikers(likersWithPhotos);
    } catch (error) {
      console.error('Error fetching latest likers:', error);
    }
  };

  const fetchLatestLikersLoggedOut = async () => {
    try {
      const likersWithPhotos = await getLatestLikersWithPhotos(feed.id, 3);
      setLatestLikers(likersWithPhotos);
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

  const toggleLikeStatus = async () => {
    if (!user) {
      alert('Please log in to like posts');
      return;
    }

    if (loading) return;

    const newLikedState = !liked;
    const previousLikedState = liked;
    const previousLikeCount = likeCount;
    const previousLikers = [...latestLikers];

    // Instant UI update BEFORE setting loading state (Instagram-style)
    setLiked(newLikedState);
    setLikeCount(prev => newLikedState ? prev + 1 : prev - 1);

    // Update likers list optimistically
    if (newLikedState) {
      // Add current user to the beginning of likers list
      const updatedLikers = [{
        uid: user.uid,
        name: user.name,
        photoURL: user.photoURL || null
      }, ...latestLikers.filter(liker => liker.uid !== user.uid)].slice(0, 3);
      setLatestLikers(updatedLikers);
    } else {
      // Remove current user from likers list
      setLatestLikers(latestLikers.filter(liker => liker.uid !== user.uid));
    }

    setLoading(true);

    try {
      // Update Firestore in background
      await togglePostLike(feed.id, user.uid, user.name);

      // Notify parent if needed
      if (onLike) onLike(feed.id, newLikedState);

      // Refresh likers list to get accurate data from server
      await fetchLatestLikers();
    } catch (error) {
      console.error('Error toggling like:', error);
      // Revert optimistic update on error
      setLiked(previousLikedState);
      setLikeCount(previousLikeCount);
      setLatestLikers(previousLikers);
      toast.error('Failed to update like. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const openLikesPopup = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      alert('Please log in to view likes');
      return;
    }
    setShowLikesModal(true);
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
          <div className="relative w-full h-[320px] md:h-[450px] bg-black flex items-center justify-center overflow-hidden">

            {feed.media[currentImageIndex].type === 'image' ? (
              <img
                src={feed.media[currentImageIndex].url}
                alt={feed.media[currentImageIndex].alt || ''}
                className="h-full max-w-full object-contain"
                loading="eager"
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
                    className={`w-2 h-2 rounded-full border-0 cursor-pointer transition-all p-0 ${index === currentImageIndex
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
          {/* Like Button */}
          <div className="flex items-center gap-0">
            <Heart
              size={18}
              className={`${liked ? 'text-red-600 fill-current' : 'text-gray-600'} cursor-pointer transition-colors`}
              onClick={toggleLikeStatus}
            />
            {likeCount > 0 && (
              <span
                className="text-sm text-gray-600 cursor-pointer font-medium hover:text-gray-900 hover:bg-gray-100 transition-all px-2 py-1 rounded-md"
                onClick={openLikesPopup}
              >
                {latestLikers.length > 0 ? (
                  <>
                    {user && latestLikers[0]?.uid === user.uid ? 'You ' : (latestLikers[0]?.name || '')}
                    {likeCount > 1 && ` +${likeCount - 1}`}
                  </>
                ) : (
                  likeCount
                )}
              </span>
            )}
          </div>

          <div className="relative flex items-center ml-3" ref={shareMenuRef}>
            <button
              onClick={handleShare}
              className="relative flex items-center justify-center p-0.5 bg-transparent border-0 text-gray-600 cursor-pointer transition-colors hover:text-gray-900"
            >
              <Send size={18} className="top-1 right-2 transform" />
            </button>

            {showShareMenu && (
              <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-[100] min-w-[200px] animate-slideUp">
                <button
                  className="flex items-center gap-3 w-full px-4 py-3 bg-transparent border-0 text-gray-900 text-sm font-medium cursor-pointer transition-all hover:bg-gray-50 active:scale-[0.98] border-b border-gray-200"
                  onClick={handleShareToFacebook}
                >
                  <Facebook size={18} className="flex-shrink-0 text-gray-600" />
                  <span>Share to Facebook</span>
                </button>
                <button
                  className="flex items-center gap-3 w-full px-4 py-3 bg-transparent border-0 text-gray-900 text-sm font-medium cursor-pointer transition-all hover:bg-gray-50 active:scale-[0.98]"
                  onClick={handleCopyLink}
                >
                  <Copy size={18} className="flex-shrink-0 text-gray-600" />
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
