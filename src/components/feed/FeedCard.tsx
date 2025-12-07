import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Heart,
  MapPin,
  Calendar,
  Megaphone,
  MoreVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { FeedPost, SharePlatform } from '@/types/feed';
import { togglePostLike, isPostLiked, getLatestLikersWithPhotos, toggleEventRSVP, getUserRSVPStatus, trackPostShare } from '@services/firebase/firestore';
import { useAuth } from '@hooks/useAuth';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { getInitials } from '@/utils/getInitials';
import { useVideoVisibility } from '@hooks/useVideoVisibility';
import { VIDEO_AUTOPLAY_CONFIG } from '@/types/enums';
import EventCard from './EventCard';
import AnnouncementCard from './AnnouncementCard';
import LikesModal from './LikesModal';
import ShareButton from './ShareButton';
import SharePopup from '@components/common/SharePopup';
import ImageCarousel from './ImageCarousel';
import DoubleTapLike from '@components/ui/DoubleTapLike';
import styles from './FeedCard.module.scss';

interface FeedCardProps {
  feed: FeedPost;
  layout?: 'default' | 'compact' | 'featured';
  onLike?: (feedId: string, increment: boolean) => void;
  index?: number;
  disableAnimation?: boolean;
  showMenu?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

const FeedCard = ({ feed, layout = 'default', onLike, index = 0, disableAnimation = false, showMenu = false, onEdit, onDelete }: FeedCardProps) => {
  const { user } = useAuth();
  const { openLoginModal } = useLoginModal();
  const { t } = useTranslation();
  const navigate = useNavigate();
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
  const [showSharePopup, setShowSharePopup] = useState(false);
  const [shareCount, setShareCount] = useState(feed.shares || 0);
  const shareButtonRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [triggerLikeAnimation, setTriggerLikeAnimation] = useState(false);
  const [showMenuDropdown, setShowMenuDropdown] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number } | null>(null);

  // RSVP states for events
  const [rsvpStatus, setRsvpStatus] = useState<'going' | 'interested' | null>(null);
  const [rsvpGoing, setRsvpGoing] = useState(feed.eventDetails?.rsvpGoing || 0);
  const [rsvpInterested, setRsvpInterested] = useState(feed.eventDetails?.rsvpInterested || 0);

  // Video visibility hook - only enabled when current media is a video
  const isCurrentMediaVideo = feed.media && feed.media[currentImageIndex]?.type === 'video';
  const { videoRef, handleManualPlay } = useVideoVisibility({
    enabled: isCurrentMediaVideo,
  });

  // Sync likeCount with feed prop changes
  useEffect(() => {
    setLikeCount(feed.likes);
  }, [feed.likes]);

  // Sync shareCount with feed prop changes
  useEffect(() => {
    setShareCount(feed.shares || 0);
  }, [feed.shares]);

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


  // Pause and reset video when carousel index changes away from a video
  useEffect(() => {
    if (videoRef.current && !isCurrentMediaVideo) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [currentImageIndex, isCurrentMediaVideo]);

  // Listen for manual play events on the video
  useEffect(() => {
    if (!videoRef.current || !isCurrentMediaVideo) return;

    const videoElement = videoRef.current;

    const handlePlay = () => {
      handleManualPlay();
    };

    videoElement.addEventListener('play', handlePlay);

    return () => {
      videoElement.removeEventListener('play', handlePlay);
    };
  }, [isCurrentMediaVideo, handleManualPlay]);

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
      // Keep the likers in order by most recent (no reordering)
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
    if (!user) return openLoginModal();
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
    if (!user) return openLoginModal();
    if (likeCount <= 1) return;

    setShowLikesModal(true);
  };

  const handleShareButtonClick = () => {
    if (!user) return openLoginModal();

    setShowSharePopup(!showSharePopup);
  };


  const handleShare = async (platform: SharePlatform) => {
    if (!user) return openLoginModal();

    const success = await trackPostShare(feed.id, user.uid, user.name, platform);

    if (success) {
      // Increment local share count for immediate UI update
      setShareCount(prev => prev + 1);
    }

    setShowSharePopup(false);
  };

