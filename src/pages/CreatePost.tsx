import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Camera, MapPin, Tag, X } from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { isProfileComplete } from '@contexts/AuthContext';
import { createPost } from '@services/firebase/firestore';
import { uploadPostImages, uploadPostVideo } from '@services/firebase/storage';
import { compressImage } from '@services/imageCompression';
import { validateVideo } from '@utils/videoValidation';
import { getPostSchema } from '@/validations/postValidation';
import toast from 'react-hot-toast';
import { PostType } from '@/types/enums';
import type { CreatePostData } from '@/types/post';
import RegistrationForm from '@components/auth/RegistrationForm';
import Loading from '@components/common/Loading';
import SubmissionBlocker from '@components/common/SubmissionBlocker';
import UploadCard from '@components/common/UploadCard';
import FormField from '@components/common/FormField';

const CreatePost = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, loading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);

  // Get postType from URL params, default to 'post'
  const postTypeParam = searchParams.get('postType') as PostType | null;
  const [postType, setPostType] = useState<PostType>(postTypeParam || PostType.POST);

  // Update postType when URL params change
  useEffect(() => {
    if (postTypeParam && ['post', 'event', 'announcement'].includes(postTypeParam)) {
      setPostType(postTypeParam);
    }
  }, [postTypeParam]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<string[]>([]);
  const [mediaTypes, setMediaTypes] = useState<('image' | 'video')[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [location, setLocation] = useState('');

  // Character limits
  const TITLE_MAX_LENGTH = 100;
  const CONTENT_MAX_LENGTH = 2000;

  // Event-specific state
  const [eventStartDateTime, setEventStartDateTime] = useState('');
  const [eventEndDateTime, setEventEndDateTime] = useState('');
  const [eventVenue, setEventVenue] = useState('');

  // Show loading while checking auth
  if (loading) {
    return <Loading />;
  }

  // Redirect to home if not authenticated
  if (!isAuthenticated) {
    navigate('/');
    return <Loading />;
  }

  // Check if profile is complete
  if (!isProfileComplete(user)) {
    return (
      <>
        <div className="flex items-center justify-center min-h-[60vh] px-4">
          <div className="max-w-md w-full p-10 bg-white rounded-2xl shadow-md border border-gray-200 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">{t('createPost.completeProfile')}</h2>
            <p className="text-gray-600 mb-8">{t('createPost.completeProfileMessage')}</p>
            <button
              onClick={() => setShowRegistration(true)}
              style={{ backgroundColor: '#1E3A8A', color: 'white' }}
              className="w-full py-3 rounded-lg font-semibold transition-colors mb-3"
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1E40AF'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#1E3A8A'}
            >
              {t('createPost.completeProfileButton')}
            </button>
            <button
              onClick={() => navigate('/')}
              style={{ color: '#6B7280' }}
              className="w-full py-2.5 bg-white border border-gray-300 rounded-lg font-medium transition-all hover:bg-gray-50 hover:border-gray-400"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
        {showRegistration && (
          <RegistrationForm
            isOpen={showRegistration}
            onClose={() => setShowRegistration(false)}
            onSuccess={() => setShowRegistration(false)}
          />
        )}
      </>
    );
  }

  const handleMediaSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const isVideo = files[0].type.startsWith('video/');
    const hasVideo = mediaTypes.includes('video');
    const hasImage = mediaTypes.includes('image');

    // Prevent mixing photos & videos
    if ((isVideo && hasImage) || (!isVideo && hasVideo)) {
      toast.error(t(`createPost.errors.${isVideo ? 'alreadyHasPhotos' : 'alreadyHasVideo'}`));
      e.target.value = '';
      return;
    }

    // Enforce limits: one video OR up to 4 images
    const exceedsLimit = isVideo ? mediaFiles.length > 0 : (mediaFiles.length + files.length > 4);
    if (exceedsLimit) {
      toast.error(t(`createPost.errors.${isVideo ? 'onlyOneVideo' : 'maxPhotosExceeded'}`));
      e.target.value = '';
      return;
    }

    try {
      const newFiles: File[] = [];
      const newPreviews: string[] = [];
      const newTypes: ('image' | 'video')[] = [];

      for (const file of files) {
        const isVideo = file.type.startsWith('video/');

        if (isVideo) {
          // Only allow 1 video
          if (mediaFiles.length > 0 || newFiles.length > 0) {
            toast.error(t('createPost.errors.onlyOneVideo'));
            continue;
          }

          // Validate video
          const validation = await validateVideo(file);
          if (!validation.isValid) {
            toast.error(validation.error || t('createPost.errors.invalidVideo'));
            e.target.value = '';
            continue;
          }
          newFiles.push(file);
          newPreviews.push(URL.createObjectURL(file));
          newTypes.push('video');
          toast.success(t('createPost.success.videoValidated', { seconds: validation.duration?.toFixed(1) }));
        } else {
          // Compress image
          const compressed = await compressImage(file);
          newFiles.push(compressed);
          newPreviews.push(URL.createObjectURL(compressed));
          newTypes.push('image');
        }
      }

      setMediaFiles([...mediaFiles, ...newFiles]);
      setMediaPreviews([...mediaPreviews, ...newPreviews]);
      setMediaTypes([...mediaTypes, ...newTypes]);
    } catch (error) {
      toast.error(t('createPost.errors.imageProcessingFailed'));
    }
  };

  const removeMedia = (index: number) => {
    // Revoke the object URL to free memory
    URL.revokeObjectURL(mediaPreviews[index]);

    setMediaFiles(mediaFiles.filter((_, i) => i !== index));
    setMediaPreviews(mediaPreviews.filter((_, i) => i !== index));
    setMediaTypes(mediaTypes.filter((_, i) => i !== index));
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => setTags(tags.filter(t => t !== tag));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Build form data based on post type
    const formData: any = {
      content: content.trim(),
      tags,
    };

    if (postType === 'event') {
      formData.title = title.trim();
      formData.eventStartDateTime = eventStartDateTime;
      formData.eventEndDateTime = eventEndDateTime;
      formData.eventVenue = eventVenue.trim();
    } else if (postType === 'announcement') {
      formData.title = title.trim();
      formData.location = location.trim();
    } else {
      formData.location = location.trim();
    }

    // Validate with Zod
    const schema = getPostSchema(postType);
    const validation = schema.safeParse(formData);

    if (!validation.success) {
      const firstError = validation.error.issues[0];
      toast.error(firstError.message);
      return;
    }

    setIsSubmitting(true);

    try {
      // Separate images and videos from media files
      const imageFiles = mediaFiles.filter((_, index) => mediaTypes[index] === 'image');
      const videoFiles = mediaFiles.filter((_, index) => mediaTypes[index] === 'video');

      // Upload images
      let imageUrls: string[] = [];
      if (imageFiles.length > 0) {
        imageUrls = await uploadPostImages(user.uid, imageFiles);
      }

      // Upload videos (only first video if multiple exist)
      let videoUrl: string | null = null;
      if (videoFiles.length > 0) {
        toast.loading(t('createPost.uploadingVideo'));
        videoUrl = await uploadPostVideo(user.uid, videoFiles[0]);
        toast.dismiss();
        toast.success(t('createPost.success.videoUploaded'));
      }

      // Prepare post data
      const postData: CreatePostData = {
        type: postType,
        title: title.trim(),
        content: content.trim(),
        location: location.trim(),
        tags,
        language: 'en',
      };

      // Add event-specific data
      if (postType === 'event' && eventStartDateTime && eventEndDateTime) {
        postData.eventStartDate = new Date(eventStartDateTime);
        postData.eventEndDate = new Date(eventEndDateTime);
        if (eventVenue.trim()) {
          postData.eventVenue = eventVenue.trim();
        }
      }

      // Create post with correct parameters (including video URL)
      await createPost(
        user.uid,
        user.name,
        user.photoURL || null,
        postData.location,
        postData,
        imageUrls,
        videoUrl
      );

      toast.success('Post submitted for review!');
      navigate('/');
    } catch (error) {
      console.error('Error creating post:', error);
      toast.error('Failed to create post');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full px-4 md:px-0 py-6 md:py-8">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
        <header className="flex items-center justify-between px-5 md:px-6 py-3 md:py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50">
          <h1 className="text-lg md:text-xl font-bold text-gray-900 capitalize tracking-wide">{t(`nav.${postType}`)}</h1>
          <button
            onClick={() => navigate('/')}
            className="flex items-center justify-center w-8 h-8 md:w-9 md:h-9 bg-white border-0 rounded-full cursor-pointer transition-all text-gray-500 hover:bg-red-50 hover:text-red-600 shadow-sm hover:shadow active:scale-95"
          >
            <X className="text-base md:text-lg" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-5 md:p-7 flex flex-col gap-5 md:gap-6">
          {/* Title - FIRST FIELD for Events and Announcements */}
          {(postType === 'event' || postType === 'announcement') && (
            <FormField
              label={t('createPost.title')}
              value={title}
              onChange={(val) => val.length <= TITLE_MAX_LENGTH && setTitle(val)}
              placeholder={t('createPost.titlePlaceholder', { type: t(`nav.${postType}`).toLowerCase() })}
              maxLength={TITLE_MAX_LENGTH}
              required
            />
          )}

          {/* Media Upload Section */}
          <div className="flex flex-col gap-3">
            <label className="text-sm md:text-base font-semibold text-gray-800 flex items-center gap-2">
              {t('createPost.media')} <span className="text-xs md:text-sm font-normal text-gray-500">{t('createPost.mediaOptional')}</span>
            </label>

            {/* Info message about photo/video exclusivity */}
            {mediaFiles.length === 0 && (
              <div className="text-xs md:text-sm text-blue-700 font-medium bg-blue-50 px-4 py-2.5 rounded-lg border border-blue-200">
                ⓘ {postType === 'announcement' ? t('createPost.photoOnlyInfo') : t('createPost.photoVideoInfo')}
              </div>
            )}

            {/* Single Media Upload Card */}
            <UploadCard
              icon={Camera}
              title={postType === 'announcement' ? t('createPost.photos') : t('createPost.uploadMediaTitle')}
              subtitle={postType === 'announcement'
                ? t('createPost.photosInfo')
                : t('createPost.uploadMediaSubtitle')}
              accept={postType === 'announcement' ? 'image/*' : 'image/*,video/mp4,video/webm,video/quicktime'}
              multiple
              disabled={
                (mediaTypes.some(type => type === 'video')) ||
                (mediaTypes.some(type => type === 'image') && mediaFiles.length >= 4)
              }
              onChange={handleMediaSelect}
            />

            {/* Media Preview Grid */}
            {mediaFiles.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {mediaPreviews.map((preview, index) => (
                  <div key={index} className="relative group">
                    {mediaTypes[index] === 'video' ? (
                      <video src={preview} className="w-full h-28 object-cover rounded-lg" autoPlay muted loop />
                    ) : (
                      <img src={preview} alt={`Preview ${index + 1}`} className="w-full h-28 object-cover rounded-lg" />
                    )}
                    <button type="button" onClick={() => removeMedia(index)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600">
                      <X className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-1 left-1 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
                      {mediaTypes[index] === 'video' ? 'Video' : 'Image'}
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>

          {/* Content */}
          <FormField
            label={t('createPost.content')}
            value={content}
            onChange={(val) => val.length <= CONTENT_MAX_LENGTH && setContent(val)}
            placeholder={t('createPost.contentPlaceholder')}
            maxLength={CONTENT_MAX_LENGTH}
            type="textarea"
            required
          />

          {/* Event Date & Time - Only for Events */}
          {postType === 'event' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                <FormField
                  label={t('createPost.startsAt')}
                  value={eventStartDateTime}
                  onChange={setEventStartDateTime}
                  type="datetime-local"
                  required
                />
                <FormField
                  label={t('createPost.endsAt')}
                  value={eventEndDateTime}
                  onChange={setEventEndDateTime}
                  type="datetime-local"
                  min={eventStartDateTime}
                  required
                />
              </div>
              <FormField
                label={t('createPost.venue')}
                value={eventVenue}
                onChange={setEventVenue}
                placeholder={t('createPost.venuePlaceholder')}
                required
              />
            </>
          )}

          {/* Location - Only for Posts and Announcements */}
          {postType !== 'event' && (
            <FormField
              label={t('createPost.location')}
              value={location}
              onChange={setLocation}
              placeholder={t('createPost.locationPlaceholder')}
              icon={<MapPin className="text-gray-600 text-lg md:text-xl flex-shrink-0" />}
              required
            />
          )}

          {/* Tags */}
          <div className="flex flex-col gap-2">
            <label className="text-sm md:text-base font-semibold text-gray-800 flex items-center gap-2">
              {t('createPost.tags')} <span className="text-xs md:text-sm font-normal text-gray-500">{t('createPost.tagsOptional')}</span>
            </label>
            <div className="flex gap-2 items-center py-3 md:py-3.5 px-4 bg-white border-2 border-gray-300 rounded-xl transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
              <Tag className="text-gray-600 text-lg md:text-xl flex-shrink-0" />
              <input
                type="text"
                placeholder={t('createPost.tagsPlaceholder')}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                className="flex-1 border-0 outline-none text-sm md:text-base placeholder:text-gray-400 bg-transparent"
              />
              <button
                type="button"
                onClick={addTag}
                className="py-2 px-4 md:px-5 bg-blue-600 text-white border-0 rounded-lg font-semibold text-xs md:text-sm cursor-pointer transition-all hover:bg-blue-700 active:scale-95 flex-shrink-0"
              >
                {t('createPost.addTag')}
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-blue-50 text-blue-700 rounded-full text-xs md:text-sm font-semibold border border-blue-200">
                    #{tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="bg-transparent border-0 text-current cursor-pointer p-0 flex items-center justify-center transition-all hover:scale-110 active:scale-95"
                    >
                      <X className="text-sm" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex gap-3 pt-5 border-t border-gray-200 max-[480px]:flex-col-reverse">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 py-3 px-5 bg-white text-gray-600 border border-gray-300 rounded-lg font-medium text-sm md:text-base transition-all hover:bg-gray-50 hover:border-gray-400 hover:text-gray-700 active:scale-[0.98]"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className={`flex-1 py-3 px-5 border-0 rounded-lg font-semibold text-sm md:text-base transition-all active:scale-[0.98] ${isSubmitting || (postType === 'post' ? !content.trim() : (!title.trim() || !content.trim()))
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg'
                }`}
              disabled={isSubmitting || (postType === 'post' ? !content.trim() : (!title.trim() || !content.trim()))}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  {t('createPost.submitting')}
                </span>
              ) : t('common.submit')}
            </button>
          </div>
        </form>
      </div >

      {/* Submission Blocker */}
      < SubmissionBlocker isSubmitting={isSubmitting} />
    </div >
  );
};

export default CreatePost;
