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
 * - Autoplays video only once when it enters viewport on initial load
 * - Pauses video when it leaves viewport
 * - Auto-resumes from same point when scrolling back (unless video completed)
 * - Does not autoplay again once video has completed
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
    // Manual play doesn't change state - video continues normal lifecycle
  }, []);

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
              // Video was playing before - resume from same point
              if (videoElement.paused) {
                videoElement.play().catch((error) => {
                  console.error('Video resume failed:', error);
                });
              }
            }
          } else {
            // Video is not visible - pause it
            if (!videoElement.paused && playbackState !== VideoPlaybackState.COMPLETED) {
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
