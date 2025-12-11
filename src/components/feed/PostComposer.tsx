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
import { PostType, Language, UserRole } from '@/types/enums';
import { createPost, getPost, updatePost } from '@services/firebase/firestore';
import { uploadPostImages, uploadPostVideo } from '@services/firebase/storage';
import { CreatePostData, UpdatePostData } from '@/types/post';
import toast from 'react-hot-toast';
import imageCompression from 'browser-image-compression';
import { LocationSelector } from './LocationSelector';
import ConfirmDialog, { ConfirmDialogVariant } from '@/components/common/ConfirmDialog';

interface PostComposerProps {
  isOpen: boolean;
  onClose: () => void;
  postType?: PostType;
  onPostCreated?: () => void;
  editMode?: boolean;
  postId?: string;
}

import { EMOJI_LIST } from '@/constants/emojis';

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

export const PostComposer: React.FC<PostComposerProps> = ({
  isOpen,
  onClose,
  postType = PostType.POST,
  onPostCreated,
  editMode = false,
  postId,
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
  const [existingMedia, setExistingMedia] = useState<string[]>([]);
  const [loadingPost, setLoadingPost] = useState(false);
  const [originalPostType, setOriginalPostType] = useState<PostType>(PostType.POST);

  // New features state
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showLocationSelector, setShowLocationSelector] = useState(false);

  const [locationInput, setLocationInput] = useState('');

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

  // Load post data when in edit mode
  useEffect(() => {
    const loadPostData = async () => {
      if (isOpen && editMode && postId) {
        setLoadingPost(true);
        try {
          const post = await getPost(postId);
          if (post) {
            setContent(post.content || '');
            setTitle(post.title || '');
            setLocationInput(post.location || '');
            setOriginalPostType(post.type);

            // Set existing media
            if (post.media && post.media.length > 0) {
              setExistingMedia(post.media);
            }

            // Set event details if it's an event
            if (post.type === PostType.EVENT) {
              if (post.eventStartDate) {
                const startDate = post.eventStartDate.toDate();
                setEventStartDate(startDate.toISOString().slice(0, 16));
              }
              if (post.eventEndDate) {
                const endDate = post.eventEndDate.toDate();
                setEventEndDate(endDate.toISOString().slice(0, 16));
              }
              setEventVenue(post.eventVenue || '');
            }
          } else {
            toast.error('Post not found');
            onClose();
          }
        } catch (error) {
          console.error('Error loading post:', error);
          toast.error('Failed to load post');
          onClose();
        } finally {
          setLoadingPost(false);
        }
      }
    };

    loadPostData();
  }, [isOpen, editMode, postId, onClose]);

  // Check OFFICIAL role for announcements
  useEffect(() => {
    if (isOpen && postType === PostType.ANNOUNCEMENT && user && !user.roles.includes(UserRole.OFFICIAL)) {
      toast.error(t('composer.announcementPermissionRequired') || 'Only official users can create announcements');
      onClose();
    }
  }, [isOpen, postType, user, onClose, t]);

  // Focus trap & keyboard handling
  useEffect(() => {
    if (!isOpen) return;

    previousActiveElementRef.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showDiscardConfirm) {
        if (showEmojiPicker) {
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
  }, [isOpen, showDiscardConfirm, showEmojiPicker]); // eslint-disable-line

  // Auto-resize textarea (dynamic height based on content)
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const minHeight = locationInput.trim() ? 80 : 140;
      // Limit max height to 200px for better mobile experience
      const maxHeight = 200;
      const newHeight = Math.max(minHeight, Math.min(textareaRef.current.scrollHeight, maxHeight));
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [content, locationInput]);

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
      setExistingMedia([]);
      setLoadingPost(false);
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
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmojiPicker]);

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

      // In edit mode, check if existing photos are present
      if (editMode && existingMedia.length > 0) {
        toast.error(t('composer.cannotAddVideoWithPhotos'));
        return;
      }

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

      // Calculate total photos including existing media in edit mode
      const totalExistingPhotos = editMode ? existingMedia.length + mediaFiles.length : mediaFiles.length;

      // Check if we already have 4 photos
      if (totalExistingPhotos >= 4) {
        toast.error(t('composer.maxImagesError') || 'Maximum 4 photos allowed');
        return;
      }

      // Check if adding these would exceed 4
      if (imageFiles.length + totalExistingPhotos > 4) {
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

    if (!isPostEnabled()) return;

    setIsSubmitting(true);
    const loadingToast = toast.loading(editMode ? t('composer.updating') : t('composer.creating'));

    try {
      let mediaUrls: string[] = [];
      let videoUrl: string | null = null;

      // In edit mode, combine existing media with new uploads
      if (editMode) {
        mediaUrls = [...existingMedia];
      }

      if (mediaFiles.length > 0) {
        const newMediaUrls = await uploadPostImages(user.uid, mediaFiles);
        mediaUrls = [...mediaUrls, ...newMediaUrls];
      }

      if (videoFile) {
        videoUrl = await uploadPostVideo(user.uid, videoFile);
      }

      const { tags: extractedTags, cleanedText } = extractHashtags(content);

      // Build content with metadata
      const finalContent = cleanedText;

      const currentLanguage = i18n.language === Language.KANNADA ? Language.KANNADA : Language.ENGLISH;

      if (editMode && postId) {
        // Update existing post
        const updateData: Partial<Pick<UpdatePostData, 'content' | 'tags' | 'title' | 'eventStartDate' | 'eventEndDate' | 'eventVenue'>> & { media?: string[] } = {
          content: finalContent,
          tags: extractedTags,
        };

        // Add title for events and announcements
        if (originalPostType === PostType.EVENT || originalPostType === PostType.ANNOUNCEMENT) { updateData.title = title.trim() || undefined; }
        // Add event-specific fields
        if (originalPostType === PostType.EVENT) {
          if (eventStartDate) { updateData.eventStartDate = new Date(eventStartDate); }
          if (eventEndDate) { updateData.eventEndDate = new Date(eventEndDate); }
          if (eventVenue) { updateData.eventVenue = eventVenue.trim(); }
        }

        // Add media if there are any new uploads or existing media
        if (mediaUrls.length > 0) { updateData.media = mediaUrls; }
        await updatePost(postId, updateData);
        toast.success(t('composer.updateSuccess'), { id: loadingToast });
      } else {
        // Create new post
        const postData: CreatePostData = {
          type: postType,
          content: finalContent,
          tags: extractedTags,
          language: currentLanguage,
          location: locationInput.trim() || '',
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
          user.name || null,
          user.photoURL || null,
          user.location || '',
          postData,
          mediaUrls,
          videoUrl
        );

        toast.success(t('composer.success'), { id: loadingToast });
      }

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

  const handleLocationSelect = (location: string) => {
    setLocationInput(location);
  };

  if (!isOpen) return null;

  const getPlaceholder = () => {
    const firstName = getUserFirstName();
    const basePlaceholder = t(`composer.placeholder.${postType}`);

    // Add user's first name if available
    if (firstName && postType === PostType.POST) {
      return `${basePlaceholder.replace('?', '')}, ${firstName}?`;
    }
    return basePlaceholder;
  };

  const getModalTitle = () => {
    if (editMode) {
      return t(`composer.editTitle.${originalPostType}`);
    }
    return t(`composer.title.${postType}`);
  };

  const getButtonText = () => {
    if (editMode) {
      return isSubmitting ? t('composer.updating') : t('composer.update');
    }
    return isSubmitting ? t('composer.posting') : t('composer.post');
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
        className="fixed inset-0 z-50 flex items-start md:items-center justify-center p-0 md:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="composer-title"
      >
        <div
          ref={modalRef}
          className={`bg-white w-full h-[100dvh] md:min-h-0 md:h-auto md:max-h-[90vh] md:max-w-[500px] md:rounded-lg shadow-2xl flex flex-col transition-all duration-300 relative${isDragging ? 'ring-4 ring-primary/30' : ''
            } ${postType === PostType.EVENT ? 'border-[2px] border-gray-200' : ''
            }`}
          onClick={(e) => e.stopPropagation()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* Main Content - slides left when location selector is open */}
          <div
            className={`w-full h-full flex flex-col overflow-hidden ${showLocationSelector ? '-translate-x-full' : 'translate-x-0'
              }`}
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

            {/* Content - Scrollable Area (includes everything below header) */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0" style={{ WebkitOverflowScrolling: 'touch' }}>
              {loadingPost ? (
                <div className="p-12 flex flex-col items-center justify-center">
                  <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                  <p className="text-gray-600 font-medium">{t('composer.loadingPost')}</p>
                </div>
              ) : (
                <div className="flex flex-col">
                  <div className="px-3">
                    {/* Title Field (Event & Announcement) */}
                    {(originalPostType === PostType.EVENT || originalPostType === PostType.ANNOUNCEMENT || postType === PostType.EVENT || postType === PostType.ANNOUNCEMENT) && (
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={t(`composer.titlePlaceholder.${postType}`)}
                        maxLength={100}
                        className="w-full py-2.5 px-3 border border-gray-300 rounded-md text-sm
               focus:outline-none focus:border-gray-300 focus:ring-1 focus:ring-gray-300
               mt-3"
                        disabled={isSubmitting}
                        aria-label={t(`composer.titleLabel.${postType}`)}
                      />
                    )}




                    {/* Event Date Fields */}
                    {(originalPostType === PostType.EVENT || postType === PostType.EVENT) && (
                      <div className="space-y-3 mb-3 mt-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1.5">
                              <Calendar className="h-3.5 w-3.5 text-gray-500" />
                              {t('composer.eventStartDate')}
                            </label>
                            <input
                              type="datetime-local"
                              value={eventStartDate}
                              onChange={(e) => setEventStartDate(e.target.value)}
                              className="w-full py-2 px-3 border border-gray-300 rounded-md text-sm
           focus:outline-none focus:border-gray-300 focus:ring-1 focus:ring-gray-300"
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
                              className="w-full py-2 px-3 border border-gray-300 rounded-md text-sm
           focus:outline-none focus:border-gray-300 focus:ring-1 focus:ring-gray-300"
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
                          className="w-full py-2.5 px-3 border border-gray-300 rounded-md text-sm
             focus:outline-none focus:border-gray-300 focus:ring-1 focus:ring-gray-300"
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
                        className={`w-full ${locationInput.trim() ? 'min-h-[80px]' : 'min-h-[140px]'} max-h-[200px] resize-none overflow-y-auto focus:outline-none text-base leading-relaxed text-gray-900 placeholder-gray-400 p-3 mt-1`}
                        disabled={isSubmitting}
                        aria-label={t('composer.contentLabel')}
                        style={{ height: 'auto' }}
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

                    {/* Media Previews - Combined for Edit Mode */}
                    {(editMode && (existingMedia.length > 0 || mediaPreviews.length > 0)) ? (
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('composer.selectedImages')}
                        </label>
                        <div className="flex gap-2 overflow-x-auto">
                          {/* Existing Images */}
                          {existingMedia.map((url, index) => (
                            <div
                              key={`existing-${index}`}
                              className="relative transition-transform duration-200 flex-shrink-0"
                              style={{ width: (existingMedia.length + mediaPreviews.length) === 1 ? '200px' : '150px' }}
                            >
                              <img
                                src={url}
                                alt={`${t('composer.existingImage')} ${index + 1}`}
                                className="w-full h-40 object-cover rounded-lg border-2 border-gray-200"
                              />
                            </div>
                          ))}
                          {/* New Media Previews */}
                          {mediaPreviews.map((preview, index) => (
                            <div
                              key={`new-${index}`}
                              className="relative transition-transform duration-200 flex-shrink-0"
                              style={{ width: (existingMedia.length + mediaPreviews.length) === 1 ? '200px' : '150px' }}
                            >
                              <img
                                src={preview}
                                alt={`${t('composer.media')} ${index + 1}`}
                                className="w-full h-40 object-cover rounded-lg border-2 border-green-200"
                              />
                              <button
                                onClick={() => handleRemoveMedia(index)}
                                className="absolute top-2 right-2 p-1.5 bg-gray-900/80 hover:bg-gray-900 text-white rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
                                aria-label={t('composer.removeImage') || 'Remove image'}
                                title={t('composer.removeImage') || 'Remove image'}
                              >
                                <X className="h-4 w-4 text-white" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      /* New Media Previews - Create Mode */
                      mediaPreviews.length > 0 && (
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            {t('composer.selectedImages')}
                          </label>
                          <div className="flex gap-2 overflow-x-auto">
                            {mediaPreviews.map((preview, index) => (
                              <div
                                key={`new-${index}`}
                                className="relative transition-transform duration-200 flex-shrink-0"
                                style={{ width: mediaPreviews.length === 1 ? '200px' : '150px' }}
                              >
                                <img
                                  src={preview}
                                  alt={`${t('composer.media')} ${index + 1}`}
                                  className="w-full h-40 object-cover rounded-lg border-2 border-green-200"
                                />
                                <button
                                  onClick={() => handleRemoveMedia(index)}
                                  className="absolute top-2 right-2 p-1.5 bg-gray-900/80 hover:bg-gray-900 text-white rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
                                  aria-label={t('composer.removeImage') || 'Remove image'}
                                  title={t('composer.removeImage') || 'Remove image'}
                                >
                                  <X className="h-4 w-4 text-white" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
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

                    {/* Selected Location Display - Show below media if location is selected */}
                    {locationInput.trim() && (
                      <div className="mb-4 border border-gray-200 rounded-lg bg-white overflow-hidden">
                        <div className="p-3">
                          <div className="flex items-start gap-2">
                            <div className="p-1.5 bg-blue-50 rounded-full flex-shrink-0 mt-0.5">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#3B82F6" />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate">{locationInput}</p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {t('map.selectedLocation') || 'Selected location'}
                              </p>
                            </div>
                            {!editMode && (
                              <button
                                onClick={() => setLocationInput('')}
                                className="p-1.5 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
                                aria-label={t('common.close') || 'Remove location'}
                              >
                                <X className="h-4 w-4 text-gray-600" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Add to Post Options - Inside scrollable area */}
                  {!loadingPost && (
                    <div className="border-t bg-white shrink-0">
                      <div className="mx-3 mt-3 mb-3 md:mb-3 border border-gray-200 rounded-lg p-0.2 pl-2">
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
                            <div className="relative">
                              <button
                                onClick={() => {
                                  if (editMode) {
                                    toast.error(t('composer.locationCannotChange') || 'Location cannot be changed while editing');
                                    return;
                                  }
                                  closeAllPickers();
                                  setShowLocationSelector(true);
                                }}
                                className={`p-1.5 hover:bg-gray-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 ${editMode ? 'opacity-50 cursor-not-allowed' : ''}`}
                                disabled={isSubmitting}
                                aria-label={t('composer.addLocation') || 'Add location'}
                                title={editMode ? t('composer.locationCannotChange') || 'Location cannot be changed' : t('composer.addLocation') || 'Add location'}
                              >
                                <MapPin className={`h-6 w-6 ${locationInput.trim() ? 'text-blue-600' : 'text-gray-600'} transition-colors`} />
                              </button>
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
                      <div className="md:hidden mx-3 mb-16 pb-4">
                        <button
                          onClick={handleSubmit}
                          disabled={!isPostEnabled()}
                          className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${isPostEnabled()
                            ? 'bg-primary hover:bg-primary-dark text-white active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-primary/30'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                            }`}
                          aria-label={isSubmitting ? t('composer.posting') : t('composer.post')}
                        >
                          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                          <span>{getButtonText()}</span>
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
                  )}

                  {/* Footer - Desktop Only */}
                  {!loadingPost && (
                    <div className="hidden md:block p-3 border-t bg-white shrink-0">
                      {/* Post Button - Desktop */}
                      <button
                        onClick={handleSubmit}
                        disabled={!isPostEnabled()}
                        className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${isPostEnabled()
                          ? 'bg-primary hover:bg-primary-dark text-white active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-primary/30'
                          : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                          }`}
                        aria-label={getButtonText()}
                      >
                        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{getButtonText()}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            {/* End of scrollable area */}
          </div>
          {/* End of Main Content */}

          {/* Location Selector - Absolute Overlay */}
          {showLocationSelector && (
            <div className="absolute inset-0 w-full h-full flex flex-col bg-white z-50">
              <LocationSelector
                isOpen={showLocationSelector}
                onClose={() => setShowLocationSelector(false)}
                onSelect={handleLocationSelect}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );

  return createPortal(
    <>
      {modalContent}

      {/* Discard Changes Confirmation */}
      <ConfirmDialog
        isOpen={showDiscardConfirm}
        onClose={() => setShowDiscardConfirm(false)}
        onConfirm={handleDiscard}
        title={t('composer.discardTitle')}
        message={t('composer.discardMessage')}
        confirmText={t('composer.discard')}
        cancelText={t('composer.keepEditing')}
        variant={ConfirmDialogVariant.WARNING}
      />

      {/* Media Switch Confirmation */}
      <ConfirmDialog
        isOpen={showMediaSwitchConfirm}
        onClose={handleMediaSwitchCancel}
        onConfirm={handleMediaSwitchConfirm}
        title={t('composer.switchMedia') || 'Switch Media Type'}
        message={
          pendingMediaType === 'photo'
            ? t('composer.removeVideoToAddPhotos') || 'Remove the video to add photos?'
            : t('composer.removePhotosToAddVideo') || 'Remove photos to add a video?'
        }
        confirmText={t('common.confirm') || 'Confirm'}
        cancelText={t('common.cancel') || 'Cancel'}
        variant={ConfirmDialogVariant.INFO}
      />
    </>,
    document.body
  );
};
