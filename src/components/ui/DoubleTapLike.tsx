import { useState, useCallback, useRef, ReactNode, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { DoubleTapTiming, DoubleTapVideoConfig, DoubleTapUIConfig } from '@/types/enums';

/**
 * Props for the DoubleTapLike component
 */
interface DoubleTapLikeProps {
  /** Content to wrap with double-tap functionality */
  children: ReactNode;
  /** Callback when double-tap like is triggered */
  onDoubleTap: () => void;
  /** Whether the content is currently liked */
  isLiked: boolean;
  /** Optional callback to trigger like button animation */
  onLikeAnimationTrigger?: () => void;
  /** Whether the user is authorized to like */
  isAuthorized?: boolean;
}

/**
 * DoubleTapLike Component - Instagram-style double-tap to like interaction
 *
 * Features:
 * - Desktop: Single tap = play/pause, Double tap = seek ±10s (no like)
 * - Mobile: Single tap = play/pause, Double tap = like + heart animation
 * - Prevents first tap from changing video state on double-tap
 * - Shows animated heart overlay on like
 *
 * @param props - Component props
 * @returns JSX element with double-tap functionality
 */
const DoubleTapLike = ({ children, onDoubleTap, isLiked, onLikeAnimationTrigger, isAuthorized = true }: DoubleTapLikeProps) => {
  const [showHeart, setShowHeart] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const lastTapRef = useRef<number>(0);
  const heartTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const videoStateBeforeFirstTapRef = useRef<{ isPlaying: boolean } | null>(null);
  const firstTapTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Detect mobile device - check for touch support
  useEffect(() => {
    const checkMobile = () => {
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const isSmallScreen = window.innerWidth < DoubleTapUIConfig.MOBILE_BREAKPOINT;
      setIsMobile(isTouchDevice || isSmallScreen);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Handle touch events for mobile devices
  const handleTouch = useCallback(
    (e: React.TouchEvent) => {
      const target = e.target as HTMLElement;
      const isVideo = target.tagName === "VIDEO" || target.closest("video");
      const now = Date.now();
      const timeSinceLastTap = now - lastTapRef.current;

      // Get video element if exists
      const videoElement = isVideo
        ? (target.tagName === "VIDEO" ? target : target.closest("video")) as HTMLVideoElement
        : null;

      // -----------------------------
      // FIRST TAP (Single Tap)
      // -----------------------------
      if (timeSinceLastTap >= DoubleTapTiming.DOUBLE_TAP_DELAY || timeSinceLastTap <= 0) {
        lastTapRef.current = now;

        // Save video state BEFORE the first tap triggers play/pause
        if (isVideo && videoElement) {
          videoStateBeforeFirstTapRef.current = {
            isPlaying: !videoElement.paused
          };

          // Clear any existing timeout
          if (firstTapTimeoutRef.current) {
            clearTimeout(firstTapTimeoutRef.current);
          }

          // Set timeout to reset video state reference after double-tap window
          firstTapTimeoutRef.current = setTimeout(() => {
            videoStateBeforeFirstTapRef.current = null;
          }, DoubleTapTiming.DOUBLE_TAP_DELAY);
        }

        // Allow default video play/pause behavior for single tap
        return;
      }

      // -----------------------------
      // SECOND TAP → Double Tap
      // -----------------------------
      // Clear the first tap timeout
      if (firstTapTimeoutRef.current) {
        clearTimeout(firstTapTimeoutRef.current);
        firstTapTimeoutRef.current = null;
      }

      // Prevent default behavior on double tap
      e.preventDefault();
      e.stopPropagation();

      // MOBILE: Like behavior (Instagram-style) - NO SEEKING
      if (isVideo && videoElement) {
        // Restore video to the state BEFORE the first tap
        if (videoStateBeforeFirstTapRef.current) {
          const wasPlaying = videoStateBeforeFirstTapRef.current.isPlaying;

          // Restore to the state BEFORE the first tap
          if (wasPlaying && videoElement.paused) {
            videoElement.play().catch((error) => {
              console.error('Failed to restore video play state:', error);
            });
          } else if (!wasPlaying && !videoElement.paused) {
            videoElement.pause();
          }

          videoStateBeforeFirstTapRef.current = null;
        }
      }

      // TRIGGER LIKE on mobile for both videos and images
      if (!isLiked) onDoubleTap();
      if (onLikeAnimationTrigger) onLikeAnimationTrigger();

      // HEART ANIMATION
      if (isAuthorized) {
        setShowHeart(false);
        setTimeout(() => setShowHeart(true), 0);

        if (heartTimeoutRef.current) clearTimeout(heartTimeoutRef.current);
        heartTimeoutRef.current = setTimeout(() => {
          setShowHeart(false);
        }, DoubleTapTiming.HEART_ANIMATION_DURATION);
      }

      lastTapRef.current = 0;
    },
    [isLiked, onDoubleTap, onLikeAnimationTrigger, isAuthorized]
  );

  // Handle mouse events for desktop devices
  const handleTap = useCallback(
  (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const isVideo = target.tagName === "VIDEO" || target.closest("video");
    const now = Date.now();
    const timeSinceLastTap = now - lastTapRef.current;

    // Get video element if exists
    const videoElement = isVideo
      ? (target.tagName === "VIDEO" ? target : target.closest("video")) as HTMLVideoElement
      : null;

    // -----------------------------
    // FIRST CLICK (Single Tap)
    // -----------------------------
    if (timeSinceLastTap >= DoubleTapTiming.DOUBLE_TAP_DELAY || timeSinceLastTap <= 0) {
      lastTapRef.current = now;

      // Save video state BEFORE the first tap triggers play/pause
      if (isVideo && videoElement) {
        videoStateBeforeFirstTapRef.current = {
          isPlaying: !videoElement.paused
        };

        // Clear any existing timeout
        if (firstTapTimeoutRef.current) {
          clearTimeout(firstTapTimeoutRef.current);
        }

        // Set timeout to reset video state reference after double-tap window
        firstTapTimeoutRef.current = setTimeout(() => {
          videoStateBeforeFirstTapRef.current = null;
        }, DoubleTapTiming.DOUBLE_TAP_DELAY);
      }

      // Allow default video play/pause behavior for single tap
      return;
    }

    // -----------------------------
    // SECOND CLICK → Double Tap
    // -----------------------------
    // Clear the first tap timeout
    if (firstTapTimeoutRef.current) {
      clearTimeout(firstTapTimeoutRef.current);
      firstTapTimeoutRef.current = null;
    }

    // Stop video play/pause for the 2nd tap
    if (isVideo) {
      e.preventDefault();
      e.stopPropagation();
    }

    // MOBILE: Like behavior (Instagram-style)
    // Restore video state to what it was before first tap, then trigger like
    if (isMobile && isVideo && videoElement) {
      // Restore video to the state BEFORE the first tap
      if (videoStateBeforeFirstTapRef.current) {
        const wasPlaying = videoStateBeforeFirstTapRef.current.isPlaying;

        // Restore to the state BEFORE the first tap
        if (wasPlaying && videoElement.paused) {
          videoElement.play().catch((error) => {
            console.error('Failed to restore video play state:', error);
          });
        } else if (!wasPlaying && !videoElement.paused) {
          videoElement.pause();
        }

        videoStateBeforeFirstTapRef.current = null;
      }

      // No seeking on mobile - only like action will happen below
      e.preventDefault();
      e.stopPropagation();
    }

    // DESKTOP: SEEK FORWARD/BACKWARD (no like action)
    if (!isMobile && isVideo && videoElement) {
      // Restore video state first
      if (videoStateBeforeFirstTapRef.current) {
        const wasPlaying = videoStateBeforeFirstTapRef.current.isPlaying;

        if (wasPlaying && videoElement.paused) {
          videoElement.play().catch((error) => {
            console.error('Failed to restore video play state:', error);
          });
        } else if (!wasPlaying && !videoElement.paused) {
          videoElement.pause();
        }

        videoStateBeforeFirstTapRef.current = null;
      }

      // Now perform seeking
      const rect = videoElement.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const half = rect.width / 2;

      if (clickX < half) {
        // Seek backward
        videoElement.currentTime = Math.max(0, videoElement.currentTime - DoubleTapVideoConfig.SEEK_AMOUNT);
      } else {
        // Seek forward
        videoElement.currentTime = Math.min(
          videoElement.duration,
          videoElement.currentTime + DoubleTapVideoConfig.SEEK_AMOUNT
        );
      }
    }

    // LIKE LOGIC
    // Desktop videos: NO like (only seek)
    // Mobile videos: Like + heart animation
    // All images: Like + heart animation
    const shouldTriggerLike = (isVideo && isMobile) || !isVideo;

    if (shouldTriggerLike) {
      if (!isLiked) onDoubleTap();
      if (onLikeAnimationTrigger) onLikeAnimationTrigger();

      // HEART ANIMATION
      if (isAuthorized) {
        setShowHeart(false);
        setTimeout(() => setShowHeart(true), 0);

        if (heartTimeoutRef.current) clearTimeout(heartTimeoutRef.current);
        heartTimeoutRef.current = setTimeout(() => {
          setShowHeart(false);
        }, DoubleTapTiming.HEART_ANIMATION_DURATION);
      }
    }

    lastTapRef.current = 0;
  },
  [isMobile, isLiked, onDoubleTap, onLikeAnimationTrigger, isAuthorized]
);

  return (
    <div
      className="relative select-none"
      onClick={!isMobile ? handleTap : undefined}
      onTouchEnd={isMobile ? handleTouch : undefined}
      style={{
        WebkitTapHighlightColor: 'transparent',
        overflow: 'hidden'
      }}
    >
      {children}

      {/* Instant heart overlay - centered with scale animation */}
      {showHeart && (
        <div className="doubleTapHeartOverlay">
          <div className="animateInstagramHeart">
            <Heart
              size={DoubleTapUIConfig.HEART_SIZE}
              strokeWidth={0}
              fill="#ed4956"
              className="drop-shadow-[0_0_8px_rgba(237,73,86,0.6)] drop-shadow-[0_0_16px_rgba(237,73,86,0.4)] drop-shadow-[0_0_24px_rgba(237,73,86,0.3)]"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default DoubleTapLike;
