import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
  X,
  Image as ImageIcon,
  Video as VideoIcon,
  Smile,
  MapPin,
  Loader2,
  Calendar,
  Clock,
} from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { PostType, Language } from '@/types/enums';
import { createPost } from '@services/firebase/firestore';
import { uploadPostImages, uploadPostVideo } from '@services/firebase/storage';
import { CreatePostData } from '@/types/post';
import toast from 'react-hot-toast';
import imageCompression from 'browser-image-compression';
interface PostComposerProps {
  isOpen: boolean;
  onClose: () => void;
  postType?: PostType;
  onPostCreated?: () => void;
}

interface DiscardConfirmProps {
  isOpen: boolean;
  onDiscard: () => void;
  onKeepEditing: () => void;
}

interface MediaSwitchConfirmProps {
  isOpen: boolean;
  mediaType: 'photo' | 'video';
  onConfirm: () => void;
  onCancel: () => void;
}

import { EMOJI_LIST } from '@/constants/emojis';

// Media Switch Confirmation Dialog
const MediaSwitchConfirmDialog: React.FC<MediaSwitchConfirmProps> = ({
  isOpen,
  mediaType,
  onConfirm,
  onCancel
}) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  const message = mediaType === 'photo'
    ? t('composer.removeVideoToAddPhotos') || 'Remove the video to add photos?'
    : t('composer.removePhotosToAddVideo') || 'Remove photos to add a video?';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/25" onClick={onCancel} />
      <div
        className="relative bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200"
        role="alertdialog"
        aria-labelledby="media-switch-title"
        aria-describedby="media-switch-desc"
      >
        <h3 id="media-switch-title" className="text-lg font-semibold text-gray-900 mb-2">
          {t('composer.switchMedia') || 'Switch Media Type'}
        </h3>
        <p id="media-switch-desc" className="text-sm text-gray-600 mb-6">
          {message}
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {t('common.cancel') || 'Cancel'}
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 bg-primary hover:bg-primary-dark rounded-lg font-medium text-white transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {t('common.confirm') || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Photo/Video Icon with Animation
interface PhotoVideoIconProps {
  onClick: () => void;
  disabled: boolean;
  isDulled?: boolean;
  ariaLabel: string;
  tooltipText?: string;
}

const PhotoVideoIcon: React.FC<PhotoVideoIconProps> = ({
  onClick,
  disabled,
  isDulled = false,
  ariaLabel,
  tooltipText
}) => {
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setShowVideo(prev => !prev);
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative group">
      <button
        onClick={onClick}
        className={`p-1.5 hover:bg-gray-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 relative overflow-hidden ${isDulled ? 'opacity-40 cursor-not-allowed' : ''
          }`}
        disabled={disabled}
        aria-label={ariaLabel}
        title={tooltipText || ariaLabel}
      >
        <div className="relative h-6 w-6">
          <ImageIcon
            className={`h-6 w-6 text-gray-600 absolute inset-0 transition-all duration-700 ease-in-out ${showVideo ? 'opacity-0 -translate-y-2 scale-75' : 'opacity-100 translate-y-0 scale-100'
              }`}
          />
          <VideoIcon
            className={`h-6 w-6 text-gray-600 absolute inset-0 transition-all duration-700 ease-in-out ${showVideo ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-75'
              }`}
          />
        </div>
      </button>
      {isDulled && tooltipText && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
          {tooltipText}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-gray-900" />
        </div>
      )}
    </div>
  );
};

