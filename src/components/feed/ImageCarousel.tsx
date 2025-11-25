import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CarouselTiming, CAROUSEL_SWIPE_CONFIG, CarouselBreakpoint } from '@/types/enums';

interface MediaItem {
  url: string;
  type: 'image' | 'video';
  alt?: string;
  thumbnail?: string;
}

interface ImageCarouselProps {
  media: MediaItem[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  videoRef?: React.RefObject<HTMLVideoElement>;
  videoControls?: boolean;
  videoMuted?: boolean;
  videoLoop?: boolean;
  videoPlaysInline?: boolean;
  videoPoster?: string;
}

const ImageCarousel = ({
  media,
  currentIndex,
  onIndexChange,
  videoRef,
  videoControls = true,
  videoMuted = true,
  videoLoop = false,
  videoPlaysInline = true,
  videoPoster,
}: ImageCarouselProps) => {
  const [showCount, setShowCount] = useState(media.length > 1);
  const [isMobile, setIsMobile] = useState(false);
  const [direction, setDirection] = useState(0);
  const [containerHeight, setContainerHeight] = useState<number | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Detect mobile/desktop
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < CarouselBreakpoint.MOBILE_MAX);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Calculate container height based on first media item (Instagram/Facebook behavior)
  useEffect(() => {
    if (media.length === 0) return;

    const firstMedia = media[0];
    const calculateHeight = () => {
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const isMobileView = screenWidth < CarouselBreakpoint.MOBILE_MAX;

      // Desktop: Fixed height of 500px (same as before)
      // Mobile: Calculate based on image aspect ratio with constraints
      if (!isMobileView) {
        // Desktop: use fixed height for consistent sizing
        setContainerHeight(500);
        setImageLoaded(true);
        return;
      }

      // Mobile: Calculate based on image dimensions
      if (firstMedia.type === 'image') {
        const img = new Image();
        img.onload = () => {
          const aspectRatio = img.naturalHeight / img.naturalWidth;
          let calculatedHeight = screenWidth * aspectRatio;

          // Mobile constraints
          const maxHeightMobile = screenHeight * 0.75; // 75% of screen height
          const minHeightMobile = 300; // Minimum 300px to prevent shrinking

          calculatedHeight = Math.min(calculatedHeight, maxHeightMobile);
          calculatedHeight = Math.max(calculatedHeight, minHeightMobile);

          setContainerHeight(calculatedHeight);
          setImageLoaded(true);
        };
        img.onerror = () => {
          // Fallback if image fails to load
          setContainerHeight(400);
          setImageLoaded(true);
        };
        img.src = firstMedia.url;
      } else {
        // For videos on mobile, use default height
        setContainerHeight(400);
        setImageLoaded(true);
      }
    };

    calculateHeight();
    window.addEventListener('resize', calculateHeight);
    return () => window.removeEventListener('resize', calculateHeight);
  }, [media]);

  // Aggressive preloading for Instagram-like instant image display
  useEffect(() => {
    const preloadImage = (url: string, priority: 'high' | 'low' = 'low') => {
      return new Promise<void>((resolve) => {
        const img = new Image();

        // Set fetchpriority for better preloading (lowercase for DOM attribute)
        if (priority === 'high') {
          img.setAttribute('fetchpriority', 'high');
        }

        img.onload = () => {
          setLoadedImages(prev => new Set(prev).add(url));
          resolve();
        };

        img.onerror = () => {
          console.error(`Failed to preload image: ${url}`);
          resolve();
        };

        img.src = url;
      });
    };

    // Priority 1: Preload current image immediately with high priority
    if (media[currentIndex]?.type === 'image') {
      preloadImage(media[currentIndex].url, 'high');
    }

    // Priority 2: Preload adjacent images with high priority
    const adjacentPromises = [];
    if (currentIndex > 0 && media[currentIndex - 1]?.type === 'image') {
      adjacentPromises.push(preloadImage(media[currentIndex - 1].url, 'high'));
    }
    if (currentIndex < media.length - 1 && media[currentIndex + 1]?.type === 'image') {
      adjacentPromises.push(preloadImage(media[currentIndex + 1].url, 'high'));
    }

    // Priority 3: Preload remaining images in background with low priority
    Promise.all(adjacentPromises).then(() => {
      media.forEach((item, index) => {
        if (
          item.type === 'image' &&
          index !== currentIndex &&
          index !== currentIndex - 1 &&
          index !== currentIndex + 1
        ) {
          preloadImage(item.url, 'low');
        }
      });
    });
  }, [currentIndex, media]);

