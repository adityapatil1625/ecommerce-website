import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HiArrowLeft, HiXMark, HiCamera, HiMapPin, HiTag, HiEye } from 'react-icons/hi2';
import { useAuth } from '@hooks/useAuth';
import { createPost } from '@services/firebase/firestore';
import { uploadPostImages } from '@services/firebase/storage';
import { compressImage } from '@services/imageCompression';
import toast from 'react-hot-toast';
import type { PostType, CreatePostData } from '@types/post';

const CreatePost = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  // Redirect if not authenticated
  if (!isAuthenticated) {
    navigate('/profile');
    return null;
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

  const handleSubmit = async () => {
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

  const canProceedToStep2 = postType !== null;
  const canProceedToStep3 = title.trim() && content.trim();

  return (
    <div className={styles.container}>
      {/* Header */}
      <header className={styles.header}>
        <button onClick={() => step === 1 ? navigate(-1) : setStep(step - 1)} className={styles.backBtn}>
          <HiArrowLeft />
        </button>
        <h1>Create Post</h1>
        <button onClick={() => navigate(-1)} className={styles.closeBtn}>
          <HiXMark />
        </button>
      </header>

      {/* Progress indicator */}
      <div className={styles.progress}>
        <div className={`${styles.progressStep} ${step >= 1 ? styles.active : ''}`} />
        <div className={`${styles.progressStep} ${step >= 2 ? styles.active : ''}`} />
        <div className={`${styles.progressStep} ${step >= 3 ? styles.active : ''}`} />
      </div>

      {/* Step 1: Choose Type */}
      {step === 1 && (
        <div className={styles.step}>
          <h2>What would you like to share?</h2>

          <div className={styles.typeOptions}>
            <button
              className={`${styles.typeCard} ${postType === 'post' ? styles.selected : ''}`}
              onClick={() => setPostType('post')}
            >
              <div className={styles.typeIcon}>📝</div>
              <h3>Post</h3>
              <p>Share updates, photos, or thoughts with your community</p>
            </button>

            <button
              className={`${styles.typeCard} ${postType === 'event' ? styles.selected : ''}`}
              onClick={() => setPostType('event')}
            >
              <div className={styles.typeIcon}>📅</div>
              <h3>Event</h3>
              <p>Announce upcoming events, gatherings, or celebrations</p>
            </button>

            {user?.isAdmin && (
              <button
                className={`${styles.typeCard} ${postType === 'announcement' ? styles.selected : ''}`}
                onClick={() => setPostType('announcement')}
              >
                <div className={styles.typeIcon}>📢</div>
                <h3>Announcement</h3>
                <p>Official announcements and important notices</p>
              </button>
            )}
          </div>

          <button
            className={styles.nextBtn}
            disabled={!canProceedToStep2}
            onClick={() => setStep(2)}
          >
            Continue
          </button>
        </div>
      )}

      {/* Step 2: Content & Images */}
      {step === 2 && (
        <div className={styles.step}>
          <h2>Add details</h2>

          <div className={styles.form}>
            <input
              type="text"
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={styles.input}
            />

            <textarea
              placeholder="What's on your mind?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className={styles.textarea}
              rows={6}
            />

            {postType === 'event' && (
              <div className={styles.eventFields}>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className={styles.input}
                />
                <input
                  type="time"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className={styles.input}
                />
              </div>
            )}

            {/* Image upload */}
            <div className={styles.imageSection}>
              <label className={styles.imageUpload}>
                <HiCamera />
                <span>Add Photos ({images.length}/4)</span>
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
                      <button onClick={() => removeImage(index)} className={styles.removeImage}>
                        <HiXMark />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            className={styles.nextBtn}
            disabled={!canProceedToStep3}
            onClick={() => setStep(3)}
          >
            Continue
          </button>
        </div>
      )}

      {/* Step 3: Tags, Location & Preview */}
      {step === 3 && (
        <div className={styles.step}>
          <h2>Final details</h2>

          <div className={styles.form}>
            {/* Tags */}
            <div className={styles.tagsSection}>
              <div className={styles.tagInput}>
                <HiTag />
                <input
                  type="text"
                  placeholder="Add tags (e.g., festival, agriculture)"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addTag()}
                />
                <button onClick={addTag}>Add</button>
              </div>
              {tags.length > 0 && (
                <div className={styles.tags}>
                  {tags.map((tag) => (
                    <span key={tag} className={styles.tag}>
                      {tag}
                      <button onClick={() => removeTag(tag)}>
                        <HiXMark />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Location */}
            <div className={styles.locationInput}>
              <HiMapPin />
              <input
                type="text"
                placeholder={`Location (default: ${user?.location})`}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            {/* Preview */}
            <div className={styles.preview}>
              <div className={styles.previewHeader}>
                <HiEye />
                <span>Preview</span>
              </div>
              <div className={styles.previewCard}>
                <div className={styles.previewAuthor}>
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt={user.name} />
                  ) : (
                    <div className={styles.avatarPlaceholder}>{user?.name[0]}</div>
                  )}
                  <div>
                    <p className={styles.authorName}>{user?.name}</p>
                    <p className={styles.authorLocation}>{location || user?.location}</p>
                  </div>
                </div>
                <h3>{title}</h3>
                <p>{content}</p>
                {tags.length > 0 && (
                  <div className={styles.previewTags}>
                    {tags.map(tag => <span key={tag}>#{tag}</span>)}
                  </div>
                )}
                {imagePreviews.length > 0 && (
                  <div className={styles.previewImages}>
                    {imagePreviews.slice(0, 2).map((preview, i) => (
                      <img key={i} src={preview} alt="" />
                    ))}
                    {imagePreviews.length > 2 && (
                      <div className={styles.moreImages}>+{imagePreviews.length - 2}</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <button
            className={styles.submitBtn}
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : 'Submit for Review'}
          </button>
        </div>
      )}
    </div>
  );
};

export default CreatePost;
