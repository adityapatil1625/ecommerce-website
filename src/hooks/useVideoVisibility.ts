import { useEffect, useRef, useState, useCallback } from 'react';
import { VideoPlaybackState, VideoIntersectionThreshold } from '@/types/enums';

interface UseVideoVisibilityOptions {
  enabled?: boolean;
}

interface UseVideoVisibilityReturn {
  videoRef: React.RefObject<HTMLVideoElement>;
  playbackState: VideoPlaybackState;
  handleManualPlay: () => void;
}

/**
 * Custom hook to manage video autoplay based on visibility
 *
 * Behavior:
 * - Initial load: Auto-plays once when video enters viewport
 * - Scroll away: Always pauses (during initial play or manual replay)
 * - Scroll back during playback: Auto-resumes from paused point (unless manually paused)
 * - After completion: No auto-resume when scrolling back
 * - Manual pause: Stays paused until manually played (like Instagram)
 * - Manual replay after completion: Pauses on scroll away, resumes on scroll back
 * - Manual replay completion: No auto-resume again (requires manual play)
 * - Tab/window hidden: Pauses video immediately
 */
export const useVideoVisibility = (
  options: UseVideoVisibilityOptions = {}
): UseVideoVisibilityReturn => {
  const { enabled = true } = options;

  const videoRef = useRef<HTMLVideoElement>(null);
  const [playbackState, setPlaybackState] = useState<VideoPlaybackState>(
    VideoPlaybackState.INITIAL
  );
  const observerRef = useRef<IntersectionObserver | null>(null);
  const wasManuallyPausedRef = useRef<boolean>(false);
  const isIntersectingRef = useRef<boolean>(false);
  const isTabVisibleRef = useRef<boolean>(true);
  const playPromiseRef = useRef<Promise<void> | null>(null);

  const handleManualPlay = useCallback(() => {
    // Clear manual pause flag when user plays
    wasManuallyPausedRef.current = false;

    // If video was completed and user manually plays, reset to PLAYING state
    // This ensures the video will pause when scrolling away during manual replay
    if (playbackState === VideoPlaybackState.COMPLETED) {
      setPlaybackState(VideoPlaybackState.PLAYING);
    }
  }, [playbackState]);

  useEffect(() => {
    if (!enabled || !videoRef.current) return;

    const videoElement = videoRef.current;

    // Listen for video completion
    const handleEnded = () => {
      setPlaybackState(VideoPlaybackState.COMPLETED);
    };

    // Track manual pause by user (only when clicking pause button)
    const handlePause = () => {
      // Only mark as manually paused if:
      // 1. Video is intersecting (in viewport)
      // 2. Tab is visible (not hidden)
      // If either is false, this pause is automatic, not manual
      if (isIntersectingRef.current && isTabVisibleRef.current) {
        wasManuallyPausedRef.current = true;
      }
    };

    // Handle page visibility changes (tab switching, minimizing browser, etc.)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Page is hidden - pause video and mark tab as hidden
        isTabVisibleRef.current = false;
        if (!videoElement.paused) {
          // Wait for any pending play promise before pausing
          if (playPromiseRef.current) {
            playPromiseRef.current.then(() => {
              videoElement.pause();
              playPromiseRef.current = null;
            }).catch(() => {
              playPromiseRef.current = null;
            });
          } else {
            videoElement.pause();
          }
        }
      } else {
        // Page is visible again - mark tab as visible
        isTabVisibleRef.current = true;

        // Auto-resume video if:
        // 1. Video is in viewport (intersecting)
        // 2. Video was not manually paused
        // 3. Video hasn't completed
        if (isIntersectingRef.current &&
            !wasManuallyPausedRef.current &&
            playbackState !== VideoPlaybackState.COMPLETED &&
            videoElement.paused) {
          playPromiseRef.current = videoElement.play().catch((error) => {
            console.error('Failed to resume video after tab switch:', error);
          });
        }
      }
    };

    // Create intersection observer
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          // Update intersecting state
          isIntersectingRef.current = entry.isIntersecting;

          if (entry.isIntersecting) {
            // Video is visible
            if (playbackState === VideoPlaybackState.COMPLETED) {
              // Video already completed - do not auto-resume
              return;
            }

            // Don't auto-resume if user manually paused
            if (wasManuallyPausedRef.current) {
              return;
            }

            if (playbackState === VideoPlaybackState.INITIAL) {
              // First time visible - autoplay
              playPromiseRef.current = videoElement.play().catch((error) => {
                console.error('Video autoplay failed:', error);
              });
              setPlaybackState(VideoPlaybackState.PLAYING);
            } else if (playbackState === VideoPlaybackState.PLAYING) {
              // Auto-resume if video is paused (happens when user scrolls away during playback)
              // This works for both initial playback and manual replay
              if (videoElement.paused) {
                playPromiseRef.current = videoElement.play().catch((error) => {
                  console.error('Video resume failed:', error);
                });
              }
            }
          } else {
            // Video is not visible - pause it (always pause when out of view)
            if (!videoElement.paused) {
              // Wait for any pending play promise before pausing
              if (playPromiseRef.current) {
                playPromiseRef.current.then(() => {
                  videoElement.pause();
                  playPromiseRef.current = null;
                }).catch(() => {
                  // Play was already interrupted
                  playPromiseRef.current = null;
                });
              } else {
                videoElement.pause();
              }
            }
          }
        });
      },
      {
        threshold: VideoIntersectionThreshold.VISIBILITY_THRESHOLD,
        rootMargin: '0px',
      }
    );

    // Start observing
    observerRef.current.observe(videoElement);
    videoElement.addEventListener('ended', handleEnded);
    videoElement.addEventListener('pause', handlePause);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
      videoElement.removeEventListener('ended', handleEnded);
      videoElement.removeEventListener('pause', handlePause);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, playbackState]);

  return {
    videoRef,
    playbackState,
    handleManualPlay,
  };
};