  // Auto-hide count after 3 seconds of inactivity (mobile only)
  const resetHideTimer = useCallback(() => {
    if (!isMobile || media.length <= 1) return;

    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
    }

    setShowCount(true);

    hideTimerRef.current = setTimeout(() => {
      setShowCount(false);
    }, CarouselTiming.COUNT_HIDE_DELAY);
  }, [isMobile, media.length]);

  // Initialize hide timer on mount
  useEffect(() => {
    if (media.length > 1 && isMobile) {
      resetHideTimer();
    }

    return () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, [media.length, isMobile, resetHideTimer]);

  // Navigation handlers - NO CIRCULAR NAVIGATION
  const navigateToIndex = useCallback(
    (newIndex: number) => {
      if (newIndex < 0 || newIndex >= media.length) return;

      setDirection(newIndex > currentIndex ? 1 : -1);
      onIndexChange(newIndex);
      resetHideTimer();
    },
    [currentIndex, media.length, onIndexChange, resetHideTimer]
  );

  const handlePrevious = useCallback(() => {
    if (currentIndex === 0) return;
    navigateToIndex(currentIndex - 1);
  }, [currentIndex, navigateToIndex]);

  const handleNext = useCallback(() => {
    if (currentIndex === media.length - 1) return;
    navigateToIndex(currentIndex + 1);
  }, [currentIndex, media.length, navigateToIndex]);

  // Swipe/drag handlers with boundary checks and smooth preview
  const handleDragEnd = useCallback(
    (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const { offset, velocity } = info;
      const swipe = Math.abs(offset.x) * velocity.x;

      // Swipe left (next) - only if not at last image
      if (
        currentIndex < media.length - 1 &&
        (swipe < -CAROUSEL_SWIPE_CONFIG.SWIPE_THRESHOLD * CAROUSEL_SWIPE_CONFIG.SWIPE_CONFIDENCE ||
          offset.x < -CAROUSEL_SWIPE_CONFIG.SWIPE_THRESHOLD)
      ) {
        handleNext();
      }
      // Swipe right (previous) - only if not at first image
      else if (
        currentIndex > 0 &&
        (swipe > CAROUSEL_SWIPE_CONFIG.SWIPE_THRESHOLD * CAROUSEL_SWIPE_CONFIG.SWIPE_CONFIDENCE ||
          offset.x > CAROUSEL_SWIPE_CONFIG.SWIPE_THRESHOLD)
      ) {
        handlePrevious();
      }
    },
    [currentIndex, media.length, handleNext, handlePrevious]
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        handlePrevious();
      } else if (e.key === 'ArrowRight' && currentIndex < media.length - 1) {
        e.preventDefault();
        handleNext();
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('keydown', handleKeyDown);
      return () => container.removeEventListener('keydown', handleKeyDown);
    }
  }, [handlePrevious, handleNext, currentIndex, media.length]);

  // Instagram-style slide animation variants with preview offset
  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? '100%' : '-100%',
      opacity: 1,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      x: direction > 0 ? '-100%' : '100%',
      opacity: 1,
    }),
  };

  const currentMedia = media[currentIndex];
  const isVideo = currentMedia.type === 'video';

  // Check if arrows should be shown
  const showLeftArrow = media.length > 1 && currentIndex > 0;
  const showRightArrow = media.length > 1 && currentIndex < media.length - 1;

  return (
    <div
      ref={containerRef}
      className="relative w-full bg-black flex items-center justify-center overflow-hidden touch-pan-y"
      style={{
        height: containerHeight ? `${containerHeight}px` : (isMobile ? '400px' : '500px'),
        minHeight: isMobile ? '300px' : '500px',
        maxHeight: isMobile ? '75vh' : '500px',
      }}
      role="region"
      aria-label="Image carousel"
      aria-live="polite"
      tabIndex={0}
      onMouseEnter={resetHideTimer}
      onTouchStart={resetHideTimer}
    >
      {/* Image/Video Container */}
      <AnimatePresence initial={false} custom={direction} mode="wait">
        <motion.div
          key={currentIndex}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            x: {
              type: 'tween',
              duration: 0.25,
              ease: [0.32, 0.72, 0, 1],
            },
            opacity: { duration: 0.25 },
          }}
          drag={media.length > 1 ? 'x' : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.15}
          dragDirectionLock={true}
          dragTransition={{ bounceStiffness: 300, bounceDamping: 30 }}
          onDragEnd={handleDragEnd}
          className="absolute inset-0 flex items-center justify-center cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'pan-y', willChange: 'transform' }}
        >
          {isVideo ? (
            <video
              ref={videoRef}
              src={currentMedia.url}
              controls={videoControls}
              muted={videoMuted}
              loop={videoLoop}
              playsInline={videoPlaysInline}
              poster={videoPoster || currentMedia.thumbnail}
              className={`w-full h-full select-none ${isMobile ? 'object-cover' : 'object-contain'}`}
              style={{
                objectFit: isMobile ? 'cover' : 'contain',
                width: '100%',
                height: '100%'
              }}
              aria-label={currentMedia.alt || `Video ${currentIndex + 1} of ${media.length}`}
            />
          ) : (
            <img
              src={currentMedia.url}
              alt={currentMedia.alt || `Image ${currentIndex + 1} of ${media.length}`}
              className={`w-full h-full select-none ${isMobile ? 'object-cover' : 'object-contain'}`}
              draggable={false}
              loading="eager"
              decoding="async"
              onLoad={() => setLoadedImages(prev => new Set(prev).add(currentMedia.url))}
              {...({ fetchpriority: 'high' } as any)}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Image Count (Mobile Only, Instagram Style) */}
      {media.length > 1 && isMobile && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: showCount ? 1 : 0 }}
          transition={{ duration: CarouselTiming.COUNT_FADE_DURATION / 1000 }}
          aria-hidden={!showCount}
          className="absolute top-1.5 right-1.5 bg-black/60 text-white font-medium px-1.5 py-0.5 z-10 pointer-events-none"
          style={{
            fontSize: '10px',
            borderRadius: '4px',
          }}
        >
          {currentIndex + 1}/{media.length}
        </motion.div>
      )}

      {/* Left Arrow - Only show if not at first image */}
      {showLeftArrow && (
        <button
          onClick={handlePrevious}
          className="absolute top-1/2 -translate-y-1/2 left-2 md:left-4 bg-black/50 hover:bg-black/70 text-white border-0 w-7 h-7 md:w-10 md:h-10 rounded-full flex items-center justify-center cursor-pointer transition-all z-20 active:scale-90"
          aria-label="Previous image"
        >
          <ChevronLeft className="w-4 h-4 md:w-6 md:h-6" />
        </button>
      )}

      {/* Right Arrow - Only show if not at last image */}
      {showRightArrow && (
        <button
          onClick={handleNext}
          className="absolute top-1/2 -translate-y-1/2 right-2 md:right-4 bg-black/50 hover:bg-black/70 text-white border-0 w-7 h-7 md:w-10 md:h-10 rounded-full flex items-center justify-center cursor-pointer transition-all z-20 active:scale-90"
          aria-label="Next image"
        >
          <ChevronRight className="w-4 h-4 md:w-6 md:h-6" />
        </button>
      )}

      {/* Pagination Dots (Mobile Only) - Instagram Style */}
      {media.length > 1 && isMobile && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1 z-10">
          {media.map((_, index) => (
            <motion.button
              key={index}
              onClick={() => navigateToIndex(index)}
              className={`border-0 cursor-pointer p-0 ${
                index === currentIndex
                  ? 'bg-white'
                  : 'bg-white/50 hover:bg-white/70'
              }`}
              animate={{
                width: index === currentIndex ? '18px' : '6px',
                height: '6px',
                borderRadius: index === currentIndex ? '3px' : '50%',
              }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 35,
                mass: 0.5,
              }}
              aria-label={`Go to image ${index + 1}`}
              aria-current={index === currentIndex ? 'true' : 'false'}
            />
          ))}
        </div>
      )}

      {/* Pagination Dots (Desktop) - Instagram Style */}
      {media.length > 1 && !isMobile && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          {media.map((_, index) => (
            <motion.button
              key={index}
              onClick={() => navigateToIndex(index)}
              className={`border-0 cursor-pointer p-0 ${
                index === currentIndex
                  ? 'bg-white'
                  : 'bg-white/50 hover:bg-white/70'
              }`}
              animate={{
                width: index === currentIndex ? '24px' : '8px',
                height: '8px',
                borderRadius: index === currentIndex ? '4px' : '50%',
              }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 35,
                mass: 0.5,
              }}
              aria-label={`Go to image ${index + 1}`}
              aria-current={index === currentIndex ? 'true' : 'false'}
            />
          ))}
        </div>
      )}

      {/* Screen Reader Announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Image {currentIndex + 1} of {media.length}
      </div>
    </div>
  );
};

export default ImageCarousel;