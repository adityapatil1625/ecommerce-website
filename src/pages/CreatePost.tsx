import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, MapPin, Tag, X, FileText, Calendar, Megaphone } from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { isProfileComplete } from '@contexts/AuthContext';
import { createPost } from '@services/firebase/firestore';
import { uploadPostImages } from '@services/firebase/storage';
import { compressImage } from '@services/imageCompression';
import toast from 'react-hot-toast';
import type { PostType, CreatePostData } from '@/types/post';
import LoginModal from '@components/auth/LoginModal';
import RegistrationForm from '@components/auth/RegistrationForm';
import Loading from '@components/common/Loading';

const CreatePost = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);

  // Form state
  const [postType, setPostType] = useState<PostType>('post');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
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

  // Show login modal if not authenticated
  if (!isAuthenticated) {
    return (
      <LoginModal
        isOpen={true}
        onClose={() => navigate('/')}
        onSuccess={() => {}}
      />
    );
  }

  // Check if profile is complete
  if (!isProfileComplete(user)) {
    return (
      <>
        <div className="flex items-center justify-center min-h-[60vh] px-4">
          <div className="max-w-md w-full p-10 bg-white rounded-2xl shadow-md border border-gray-200 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Complete Your Profile</h2>
            <p className="text-gray-600 mb-8">Please complete your profile before creating a post</p>
            <button
              onClick={() => setShowRegistration(true)}
              style={{ backgroundColor: '#1E3A8A', color: 'white' }}
              className="w-full py-3 rounded-lg font-semibold transition-colors mb-3"
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1E40AF'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#1E3A8A'}
            >
              Complete Profile
            </button>
            <button
              onClick={() => navigate('/')}
              style={{ color: '#6B7280' }}
              className="w-full py-2.5 bg-white border border-gray-300 rounded-lg font-medium transition-all hover:bg-gray-50 hover:border-gray-400"
            >
              Cancel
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

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (images.length + files.length > 4) {
      toast.error('Maximum 4 images allowed');
      return;
    }

    try {
      const compressedFiles: File[] = [];
      const previews: string[] = [];

      for (const file of files) {
        const compressed = await compressImage(file);
        compressedFiles.push(compressed);
        previews.push(URL.createObjectURL(compressed));
      }

      setImages([...images, ...compressedFiles]);
      setImagePreviews([...imagePreviews, ...previews]);
    } catch (error) {
      toast.error('Failed to process images');
    }
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
    setImagePreviews(imagePreviews.filter((_, i) => i !== index));
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) return;

    if (!title.trim() || !content.trim()) {
      toast.error('Title and content are required');
      return;
    }

    if (postType === 'event' && (!eventStartDateTime || !eventEndDateTime)) {
      toast.error('Event start and end date/time are required');
      return;
    }

    if (!location.trim()) {
      toast.error('Location is required');
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload images first
      let imageUrls: string[] = [];
      if (images.length > 0) {
        imageUrls = await uploadPostImages(user.uid, images);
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

      // Create post with correct parameters
      await createPost(
        user.uid,
        user.name,
        user.photoURL || null,
        postData.location,
        postData,
        imageUrls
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
    <div className="max-w-2xl mx-auto w-full px-4 md:px-0">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <header className="flex items-center justify-between p-4 md:p-6 border-b border-gray-200">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">Create Post</h1>
          <button
            onClick={() => navigate('/')}
            className="flex items-center justify-center w-9 h-9 md:w-10 md:h-10 bg-transparent border-0 rounded-full cursor-pointer transition-all text-gray-400 hover:bg-gray-100 hover:text-gray-900"
          >
            <X className="text-xl md:text-2xl" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-4 md:p-6 flex flex-col gap-4 md:gap-6">
          {/* Post Type Selection */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">Post Type</label>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                style={{
                  backgroundColor: postType === 'post' ? '#eff6ff' : 'transparent',
                  borderColor: postType === 'post' ? '#3b82f6' : '#D1D5DB',
                  color: postType === 'post' ? '#3b82f6' : '#4B5563',
                }}
                className="py-2 px-4 border-2 rounded-lg text-xs font-bold uppercase letter-spacing-[0.5px] transition-all flex items-center gap-2"
                onClick={() => setPostType('post')}
              >
                <FileText size={16} />
                Post
              </button>
              <button
                type="button"
                style={{
                  backgroundColor: postType === 'event' ? '#fffbeb' : 'transparent',
                  borderColor: postType === 'event' ? '#f59e0b' : '#D1D5DB',
                  color: postType === 'event' ? '#f59e0b' : '#4B5563',
                }}
                className="py-2 px-4 border-2 rounded-lg text-xs font-bold uppercase letter-spacing-[0.5px] transition-all flex items-center gap-2"
                onClick={() => setPostType('event')}
              >
                <Calendar size={16} />
                Event
              </button>
              {user?.isAdmin && (
                <button
                  type="button"
                  style={{
                    backgroundColor: postType === 'announcement' ? '#fef2f2' : 'transparent',
                    borderColor: postType === 'announcement' ? '#dc2626' : '#D1D5DB',
                    color: postType === 'announcement' ? '#dc2626' : '#4B5563',
                  }}
                  className="py-2 px-4 border-2 rounded-lg text-xs font-bold uppercase letter-spacing-[0.5px] transition-all flex items-center gap-2"
                  onClick={() => setPostType('announcement')}
                >
                  <Megaphone size={16} />
                  Announcement
                </button>
              )}
            </div>
          </div>

          {/* Title */}
          <div className="flex flex-col gap-2">
            <label htmlFor="title" className="text-xs md:text-sm font-medium text-gray-700 flex items-center justify-between">
              <span>Title *</span>
              <span className="text-xs font-normal text-gray-500">
                {title.length}/{TITLE_MAX_LENGTH}
              </span>
            </label>
            <input
              id="title"
              type="text"
              placeholder="Enter a catchy title"
              value={title}
              onChange={(e) => {
                if (e.target.value.length <= TITLE_MAX_LENGTH) {
                  setTitle(e.target.value);
                }
              }}
              maxLength={TITLE_MAX_LENGTH}
              className="w-full py-2.5 md:py-3 px-3 md:px-4 bg-white border border-gray-300 rounded-lg text-sm md:text-base transition-colors focus:outline-none focus:border-primary placeholder:text-gray-400"
              required
            />
          </div>

          {/* Content */}
          <div className="flex flex-col gap-2">
            <label htmlFor="content" className="text-xs md:text-sm font-medium text-gray-700 flex items-center justify-between">
              <span>Content *</span>
              <span className="text-xs font-normal text-gray-500">
                {content.length}/{CONTENT_MAX_LENGTH}
              </span>
            </label>
            <textarea
              id="content"
              placeholder="What's on your mind?"
              value={content}
              onChange={(e) => {
                if (e.target.value.length <= CONTENT_MAX_LENGTH) {
                  setContent(e.target.value);
                }
              }}
              maxLength={CONTENT_MAX_LENGTH}
              className="w-full py-2.5 md:py-3 px-3 md:px-4 bg-white border border-gray-300 rounded-lg text-sm md:text-base resize-y min-h-[100px] md:min-h-[120px] transition-colors focus:outline-none focus:border-primary placeholder:text-gray-400"
              rows={6}
              required
            />
          </div>

          {/* Event Date & Time */}
          {postType === 'event' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-xs md:text-sm font-medium text-gray-700 flex items-center gap-2">Starts At *</label>
                  <input
                    type="datetime-local"
                    value={eventStartDateTime}
                    onChange={(e) => setEventStartDateTime(e.target.value)}
                    className="w-full py-2.5 md:py-3 px-3 md:px-4 bg-white border border-gray-300 rounded-lg text-sm md:text-base transition-colors focus:outline-none focus:border-primary"
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs md:text-sm font-medium text-gray-700 flex items-center gap-2">Ends At *</label>
                  <input
                    type="datetime-local"
                    value={eventEndDateTime}
                    onChange={(e) => setEventEndDateTime(e.target.value)}
                    min={eventStartDateTime}
                    className="w-full py-2.5 md:py-3 px-3 md:px-4 bg-white border border-gray-300 rounded-lg text-sm md:text-base transition-colors focus:outline-none focus:border-primary"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="eventVenue" className="text-xs md:text-sm font-medium text-gray-700">Venue</label>
                <input
                  id="eventVenue"
                  type="text"
                  placeholder="Enter venue location"
                  value={eventVenue}
                  onChange={(e) => setEventVenue(e.target.value)}
                  className="w-full py-2.5 md:py-3 px-3 md:px-4 bg-white border border-gray-300 rounded-lg text-sm md:text-base transition-colors focus:outline-none focus:border-primary placeholder:text-gray-400"
                />
              </div>
            </>
          )}

          {/* Images */}
          <div className="flex flex-col gap-2">
            <label className="text-xs md:text-sm font-medium text-gray-700 flex items-center gap-2">
              Photos ({images.length}/4) <span className="text-xs md:text-[13px] font-normal text-gray-600">Optional</span>
            </label>
            <label className={`flex flex-col items-center justify-center gap-2 py-5 md:py-6 px-4 bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 font-medium text-xs md:text-sm cursor-pointer transition-all hover:border-primary hover:text-primary hover:bg-blue-50 ${images.length >= 4 ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <Camera className="text-lg md:text-xl" />
              <span>Click to upload photos</span>
              <span className="text-[11px] md:text-xs text-gray-500 font-normal">Recommended: 16:9 or 4:3 ratio. Max size: 5MB per image</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageSelect}
                disabled={images.length >= 4}
                className="hidden"
              />
            </label>
            {imagePreviews.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3 mt-3">
                {imagePreviews.map((preview, index) => (
                  <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
                    <img src={preview} alt={`Preview ${index + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-1.5 right-1.5 w-7 h-7 bg-black/70 text-white border-0 rounded-full cursor-pointer flex items-center justify-center transition-colors hover:bg-red-500"
                    >
                      <X className="text-base" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Location */}
          <div className="flex flex-col gap-2">
            <label htmlFor="location" className="text-xs md:text-sm font-medium text-gray-700 flex items-center gap-2">
              Location *
            </label>
            <div className="flex items-center gap-2 md:gap-3 py-2.5 md:py-3 px-3 md:px-4 bg-white border border-gray-300 rounded-lg transition-colors focus-within:border-primary">
              <MapPin className="text-gray-600 text-base md:text-lg flex-shrink-0" />
              <input
                id="location"
                type="text"
                placeholder="Enter location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="flex-1 border-0 outline-none text-sm md:text-base placeholder:text-gray-400"
                required
              />
            </div>
          </div>

          {/* Tags */}
          <div className="flex flex-col gap-2">
            <label className="text-xs md:text-sm font-medium text-gray-700 flex items-center gap-2">
              Tags <span className="text-xs md:text-[13px] font-normal text-gray-600">Optional</span>
            </label>
            <div className="flex gap-2 items-center py-2.5 md:py-3 px-3 md:px-4 bg-white border border-gray-300 rounded-lg transition-colors focus-within:border-primary">
              <Tag className="text-gray-600 text-base md:text-lg flex-shrink-0" />
              <input
                type="text"
                placeholder="Add tags (e.g., festival, agriculture)"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                className="flex-1 border-0 outline-none text-sm md:text-base placeholder:text-gray-400"
              />
              <button
                type="button"
                onClick={addTag}
                style={{ backgroundColor: '#1E3A8A', color: 'white' }}
                className="py-1.5 px-3 md:px-4 border-0 rounded-md font-medium text-xs md:text-sm cursor-pointer transition-colors flex-shrink-0"
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1E40AF'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#1E3A8A'}
              >
                Add
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((tag) => (
                  <span key={tag} style={{ backgroundColor: '#EFF6FF', color: '#1E3A8A' }} className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-full text-[13px] font-medium">
                    #{tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="bg-transparent border-0 text-current cursor-pointer p-0 flex items-center justify-center transition-opacity hover:opacity-70"
                    >
                      <X className="text-sm" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex gap-3 pt-6 border-t border-gray-200 max-[480px]:flex-col-reverse">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 py-2.5 px-5 bg-white border border-gray-300 rounded-lg font-medium text-sm transition-all hover:bg-gray-50 hover:border-gray-400"
              style={{ color: '#6B7280' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                backgroundColor: isSubmitting || !title.trim() || !content.trim() ? '#9CA3AF' : '#1E3A8A',
                color: 'white',
                cursor: isSubmitting || !title.trim() || !content.trim() ? 'not-allowed' : 'pointer',
              }}
              className="flex-[2] py-2.5 px-5 border-0 rounded-lg font-semibold text-sm transition-colors"
              disabled={isSubmitting || !title.trim() || !content.trim()}
              onMouseEnter={(e) => {
                if (!isSubmitting && title.trim() && content.trim()) {
                  e.currentTarget.style.backgroundColor = '#1E40AF';
                }
              }}
              onMouseLeave={(e) => {
                if (!isSubmitting && title.trim() && content.trim()) {
                  e.currentTarget.style.backgroundColor = '#1E3A8A';
                }
              }}
            >
              {isSubmitting ? 'Submitting...' : 'Submit for Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
