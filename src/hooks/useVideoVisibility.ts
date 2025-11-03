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
 * - Scroll back during playback: Auto-resumes from paused point
 * - After completion: No auto-resume when scrolling back
 * - Manual replay after completion: Pauses on scroll away, resumes on scroll back
 * - Manual replay completion: No auto-resume again (requires manual play)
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

  const handleManualPlay = useCallback(() => {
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

    // Create intersection observer
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Video is visible
            if (playbackState === VideoPlaybackState.COMPLETED) {
              // Video already completed - do not auto-resume
              return;
            }

            if (playbackState === VideoPlaybackState.INITIAL) {
              // First time visible - autoplay
              videoElement.play().catch((error) => {
                console.error('Video autoplay failed:', error);
              });
              setPlaybackState(VideoPlaybackState.PLAYING);
            } else if (playbackState === VideoPlaybackState.PLAYING) {
              // Auto-resume if video is paused (happens when user scrolls away during playback)
              // This works for both initial playback and manual replay
              if (videoElement.paused) {
                videoElement.play().catch((error) => {
                  console.error('Video resume failed:', error);
                });
              }
            }
          } else {
            // Video is not visible - pause it (always pause when out of view)
            if (!videoElement.paused) {
              videoElement.pause();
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

    // Cleanup
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
      videoElement.removeEventListener('ended', handleEnded);
    };
  }, [enabled, playbackState]);

  return {
    videoRef,
    playbackState,
    handleManualPlay,
  };
};
