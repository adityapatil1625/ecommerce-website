import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HiCamera, HiMapPin, HiTag, HiXMark } from 'react-icons/hi2';
import { useAuth } from '@hooks/useAuth';
import { isProfileComplete } from '@contexts/AuthContext';
import { createPost } from '@services/firebase/firestore';
import { uploadPostImages } from '@services/firebase/storage';
import { compressImage } from '@services/imageCompression';
import toast from 'react-hot-toast';
import type { PostType, CreatePostData } from '@types/post';
import LoginModal from '@components/auth/LoginModal';
import RegistrationForm from '@components/auth/RegistrationForm';
import Loading from '@components/common/Loading';
import styles from './CreatePost.module.scss';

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

  // Event-specific state
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');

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
        <div className={styles.container}>
          <div className={styles.profilePrompt}>
            <h2>Complete Your Profile</h2>
            <p>Please complete your profile before creating a post</p>
            <button onClick={() => setShowRegistration(true)} className={styles.completeProfileBtn}>
              Complete Profile
            </button>
            <button onClick={() => navigate('/')} className={styles.cancelBtn}>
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

    if (postType === 'event' && (!eventDate || !eventTime)) {
      toast.error('Event date and time are required');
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
        authorId: user.uid,
        authorName: user.name,
        authorPhoto: user.photoURL || null,
        location: location.trim() || user.location,
        images: imageUrls,
        tags,
        status: 'pending',
      };

      // Add event-specific data
      if (postType === 'event' && eventDate && eventTime) {
        postData.eventDate = new Date(`${eventDate}T${eventTime}`);
      }

      // Create post
      await createPost(postData);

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
    <div className={styles.container}>
      <div className={styles.formWrapper}>
        <header className={styles.header}>
          <h1>Create Post</h1>
          <button onClick={() => navigate('/')} className={styles.closeBtn}>
            <HiXMark />
          </button>
        </header>

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Post Type Selection */}
          <div className={styles.section}>
            <label className={styles.sectionLabel}>Post Type</label>
            <div className={styles.typeOptions}>
              <button
                type="button"
                className={`${styles.typeBtn} ${postType === 'post' ? styles.active : ''}`}
                onClick={() => setPostType('post')}
              >
                📝 Post
              </button>
              <button
                type="button"
                className={`${styles.typeBtn} ${postType === 'event' ? styles.active : ''}`}
                onClick={() => setPostType('event')}
              >
                📅 Event
              </button>
              {user?.isAdmin && (
                <button
                  type="button"
                  className={`${styles.typeBtn} ${postType === 'announcement' ? styles.active : ''}`}
                  onClick={() => setPostType('announcement')}
                >
                  📢 Announcement
                </button>
              )}
            </div>
          </div>

          {/* Title */}
          <div className={styles.section}>
            <label htmlFor="title" className={styles.label}>Title *</label>
            <input
              id="title"
              type="text"
              placeholder="Enter a catchy title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={styles.input}
              required
            />
          </div>

          {/* Content */}
          <div className={styles.section}>
            <label htmlFor="content" className={styles.label}>Content *</label>
            <textarea
              id="content"
              placeholder="What's on your mind?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className={styles.textarea}
              rows={6}
              required
            />
          </div>

          {/* Event Date & Time */}
          {postType === 'event' && (
            <div className={styles.section}>
              <label className={styles.label}>Event Date & Time *</label>
              <div className={styles.eventFields}>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className={styles.input}
                  required
                />
                <input
                  type="time"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className={styles.input}
                  required
                />
              </div>
            </div>
          )}

          {/* Images */}
          <div className={styles.section}>
            <label className={styles.label}>
              Photos ({images.length}/4) <span className={styles.optional}>Optional</span>
            </label>
            <label className={styles.imageUpload}>
              <HiCamera />
              <span>Click to upload photos</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageSelect}
                disabled={images.length >= 4}
              />
            </label>
            {imagePreviews.length > 0 && (
              <div className={styles.imagePreviews}>
                {imagePreviews.map((preview, index) => (
                  <div key={index} className={styles.imagePreview}>
                    <img src={preview} alt={`Preview ${index + 1}`} />
                    <button type="button" onClick={() => removeImage(index)} className={styles.removeImage}>
                      <HiXMark />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Location */}
          <div className={styles.section}>
            <label htmlFor="location" className={styles.label}>
              Location <span className={styles.optional}>Default: {user?.location}</span>
            </label>
            <div className={styles.locationInput}>
              <HiMapPin />
              <input
                id="location"
                type="text"
                placeholder={user?.location || 'Enter location'}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          {/* Tags */}
          <div className={styles.section}>
            <label className={styles.label}>
              Tags <span className={styles.optional}>Optional</span>
            </label>
            <div className={styles.tagInput}>
              <HiTag />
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
              />
              <button type="button" onClick={addTag}>Add</button>
            </div>
            {tags.length > 0 && (
              <div className={styles.tags}>
                {tags.map((tag) => (
                  <span key={tag} className={styles.tag}>
                    #{tag}
                    <button type="button" onClick={() => removeTag(tag)}>
                      <HiXMark />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className={styles.actions}>
            <button type="button" onClick={() => navigate('/')} className={styles.cancelBtn}>
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting || !title.trim() || !content.trim()}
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