const DiscardConfirmDialog: React.FC<DiscardConfirmProps> = ({ isOpen, onDiscard, onKeepEditing }) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/25" onClick={onKeepEditing} />
      <div
        className="relative bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200"
        role="alertdialog"
        aria-labelledby="discard-title"
        aria-describedby="discard-desc"
      >
        <h3 id="discard-title" className="text-lg font-semibold text-gray-900 mb-2">
          {t('composer.discardTitle')}
        </h3>
        <p id="discard-desc" className="text-sm text-gray-600 mb-6">
          {t('composer.discardMessage')}
        </p>
        <div className="flex gap-3">
          <button
            onClick={onKeepEditing}
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {t('composer.keepEditing')}
          </button>
          <button
            onClick={onDiscard}
            className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 rounded-lg font-medium text-white transition-colors focus:outline-none focus:ring-2 focus:ring-red-500/30"
          >
            {t('composer.discard')}
          </button>
        </div>
      </div>
    </div>
  );
};

export const PostComposer: React.FC<PostComposerProps> = ({
  isOpen,
  onClose,
  postType = PostType.POST,
  onPostCreated,
}) => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<string[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [eventStartDate, setEventStartDate] = useState('');
  const [eventEndDate, setEventEndDate] = useState('');
  const [eventVenue, setEventVenue] = useState('');
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showMediaSwitchConfirm, setShowMediaSwitchConfirm] = useState(false);
  const [pendingMediaType, setPendingMediaType] = useState<'photo' | 'video' | null>(null);

  // New features state
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  const [locationInput, setLocationInput] = useState('');
  const [locationIconAnimate, setLocationIconAnimate] = useState(false);
  const [showLocationError, setShowLocationError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const previousOverflowRef = useRef<string>('');

  // Helper: clean up created object URLs
  const revokeObjectURLs = useCallback(() => {
    objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
    objectUrlsRef.current = [];
  }, []);

  // Helper: reset body overflow to allow scrolling
  const resetBodyOverflow = useCallback(() => {
    document.body.style.overflow = '';
    document.body.style.removeProperty('overflow');
  }, []);

  // Check if form has unsaved changes
  const hasUnsavedChanges = () => {
    return content.trim().length > 0 ||
      title.trim().length > 0 ||
      mediaFiles.length > 0 ||
      videoFile !== null ||
      eventStartDate !== '' ||
      eventEndDate !== '' ||
      eventVenue.trim().length > 0 ||
      locationInput.trim().length > 0;
  };

  // Close all pickers
  const closeAllPickers = () => {
    setShowEmojiPicker(false);
    setShowLocationPicker(false);
  };

  // Get user's first name
  const getUserFirstName = () => {
    if (!user?.name) return '';
    const firstName = user.name.split(' ')[0];
    return firstName;
  };

  // Cleanup overflow on component unmount (handles navigation away)
  useEffect(() => {
    return () => {
      // Always reset overflow when component unmounts
      resetBodyOverflow();
    };
  }, [resetBodyOverflow]);

  // Focus trap & keyboard handling
  useEffect(() => {
    if (!isOpen) return;

    previousActiveElementRef.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showDiscardConfirm) {
        if (showEmojiPicker || showLocationPicker) {
          closeAllPickers();
        } else {
          handleCloseAttempt();
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && isPostEnabled()) {
        e.preventDefault();
        handleSubmit();
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    setTimeout(() => {
      textareaRef.current?.focus();
    }, 50);

    // Store and set overflow
    previousOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      // Reset overflow when closing modal
      if (previousOverflowRef.current) {
        document.body.style.overflow = previousOverflowRef.current;
      } else {
        resetBodyOverflow();
      }
      previousActiveElementRef.current?.focus();
    };
  }, [isOpen, showDiscardConfirm, showEmojiPicker, showLocationPicker]); // eslint-disable-line

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 300)}px`;
    }
  }, [content]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      // Ensure overflow is reset when modal closes
      resetBodyOverflow();

      revokeObjectURLs();
      setContent('');
      setTitle('');
      setMediaFiles([]);
      setMediaPreviews([]);
      setVideoFile(null);
      setVideoPreview(null);
      setEventStartDate('');
      setEventEndDate('');
      setEventVenue('');
      setShowDiscardConfirm(false);
      setLocationInput('');
      setShowLocationError(false);
      setLocationIconAnimate(false);
      closeAllPickers();
    }
  }, [isOpen, revokeObjectURLs, resetBodyOverflow]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Element;
      if (showEmojiPicker && !target.closest('[data-emoji-picker]')) {
        setShowEmojiPicker(false);
      }
      if (showLocationPicker && !target.closest('[data-location-picker]')) {
        setShowLocationPicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmojiPicker, showLocationPicker]);

  const handleCloseAttempt = () => {
    if (hasUnsavedChanges() && !isSubmitting) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  };

  const handleDiscard = () => {
    setShowDiscardConfirm(false);
    revokeObjectURLs();
    // Ensure overflow is reset before closing
    resetBodyOverflow();
    onClose();
  };

  const isPostEnabled = () => {
    const hasContent = content.trim().length > 0;
    const hasMedia = mediaFiles.length > 0 || videoFile !== null;

    // For all post types, require either content or media
    const hasContentOrMedia = hasContent || hasMedia;

    if (postType === PostType.EVENT) {
      const hasTitle = title.trim().length > 0;
      const hasEventDetails = eventStartDate && eventEndDate;
      return hasTitle && hasEventDetails && hasContentOrMedia && !isSubmitting;
    }

    if (postType === PostType.ANNOUNCEMENT) {
      const hasTitle = title.trim().length > 0;
      return hasTitle && hasContentOrMedia && !isSubmitting;
    }

    // Regular posts require content or media (location optional but recommended)
    return hasContentOrMedia && !isSubmitting;
  };

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  }, [mediaFiles]); // eslint-disable-line

  // Helper function to validate video duration and size
  const validateVideo = (file: File): Promise<boolean> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.preload = 'metadata';

      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        const duration = video.duration;

        // Check duration (30 seconds max)
        if (duration > 30) {
          toast.error(t('composer.videoDurationError') || 'Video must be 30 seconds or less');
          resolve(false);
          return;
        }

        // Check file size (30 MB max)
        if (file.size > 30 * 1024 * 1024) {
          toast.error(t('composer.videoSizeError') || 'Video must be 30 MB or less');
          resolve(false);
          return;
        }

        resolve(true);
      };

      video.onerror = () => {
        toast.error(t('composer.videoLoadError') || 'Failed to load video');
        resolve(false);
      };

      video.src = URL.createObjectURL(file);
    });
  };

  // Helper function to compress images
  const compressImage = async (file: File): Promise<File> => {
    try {
      const options = {
        maxSizeMB: 0.5, // Compress to max 0.5MB
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        quality: 0.6, // Low quality as requested
      };
      const compressedFile = await imageCompression(file, options);
      return compressedFile;
    } catch (error) {
      console.error('Error compressing image:', error);
      return file; // Return original if compression fails
    }
  };

  const processFiles = async (files: File[]) => {
    if (files.length === 0) return;

    const isVideo = files[0].type.startsWith('video/');

    if (isVideo) {
      const video = files[0];

      // Validate video
      const isValid = await validateVideo(video);
      if (!isValid) return;

      // Check if photos exist - need confirmation
      if (mediaFiles.length > 0) {
        setPendingMediaType('video');
        setShowMediaSwitchConfirm(true);
        return;
      }

      revokeObjectURLs();
      const url = URL.createObjectURL(video);
      objectUrlsRef.current.push(url);
      setVideoFile(video);
      setVideoPreview(url);
      setMediaFiles([]);
      setMediaPreviews([]);
    } else {
      const imageFiles = files.filter(f => f.type.startsWith('image/')).slice(0, 4);

      // Check if we already have 4 photos
      if (mediaFiles.length >= 4) {
        toast.error(t('composer.maxImagesError') || 'Maximum 4 photos allowed');
        return;
      }

      // Check if adding these would exceed 4
      if (imageFiles.length + mediaFiles.length > 4) {
        toast.error(t('composer.maxImagesError') || 'Maximum 4 photos allowed');
        return;
      }

      // Check if video exists - need confirmation
      if (videoFile) {
        setPendingMediaType('photo');
        setShowMediaSwitchConfirm(true);
        return;
      }

      // Compress images
      const compressedFiles = await Promise.all(
        imageFiles.map(file => compressImage(file))
      );

      const newFiles = [...mediaFiles, ...compressedFiles].slice(0, 4);
      const newPreviews = newFiles.map(file => {
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.push(url);
        return url;
      });

      setMediaFiles(newFiles);
      setMediaPreviews(newPreviews);
      setVideoFile(null);
      setVideoPreview(null);
    }
  };

  const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    processFiles(files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleMediaSwitchConfirm = () => {
    if (pendingMediaType === 'video') {
      // Clear photos and allow video to be added
      setMediaFiles([]);
      setMediaPreviews([]);
      revokeObjectURLs();
    } else if (pendingMediaType === 'photo') {
      // Clear video and allow photos to be added
      if (videoPreview) {
        URL.revokeObjectURL(videoPreview);
        objectUrlsRef.current = objectUrlsRef.current.filter(u => u !== videoPreview);
      }
      setVideoFile(null);
      setVideoPreview(null);
    }
    setShowMediaSwitchConfirm(false);
    setPendingMediaType(null);
    // Trigger file input again
    fileInputRef.current?.click();
  };

  const handleMediaSwitchCancel = () => {
    setShowMediaSwitchConfirm(false);
    setPendingMediaType(null);
  };

  const handleMediaIconClick = () => {
    // If video exists, show confirmation to remove it
    if (videoFile && !showMediaSwitchConfirm) {
      setPendingMediaType('photo');
      setShowMediaSwitchConfirm(true);
      return;
    }
    // If no video, allow file selection
    fileInputRef.current?.click();
  };

  const handleRemoveMedia = (index: number) => {
    const urlToRevoke = mediaPreviews[index];
    if (urlToRevoke) {
      URL.revokeObjectURL(urlToRevoke);
      objectUrlsRef.current = objectUrlsRef.current.filter(u => u !== urlToRevoke);
    }
    const newFiles = mediaFiles.filter((_, i) => i !== index);
    const newPreviews = mediaPreviews.filter((_, i) => i !== index);
    setMediaFiles(newFiles);
    setMediaPreviews(newPreviews);
  };

  const handleRemoveVideo = () => {
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
      objectUrlsRef.current = objectUrlsRef.current.filter(u => u !== videoPreview);
    }
    setVideoFile(null);
    setVideoPreview(null);
  };

  const extractHashtags = (text: string): { tags: string[]; cleanedText: string } => {
    const hashtagRegex = /#[\w\u0C80-\u0CFF]+/g;
    const matches = text.match(hashtagRegex);
    const tags = matches ? [...new Set(matches.map(tag => tag.slice(1)))] : [];
    const cleanedText = text.replace(hashtagRegex, '').replace(/\s+/g, ' ').trim();
    return { tags, cleanedText };
  };

  const insertEmoji = (emoji: string) => {
    if (textareaRef.current) {
      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;
      const newContent = content.substring(0, start) + emoji + content.substring(end);
      setContent(newContent);
      setTimeout(() => {
        textareaRef.current?.setSelectionRange(start + emoji.length, start + emoji.length);
        textareaRef.current?.focus();
      }, 0);
    } else {
      setContent(content + emoji);
    }
  };


  const handleSubmit = async () => {
    if (!user) return;

    // Check if location is required but not entered
    const hasContent = content.trim().length > 0;
    const hasMedia = mediaFiles.length > 0 || videoFile !== null;
    if ((hasContent || hasMedia) && !locationInput.trim()) {
      // Show error and animate location icon
      setShowLocationError(true);
      setLocationIconAnimate(true);
      setTimeout(() => {
        setLocationIconAnimate(false);
      }, 2000);
      return;
    }

    if (!isPostEnabled()) return;

    setIsSubmitting(true);
    const loadingToast = toast.loading(t('composer.creating'));

    try {
      let mediaUrls: string[] = [];
      let videoUrl: string | null = null;

      if (mediaFiles.length > 0) {
        mediaUrls = await uploadPostImages(user.uid, mediaFiles);
      }

      if (videoFile) {
        videoUrl = await uploadPostVideo(user.uid, videoFile);
      }

      const { tags: extractedTags, cleanedText } = extractHashtags(content);

      // Build content with metadata
      let finalContent = cleanedText;

      const currentLanguage = i18n.language === Language.KANNADA ? Language.KANNADA : Language.ENGLISH;

      const postData: CreatePostData = {
        type: postType,
        content: finalContent,
        tags: extractedTags,
        language: currentLanguage,
        location: locationInput.trim() || user.location || '',
      };

      if (postType === PostType.EVENT) {
        postData.title = title;
        postData.eventStartDate = new Date(eventStartDate);
        postData.eventEndDate = new Date(eventEndDate);
        postData.eventVenue = eventVenue || 'TBD';
      } else if (postType === PostType.ANNOUNCEMENT) {
        postData.title = title;
      }

      await createPost(
        user.uid,
        user.name || 'Anonymous',
        user.photoURL || null,
        user.location || '',
        postData,
        mediaUrls,
        videoUrl
      );

      toast.dismiss(loadingToast);
      toast.success(t('composer.success'));

      revokeObjectURLs();

      // Ensure overflow is reset before closing
      resetBodyOverflow();

      onClose();
      onPostCreated?.();
    } catch (error: unknown) {
      toast.dismiss(loadingToast);
      const errorMessage = error instanceof Error ? error.message : t('composer.error');
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const getPlaceholder = () => {
    const firstName = getUserFirstName();
    const postTypeKey = postType === PostType.EVENT ? 'event' : postType === PostType.ANNOUNCEMENT ? 'announcement' : 'post';
    const basePlaceholder = t(`composer.placeholder.${postTypeKey}`);

    // Add user's first name if available
    if (firstName && postType === PostType.POST) {
      return `${basePlaceholder.replace('?', '')}, ${firstName}?`;
    }
    return basePlaceholder;
  };

  const getModalTitle = () => {
    const postTypeKey = postType === PostType.EVENT ? 'event' : postType === PostType.ANNOUNCEMENT ? 'announcement' : 'post';
    return t(`composer.title.${postTypeKey}`);
  };

  const modalContent = (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/25 z-50 transition-opacity duration-200"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) handleCloseAttempt();
        }}
        aria-hidden="true"
      />

      {/* Modal container */}
      <div
        className="fixed inset-0 z-50 flex items-start justify-center md:items-center p-0 md:p-4 md:pt-0 pb-8 md:pb-0"
        role="dialog"
        aria-modal="true"
        aria-labelledby="composer-title"
      >
        <div
          ref={modalRef}
          className={`bg-white w-full h-full md:h-auto md:max-w-[500px] md:rounded-lg shadow-2xl flex flex-col max-h-full md:max-h-[90vh] transition-all duration-300 relative overflow-hidden ${isDragging ? 'ring-4 ring-primary/30' : ''
            }`}
          onClick={(e) => e.stopPropagation()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b shrink-0">
            <h2 id="composer-title" className="text-lg font-semibold text-gray-900 pl-2">
              {getModalTitle()}
            </h2>
            <button
              ref={closeButtonRef}
              onClick={handleCloseAttempt}
              className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
              disabled={isSubmitting}
              aria-label={t('common.close')}
            >
              <X className="h-5 w-5 text-gray-600" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="px-3">
              {/* Title Field (Event & Announcement) */}
              {(postType === PostType.EVENT || postType === PostType.ANNOUNCEMENT) && (
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t(`composer.titlePlaceholder.${postType === PostType.EVENT ? 'event' : 'announcement'}`)}
                  maxLength={100}
                  className="w-full py-2.5 px-3 bg-gray-100 border-0 rounded-lg text-sm
               focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:bg-white
               transition-all mt-3"
                  disabled={isSubmitting}
                  aria-label={t(`composer.titleLabel.${postType === PostType.EVENT ? 'event' : 'announcement'}`)}
                />
              )}




              {/* Event Date Fields */}
              {postType === PostType.EVENT && (
                <div className="space-y-3 mb-3 mt-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1.5">
                        <Calendar className="h-3.5 w-3.5 text-gray-500" />
                        {t('composer.eventStartDate')}
                      </label>
                      <input
                        type="datetime-local"
                        value={eventStartDate}
                        onChange={(e) => setEventStartDate(e.target.value)}
                        className="w-full py-2.5 px-3 bg-gray-100 border-0 rounded-lg text-sm box-border
           focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:bg-white
           transition-all"
                        disabled={isSubmitting}
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1.5">
                        <Clock className="h-3.5 w-3.5 text-gray-500" />
                        {t('composer.eventEndDate')}
                      </label>
                      <input
                        type="datetime-local"
                        value={eventEndDate}
                        onChange={(e) => setEventEndDate(e.target.value)}
                        min={eventStartDate}
                        className="w-full py-2.5 px-3 bg-gray-100 border-0 rounded-lg text-sm box-border
           focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:bg-white
           transition-all"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                  {/* Event Venue */}
                  <input
                    type="text"
                    value={eventVenue}
                    onChange={(e) => setEventVenue(e.target.value)}
                    placeholder={t('composer.eventVenuePlaceholder')}
                    className="w-full py-2.5 px-3 bg-gray-100 border-0 rounded-lg text-sm
             focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:bg-white
             transition-all"
                    disabled={isSubmitting}
                  />


                </div>
              )}

              {/* Main Text Box */}
              <div className="relative mb-3">
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={getPlaceholder()}
                  maxLength={2000}
                  className="w-full min-h-[140px] resize-none focus:outline-none text-base leading-relaxed text-gray-900 placeholder-gray-400 p-3 mt-1"
                  disabled={isSubmitting}
                  aria-label={t('composer.contentLabel')}
                />

                {/* Character Count */}
                <div className="flex justify-end mt-1">
                  <span className={`text-xs ${content.length > 1900 ? 'text-orange-500 font-medium' : 'text-gray-400'}`}>
                    {content.length}/2000
                  </span>
                </div>
              </div>

              {/* Drag and Drop Zone Indicator */}
              {isDragging && (
                <div className="absolute inset-0 bg-primary/5 border-4 border-dashed border-primary/30 rounded-xl flex items-center justify-center z-10 pointer-events-none">
                  <div className="text-center">
                    <ImageIcon className="h-12 w-12 text-primary/50 mx-auto mb-2" />
                    <p className="text-primary font-medium">{t('composer.dropFilesHere')}</p>
                  </div>
                </div>
              )}

              {/* Media Previews */}
              {mediaPreviews.length > 0 && (
                <div className="flex gap-2 mb-4 overflow-x-auto">
                  {mediaPreviews.map((preview, index) => (
                    <div
                      key={index}
                      className="relative group transition-transform duration-200 flex-shrink-0"
                      style={{ width: mediaPreviews.length === 1 ? '200px' : '150px' }}
                    >
                      <img
                        src={preview}
                        alt={`${t('composer.media')} ${index + 1}`}
                        className="w-full h-40 object-cover rounded-lg"
                      />
                      <button
                        onClick={() => handleRemoveMedia(index)}
                        className="absolute top-2 right-2 p-1.5 bg-gray-900/70 hover:bg-gray-900/90 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-white/50"
                        disabled={isSubmitting}
                        aria-label={`${t('composer.removeImage')} ${index + 1}`}
                      >
                        <X className="h-4 w-4 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Video Preview */}
              {videoPreview && (
                <div className="relative mb-4">
                  <div className="relative inline-block">
                    <video
                      src={videoPreview}
                      className="w-full max-w-md h-40 w-60 object-cover rounded-lg"
                      aria-label={t('composer.videoPreview')}
                      controls
                      playsInline
                    />
                    {/* Remove Video Button */}
                    <button
                      onClick={handleRemoveVideo}
                      className="absolute top-2 right-2 p-1.5 bg-gray-900/80 hover:bg-gray-900 text-white rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
                      aria-label={t('composer.removeVideo') || 'Remove video'}
                      title={t('composer.removeVideo') || 'Remove video'}
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Add to Post Options */}
            <div className="mx-3 mb-3 md:mb-3 border border-gray-200 rounded-lg p-0.2 pl-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-gray-700">{t('composer.addToPost')}</p>
                <div className="flex items-center gap-0.5">
                  {/* Photo/Video - Icon 1 */}
                  <PhotoVideoIcon
                    onClick={handleMediaIconClick}
                    disabled={isSubmitting}
                    isDulled={videoFile !== null || mediaFiles.length >= 4}
                    ariaLabel={t('composer.addPhotoVideo')}
                    tooltipText={
                      videoFile
                        ? (t('composer.removeVideoToAddPhotos') || 'Remove video to add photos')
                        : mediaFiles.length >= 4
                          ? (t('composer.maxPhotosReached') || 'Maximum 4 photos reached')
                          : undefined
                    }
                  />

                  {/* Location Icon - Icon 2 */}
                  <div className="relative" data-location-picker>
                    <button
                      onClick={() => {
                        closeAllPickers();
                        setShowLocationPicker(true);
                        setShowLocationError(false);
                      }}
                      className={`p-1.5 hover:bg-gray-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 ${locationIconAnimate ? 'animate-bounce' : ''}`}
                      disabled={isSubmitting}
                      aria-label={t('composer.addLocation') || 'Add location'}
                      title={t('composer.addLocation') || 'Add location'}
                    >
                      <MapPin className={`h-6 w-6 ${locationInput.trim() ? 'text-blue-600' : 'text-gray-600'} transition-colors`} />
                    </button>
                    {showLocationPicker && (
                      <div className="absolute bottom-full right-0 mb-2 w-72 bg-white border border-gray-200 rounded-lg shadow-xl z-30 transition-all duration-200 p-3">
                        <div className="mb-2">
                          <p className="text-sm font-medium text-gray-900 mb-2">{t('composer.addLocation') || 'Add Location'}</p>
                        </div>
                        <input
                          type="text"
                          value={locationInput}
                          onChange={(e) => setLocationInput(e.target.value)}
                          placeholder={t('composer.locationPlaceholder') || 'Enter location...'}
                          className="w-full py-2.5 px-3 bg-gray-100 border-0 rounded-md text-sm box-border
           focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:bg-white
           transition-all"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              setShowLocationPicker(false);
                            }
                          }}
                        />
                        <div className="mt-2 flex justify-end gap-2">
                          <button
                            onClick={() => {
                              setLocationInput('');
                              setShowLocationPicker(false);
                            }}
                            className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
                          >
                            {t('common.clear') || 'Clear'}
                          </button>
                          <button
                            onClick={() => setShowLocationPicker(false)}
                            className="px-3 py-1.5 text-xs bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors"
                          >
                            {t('common.done') || 'Done'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Emoji Picker - Icon 3 */}
                  <div className="relative" data-emoji-picker>
                    <button
                      onClick={() => {
                        closeAllPickers();
                        setShowEmojiPicker(true);
                      }}
                      className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
                      disabled={isSubmitting}
                      aria-label={t('composer.addEmoji')}
                      title={t('composer.addEmoji')}
                    >
                      <Smile className="h-6 w-6 text-gray-600" />
                    </button>
                    {showEmojiPicker && (
                      <div className="absolute bottom-full right-0 mb-2 w-64 h-40 bg-white border border-gray-200 rounded-lg shadow-xl z-30 transition-all duration-200 flex flex-col">
                        <div className="p-2 border-b bg-white rounded-t-lg flex-shrink-0 flex items-center justify-between">
                          <p className="text-sm font-medium text-gray-900">{t('composer.insertEmoji')}</p>
                          <button
                            onClick={() => setShowEmojiPicker(false)}
                            className="p-1 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
                            aria-label={t('common.close') || 'Close'}
                          >
                            <X className="h-4 w-4 text-gray-600" />
                          </button>
                        </div>
                        <div className="overflow-y-auto flex-1 p-2">
                          <div className="grid grid-cols-8 gap-1">
                            {EMOJI_LIST.map(emoji => (
                              <button
                                key={emoji}
                                onClick={() => insertEmoji(emoji)}
                                className="p-1.5 text-lg hover:bg-gray-100 rounded-md transition-colors"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Post Button - Mobile Only (below Add to Post) */}
            <div className="md:hidden mx-3 mb-3">
              {/* Location Required Warning - Mobile */}
              {showLocationError && !locationInput.trim() && (
                <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 animate-in fade-in slide-in-from-top-2 duration-300">
                  <MapPin className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0 animate-pulse" />
                  <p className="text-xs text-amber-800">
                    <span className="font-semibold">{t('composer.locationRequired') || 'Location is required'}</span>
                    <br />
                    {t('composer.locationHint') || 'Please add your location to continue'}
                  </p>
                </div>
              )}

              <button
                onClick={handleSubmit}
                disabled={!isPostEnabled()}
                className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${isPostEnabled()
                  ? 'bg-primary hover:bg-primary-dark text-white active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-primary/30'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                aria-label={isSubmitting ? t('composer.posting') : t('composer.post')}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{t('composer.posting')}</span>
                  </>
                ) : (
                  t('composer.post')
                )}
              </button>
            </div>

            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={handleMediaSelect}
              className="hidden"
              disabled={isSubmitting}
              aria-hidden="true"
            />
          </div>

          {/* Footer - Desktop Only */}
          <div className="hidden md:block p-3 border-t bg-white shrink-0">
            {/* Location Required Warning - Desktop */}
            {showLocationError && !locationInput.trim() && (
              <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 animate-in fade-in slide-in-from-top-2 duration-300">
                <MapPin className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0 animate-pulse" />
                <p className="text-xs text-amber-800">
                  <span className="font-semibold">{t('composer.locationRequired') || 'Location is required'}</span>
                  <br />
                  {t('composer.locationHint') || 'Please add your location to continue'}
                </p>
              </div>
            )}

            {/* Post Button - Desktop */}
            <button
              onClick={handleSubmit}
              disabled={!isPostEnabled()}
              className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${isPostEnabled()
                ? 'bg-primary hover:bg-primary-dark text-white active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-primary/30'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              aria-label={isSubmitting ? t('composer.posting') : t('composer.post')}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t('composer.posting')}</span>
                </>
              ) : (
                t('composer.post')
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return createPortal(
    <>
      {modalContent}
      <DiscardConfirmDialog
        isOpen={showDiscardConfirm}
        onDiscard={handleDiscard}
        onKeepEditing={() => setShowDiscardConfirm(false)}
      />
      <MediaSwitchConfirmDialog
        isOpen={showMediaSwitchConfirm}
        mediaType={pendingMediaType || 'photo'}
        onConfirm={handleMediaSwitchConfirm}
        onCancel={handleMediaSwitchCancel}
      />
    </>,
    document.body
  );
};