  const handleRSVP = async (status: 'going' | 'interested') => {
    if (!user) return openLoginModal();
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

  const handleLikeButtonAnimation = () => {
    // Always trigger animation on double-tap, even if already liked (Instagram behavior)
    setTriggerLikeAnimation(true);
    setTimeout(() => setTriggerLikeAnimation(false), 300);
  };

  const handleProfileClick = (
    e: React.MouseEvent<HTMLDivElement> | React.KeyboardEvent<HTMLDivElement>
  ) => {
    e.stopPropagation();
    if (!user) return openLoginModal();

    const path =
      user.uid === feed.author.id ? '/profile' : `/user/${feed.author.id}`;

    // Scroll to top before navigation
    window.scrollTo({ top: 0, behavior: 'instant' });

    navigate(path);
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
          <div className={styles.avatar} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={handleProfileClick} onKeyDown={(e) => e.key === 'Enter' && handleProfileClick(e)} >
            {feed.author.avatar && !avatarError ? (
              <img
                src={feed.author.avatar}
                alt={feed.author.name}
                onError={() => setAvatarError(true)}
              />
            ) : (
              <div className={styles.avatarPlaceholder}>
                {getInitials(feed.author.name)}
              </div>
            )}
          </div>
          <div className={styles.authorDetails}>
            <div
              className={styles.authorName}
              role="button"
              tabIndex={0}
              onClick={handleProfileClick}
              onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) =>
                (e.key === 'Enter' || e.key === ' ')
                  ? (e.preventDefault(), handleProfileClick(e))
                  : null
              }
              style={{ cursor: 'pointer' }}
            >
              {feed.author.name}
            </div>
            <div className={styles.postMeta}>
              <span className={styles.timestamp}>{formatTime(feed.createdAt)}</span>
              {feed.location && (
                <span className={styles.location}>
                  <MapPin size={10} />
                  <span>{feed.location}</span>
                </span>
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
        <DoubleTapLike
          onDoubleTap={toggleLikeStatus}
          isLiked={liked}
          onLikeAnimationTrigger={handleLikeButtonAnimation}
          isAuthorized={!!user}
        >
          <div className="my-2">
            <ImageCarousel
              media={feed.media}
              currentIndex={currentImageIndex}
              onIndexChange={setCurrentImageIndex}
              videoRef={isCurrentMediaVideo ? videoRef : undefined}
              videoControls={true}
              videoMuted={VIDEO_AUTOPLAY_CONFIG.MUTED}
              videoLoop={VIDEO_AUTOPLAY_CONFIG.LOOP}
              videoPlaysInline={VIDEO_AUTOPLAY_CONFIG.PLAYS_INLINE}
              videoPoster={feed.media[currentImageIndex].thumbnail}
            />
          </div>
        </DoubleTapLike>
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
          <div className="flex items-center">
            <div className={styles.likeIconWrapper}>
              <Heart
                size={22}
                className={`${liked ? 'text-red-600' : 'text-gray-600'} cursor-pointer`}
                fill={liked ? 'currentColor' : 'none'}
                onClick={toggleLikeStatus}
                style={{
                  animation: triggerLikeAnimation
                    ? 'likeHeartBounce 300ms ease-in-out'
                    : 'none'
                }}
              />
            </div>
            {likeCount > 0 && latestLikers.length > 0 && (
              <span
                className="text-sm text-gray-600 cursor-pointer font-medium hover:text-gray-900 transition-colors px-2 py-1 rounded-md"
                onClick={openLikesPopup}
              >
                {user && latestLikers[0]?.uid === user.uid ? 'You' : (latestLikers[0]?.name || '')}
                {likeCount > 1 && ` +${likeCount - 1}`}
              </span>
            )}
          </div>

          <div className="flex items-center">
            <div className="relative" ref={shareButtonRef}>
              <ShareButton
                shareCount={shareCount}
                onClick={handleShareButtonClick}
                isOpen={showSharePopup}
              />
              <SharePopup
                isOpen={showSharePopup}
                onClose={() => setShowSharePopup(false)}
                shareUrl={`${window.location.origin}/post/${feed.id}`}
                title="Check out this post"
                onShare={handleShare}
                buttonRef={shareButtonRef}
              />
            </div>
          </div>
        </div>

        {/* 3-Dot Menu */}
        {showMenu && (
          <div className={styles.actionsRight}>
            <button
              ref={menuButtonRef}
              onClick={(e) => {
                e.stopPropagation();
                if (!showMenuDropdown && menuButtonRef.current) {
                  const rect = menuButtonRef.current.getBoundingClientRect();
                  setMenuPosition({
                    top: rect.bottom + 8, // Position below the button
                    right: window.innerWidth - rect.right
                  });
                }
                setShowMenuDropdown(!showMenuDropdown);
              }}
              className="cursor-pointer transition-colors hover:opacity-70"
              title={t('profile.postOptions')}
            >
              <MoreVertical size={20} className="text-gray-600" />
            </button>
          </div>
        )}
      </div>

      {/* Dropdown Menu Portal */}
      {showMenuDropdown && menuPosition && createPortal(
        <>
          {/* Backdrop to close menu */}
          <div
            className="fixed inset-0 z-[1000]"
            onClick={() => setShowMenuDropdown(false)}
          />
          {/* Menu dropdown */}
          <div
            style={{
              position: 'fixed',
              top: `${menuPosition.top}px`,
              right: `${menuPosition.right}px`,
            }}
            className="z-[1001] bg-white rounded-lg shadow-2xl border border-gray-200 py-1.5 min-w-[160px] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenuDropdown(false);
                onEdit?.();
              }}
              className="flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors w-full text-left"
            >
              <Pencil className="w-4 h-4 flex-shrink-0" />
              <span className="font-medium">{t('profile.editPost')}</span>
            </button>
            <div className="h-px bg-gray-200 my-0.5"></div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenuDropdown(false);
                onDelete?.();
              }}
              className="flex items-center gap-2.5 px-3 py-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors w-full text-left"
            >
              <Trash2 className="w-4 h-4 flex-shrink-0" />
              <span className="font-medium">{t('profile.deletePost')}</span>
            </button>
          </div>
        </>,
        document.body
      )}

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
