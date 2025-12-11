/**
 * Video validation utilities
 * Handles video file size, duration, and format validation
 */

const MAX_VIDEO_SIZE = 30 * 1024 * 1024; // 30MB in bytes
const MAX_VIDEO_DURATION = 30; // 30 seconds
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

export interface VideoValidationResult {
  isValid: boolean;
  error?: string;
  duration?: number;
}

/**
 * Validate video file size
 */
export const validateVideoSize = (file: File): boolean => {
  return file.size <= MAX_VIDEO_SIZE;
};

/**
 * Get video duration from file
 */
export const getVideoDuration = (file: File): Promise<number> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';

    video.onloadedmetadata = () => {
      window.URL.revokeObjectURL(video.src);
      resolve(video.duration);
    };

    video.onerror = () => {
      reject(new Error('Failed to load video metadata'));
    };

    video.src = URL.createObjectURL(file);
  });
};

/**
 * Validate video duration
 */
export const validateVideoDuration = async (file: File): Promise<boolean> => {
  try {
    const duration = await getVideoDuration(file);
    return duration <= MAX_VIDEO_DURATION;
  } catch (error) {
    console.error('Error validating video duration:', error);
    return false;
  }
};

/**
 * Validate video file type
 */
export const validateVideoType = (file: File): boolean => {
  return ALLOWED_VIDEO_TYPES.includes(file.type);
};

/**
 * Comprehensive video validation
 */
export const validateVideo = async (file: File): Promise<VideoValidationResult> => {
  // Check file type
  if (!validateVideoType(file)) {
    return {
      isValid: false,
      error: 'Invalid video format. Only MP4, WebM, and QuickTime are supported.',
    };
  }

  // Check file size
  if (!validateVideoSize(file)) {
    return {
      isValid: false,
      error: `Video size must be less than ${MAX_VIDEO_SIZE / (1024 * 1024)}MB`,
    };
  }

  // Check duration
  try {
    const duration = await getVideoDuration(file);

    if (duration > MAX_VIDEO_DURATION) {
      return {
        isValid: false,
        error: `Video duration must be less than ${MAX_VIDEO_DURATION} seconds`,
        duration,
      };
    }

    return {
      isValid: true,
      duration,
    };
  } catch (error) {
    console.error('Video validation error:', error);
    return {
      isValid: false,
      error: 'Failed to validate video. Please try another file.',
    };
  }
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

/**
 * Format duration for display
 */
export const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};
