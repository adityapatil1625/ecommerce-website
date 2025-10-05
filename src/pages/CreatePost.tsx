import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HiOutlineArrowLeft, HiOutlinePhoto, HiOutlineMapPin } from 'react-icons/hi2';
import { useAuth } from '@/hooks/useAuth';
import styles from './CreatePost.module.scss';

type PostType = 'text' | 'image' | 'event';

const CreatePost = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);

  // Form state
  const [postType, setPostType] = useState<PostType>('text');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [location, setLocation] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length <= 4) {
      setImages([...images, ...files]);
    } else {
      alert('Maximum 4 images allowed');
    }
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const addTag = () => {
    if (tagInput.trim() && tags.length < 5) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  const handleNext = () => {
    if (step === 1 && content.length < 10) {
      alert('Content must be at least 10 characters');
      return;
    }
    setStep(step + 1);
  };

  const handleBack = () => {
    if (step === 1) {
      navigate(-1);
    } else {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    // TODO: Upload images to Firebase Storage
    // TODO: Create post in Firestore
    console.log({ postType, title, content, images, location, tags });
    navigate('/');
  };

  return (
    <div className={styles.createPostPage}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <button className={styles.backBtn} onClick={handleBack}>
            <HiOutlineArrowLeft />
          </button>
          <h1 className={styles.title}>Create Post</h1>
          <div className={styles.steps}>
            Step {step}/3
          </div>
        </div>

        {/* Progress bar */}
        <div className={styles.progressBar}>
          <div
            className={styles.progress}
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Step 1: Content */}
        {step === 1 && (
          <div className={styles.step}>
            <h2 className={styles.stepTitle}>What's on your mind?</h2>

            <div className={styles.typeSelector}>
              <button
                className={`${styles.typeBtn} ${postType === 'text' ? styles.active : ''}`}
                onClick={() => setPostType('text')}
              >
                Text Post
              </button>
              <button
                className={`${styles.typeBtn} ${postType === 'image' ? styles.active : ''}`}
                onClick={() => setPostType('image')}
              >
                With Images
              </button>
              {user?.isAdmin && (
                <button
                  className={`${styles.typeBtn} ${postType === 'event' ? styles.active : ''}`}
                  onClick={() => setPostType('event')}
                >
                  Event
                </button>
              )}
            </div>

            {postType === 'event' && (
              <input
                type="text"
                className={styles.input}
                placeholder="Event Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            )}

            <textarea
              className={styles.textarea}
              placeholder="Share something with your community..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              maxLength={500}
            />

            <div className={styles.charCount}>
              {content.length}/500
            </div>

            <button
              className={styles.nextBtn}
              onClick={handleNext}
              disabled={content.length < 10}
            >
              Next
            </button>
          </div>
        )}

        {/* Step 2: Media & Location */}
        {step === 2 && (
          <div className={styles.step}>
            <h2 className={styles.stepTitle}>Add Media & Location</h2>

            {/* Image upload */}
            {(postType === 'image' || postType === 'event') && (
              <div className={styles.imageSection}>
                <label className={styles.uploadBtn}>
                  <HiOutlinePhoto />
                  <span>Add Photos (Max 4)</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageSelect}
                    style={{ display: 'none' }}
                  />
                </label>

                {images.length > 0 && (
                  <div className={styles.imagePreview}>
                    {images.map((img, index) => (
                      <div key={index} className={styles.imgItem}>
                        <img src={URL.createObjectURL(img)} alt={`Preview ${index + 1}`} />
                        <button className={styles.removeBtn} onClick={() => removeImage(index)}>
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Location */}
            <div className={styles.locationSection}>
              <label className={styles.label}>
                <HiOutlineMapPin />
                Location (Optional)
              </label>
              <input
                type="text"
                className={styles.input}
                placeholder="e.g., Humnabad, Gandhi Chowk"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className={styles.stepActions}>
              <button className={styles.backStepBtn} onClick={handleBack}>
                Back
              </button>
              <button className={styles.nextBtn} onClick={handleNext}>
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Tags & Review */}
        {step === 3 && (
          <div className={styles.step}>
            <h2 className={styles.stepTitle}>Add Tags & Review</h2>

            {/* Tags */}
            <div className={styles.tagsSection}>
              <label className={styles.label}>Tags (Max 5)</label>
              <div className={styles.tagInput}>
                <input
                  type="text"
                  placeholder="Add a tag..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addTag()}
                />
                <button onClick={addTag} disabled={tags.length >= 5}>
                  Add
                </button>
              </div>

              {tags.length > 0 && (
                <div className={styles.tagList}>
                  {tags.map((tag, index) => (
                    <span key={index} className={styles.tag}>
                      #{tag}
                      <button onClick={() => removeTag(index)}>×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Preview */}
            <div className={styles.preview}>
              <h3>Preview</h3>
              <div className={styles.previewCard}>
                <div className={styles.previewAuthor}>
                  <div className={styles.avatar}>{user?.name.charAt(0)}</div>
                  <div>
                    <div className={styles.name}>{user?.name}</div>
                    <div className={styles.meta}>Just now • {location || 'Humnabad'}</div>
                  </div>
                </div>
                {title && <h4 className={styles.previewTitle}>{title}</h4>}
                <p className={styles.previewContent}>{content}</p>
                {tags.length > 0 && (
                  <div className={styles.previewTags}>
                    {tags.map((tag, i) => <span key={i}>#{tag}</span>)}
                  </div>
                )}
              </div>
            </div>

            <div className={styles.stepActions}>
              <button className={styles.backStepBtn} onClick={handleBack}>
                Back
              </button>
              <button className={styles.publishBtn} onClick={handleSubmit}>
                Publish Post
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreatePost;
