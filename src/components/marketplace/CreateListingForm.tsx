import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Upload, X, IndianRupee, Tag, Image as ImageIcon, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { createListing } from '@services/firebase/marketplace';
import { CreateListingData, MarketplaceCategory } from '@/types/marketplace';
import { Language } from '@/types/post';
import styles from './CreateListingForm.module.scss';

interface CategoryOption {
  value: MarketplaceCategory;
  label: { en: string; kn: string };
  subcategories: string[];
}

const CATEGORIES: CategoryOption[] = [
  {
    value: 'products',
    label: { en: 'Products', kn: 'ಉತ್ಪನ್ನಗಳು' },
    subcategories: ['Electronics', 'Furniture', 'Clothing', 'Books', 'Toys', 'Other'],
  },
  {
    value: 'services',
    label: { en: 'Services', kn: 'ಸೇವೆಗಳು' },
    subcategories: ['Repair', 'Tutoring', 'Transportation', 'Construction', 'Event Services', 'Other'],
  },
  {
    value: 'local-goods',
    label: { en: 'Local Goods', kn: 'ಸ್ಥಳೀಯ ಸರಕುಗಳು' },
    subcategories: ['Farm Produce', 'Handicrafts', 'Food Items', 'Traditional Items', 'Other'],
  },
  {
    value: 'other',
    label: { en: 'Other', kn: 'ಇತರೆ' },
    subcategories: ['Miscellaneous'],
  },
];

const CreateListingForm = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, userProfile } = useAuth();

  const [formData, setFormData] = useState<{
    category: MarketplaceCategory | '';
    subcategory: string;
    title: string;
    description: string;
    price: string;
    priceNegotiable: boolean;
    tags: string;
  }>({
    category: '',
    subcategory: '',
    title: '',
    description: '',
    price: '',
    priceNegotiable: false,
    tags: '',
  });

  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState(false);

  const currentLanguage = i18n.language as Language;

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Reset subcategory when category changes
    if (name === 'category') {
      setFormData((prev) => ({ ...prev, subcategory: '' }));
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (images.length + files.length > 4) {
      setError('Maximum 4 images allowed');
      return;
    }

    // Validate file types and sizes
    const validFiles = files.filter((file) => {
      if (!file.type.startsWith('image/')) {
        setError('Only image files are allowed');
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name} is too large. Max size is 5MB`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setImages((prev) => [...prev, ...validFiles]);

    // Create previews
    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });

    setError('');
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user || !userProfile) {
      setError('You must be logged in to create a listing');
      return;
    }

    if (!formData.category) {
      setError('Please select a category');
      return;
    }

    if (!formData.subcategory) {
      setError('Please select a subcategory');
      return;
    }

    if (formData.title.trim().length < 5) {
      setError('Title must be at least 5 characters');
      return;
    }

    if (formData.description.trim().length < 20) {
      setError('Description must be at least 20 characters');
      return;
    }

    setLoading(true);

    try {
      const listingData: CreateListingData = {
        category: formData.category as MarketplaceCategory,
        subcategory: formData.subcategory,
        title: formData.title.trim(),
        description: formData.description.trim(),
        price: formData.price ? parseFloat(formData.price) : undefined,
        images: images.length > 0 ? images : undefined,
        tags: formData.tags
          ? formData.tags
              .split(',')
              .map((t) => t.trim())
              .filter((t) => t.length > 0)
          : undefined,
        language: currentLanguage,
      };

      const listingId = await createListing(
        user.uid,
        userProfile.name,
        userProfile.phoneNumber,
        userProfile.village || 'Unknown',
        listingData
      );

      setSuccess(true);
      setTimeout(() => {
        navigate(`/marketplace/${listingId}`);
      }, 2000);
    } catch (err) {
      console.error('Error creating listing:', err);
      setError('Failed to create listing. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const selectedCategory = CATEGORIES.find((c) => c.value === formData.category);

  if (success) {
    return (
      <div className={styles.successMessage}>
        <CheckCircle className={styles.successIcon} />
        <h2>Listing Created Successfully!</h2>
        <p>Your listing is pending approval. You'll be redirected shortly...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>{currentLanguage === 'en' ? 'Create Marketplace Listing' : 'ಮಾರುಕಟ್ಟೆ ಪಟ್ಟಿಯನ್ನು ರಚಿಸಿ'}</h1>
        <p>
          {currentLanguage === 'en'
            ? 'Share your products or services with the community'
            : 'ಸಮುದಾಯದೊಂದಿಗೆ ನಿಮ್ಮ ಉತ್ಪನ್ನಗಳು ಅಥವಾ ಸೇವೆಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        {error && (
          <div className={styles.error}>
            <AlertCircle />
            <span>{error}</span>
          </div>
        )}

        {/* Category Selection */}
        <div className={styles.formGroup}>
          <label htmlFor="category">
            {currentLanguage === 'en' ? 'Category' : 'ವರ್ಗ'} <span className={styles.required}>*</span>
          </label>
          <select
            id="category"
            name="category"
            value={formData.category}
            onChange={handleInputChange}
            required
            className={styles.select}
          >
            <option value="">
              {currentLanguage === 'en' ? 'Select a category' : 'ವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ'}
            </option>
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label[currentLanguage]}
              </option>
            ))}
          </select>
        </div>

        {/* Subcategory Selection */}
        {selectedCategory && (
          <div className={styles.formGroup}>
            <label htmlFor="subcategory">
              {currentLanguage === 'en' ? 'Subcategory' : 'ಉಪವರ್ಗ'} <span className={styles.required}>*</span>
            </label>
            <select
              id="subcategory"
              name="subcategory"
              value={formData.subcategory}
              onChange={handleInputChange}
              required
              className={styles.select}
            >
              <option value="">
                {currentLanguage === 'en' ? 'Select a subcategory' : 'ಉಪವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ'}
              </option>
              {selectedCategory.subcategories.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Title */}
        <div className={styles.formGroup}>
          <label htmlFor="title">
            {currentLanguage === 'en' ? 'Title' : 'ಶೀರ್ಷಿಕೆ'} <span className={styles.required}>*</span>
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            placeholder={
              currentLanguage === 'en'
                ? 'E.g., "Tractor for Rent" or "Fresh Vegetables"'
                : 'ಉದಾ: "ಟ್ರ್ಯಾಕ್ಟರ್ ಬಾಡಿಗೆಗೆ" ಅಥವಾ "ತಾಜಾ ತರಕಾರಿಗಳು"'
            }
            required
            minLength={5}
            maxLength={100}
            className={styles.input}
          />
          <span className={styles.charCount}>{formData.title.length}/100</span>
        </div>

        {/* Description */}
        <div className={styles.formGroup}>
          <label htmlFor="description">
            {currentLanguage === 'en' ? 'Description' : 'ವಿವರಣೆ'} <span className={styles.required}>*</span>
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder={
              currentLanguage === 'en'
                ? 'Describe your item or service in detail...'
                : 'ನಿಮ್ಮ ವಸ್ತು ಅಥವಾ ಸೇವೆಯನ್ನು ವಿವರವಾಗಿ ವಿವರಿಸಿ...'
            }
            required
            minLength={20}
            maxLength={1000}
            rows={6}
            className={styles.textarea}
          />
          <span className={styles.charCount}>{formData.description.length}/1000</span>
        </div>

        {/* Price */}
        <div className={styles.formGroup}>
          <label htmlFor="price">{currentLanguage === 'en' ? 'Price (₹)' : 'ಬೆಲೆ (₹)'}</label>
          <div className={styles.priceInput}>
            <IndianRupee className={styles.priceIcon} />
            <input
              type="number"
              id="price"
              name="price"
              value={formData.price}
              onChange={handleInputChange}
              placeholder={currentLanguage === 'en' ? 'Leave empty for "Contact for price"' : 'ಖಾಲಿ ಬಿಡಿ'}
              min="0"
              step="0.01"
              className={styles.input}
            />
          </div>
          <div className={styles.checkbox}>
            <input
              type="checkbox"
              id="priceNegotiable"
              name="priceNegotiable"
              checked={formData.priceNegotiable}
              onChange={handleInputChange}
            />
            <label htmlFor="priceNegotiable">
              {currentLanguage === 'en' ? 'Price Negotiable' : 'ಬೆಲೆ ಸಮಾಲೋಚನೀಯ'}
            </label>
          </div>
        </div>

        {/* Images */}
        <div className={styles.formGroup}>
          <label>{currentLanguage === 'en' ? 'Images (Max 4)' : 'ಚಿತ್ರಗಳು (ಗರಿಷ್ಠ 4)'}</label>
          <div className={styles.imageUpload}>
            <input
              type="file"
              id="images"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              disabled={images.length >= 4}
              className={styles.fileInput}
            />
            <label htmlFor="images" className={styles.uploadLabel}>
              <Upload />
              <span>
                {currentLanguage === 'en'
                  ? `Upload Images (${images.length}/4)`
                  : `ಚಿತ್ರಗಳನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ (${images.length}/4)`}
              </span>
            </label>
          </div>

          {imagePreviews.length > 0 && (
            <div className={styles.imagePreviews}>
              {imagePreviews.map((preview, index) => (
                <div key={index} className={styles.imagePreview}>
                  <img src={preview} alt={`Preview ${index + 1}`} />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className={styles.removeImage}
                    aria-label="Remove image"
                  >
                    <X />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tags */}
        <div className={styles.formGroup}>
          <label htmlFor="tags">
            <Tag className={styles.labelIcon} />
            {currentLanguage === 'en' ? 'Tags (comma-separated)' : 'ಟ್ಯಾಗ್‌ಗಳು (ಅಲ್ಪವಿರಾಮದಿಂದ ಬೇರ್ಪಡಿಸಿ)'}
          </label>
          <input
            type="text"
            id="tags"
            name="tags"
            value={formData.tags}
            onChange={handleInputChange}
            placeholder={currentLanguage === 'en' ? 'E.g., organic, fresh, new' : 'ಉದಾ: ಸಾವಯವ, ತಾಜಾ, ಹೊಸ'}
            className={styles.input}
          />
        </div>

        {/* Submit Button */}
        <div className={styles.actions}>
          <button type="button" onClick={() => navigate(-1)} className={styles.cancelButton} disabled={loading}>
            {currentLanguage === 'en' ? 'Cancel' : 'ರದ್ದುಮಾಡಿ'}
          </button>
          <button type="submit" className={styles.submitButton} disabled={loading}>
            {loading
              ? currentLanguage === 'en'
                ? 'Creating...'
                : 'ರಚಿಸಲಾಗುತ್ತಿದೆ...'
              : currentLanguage === 'en'
              ? 'Create Listing'
              : 'ಪಟ್ಟಿಯನ್ನು ರಚಿಸಿ'}
          </button>
        </div>

        <p className={styles.note}>
          <AlertCircle size={16} />
          {currentLanguage === 'en'
            ? 'Your listing will be reviewed by moderators before being published.'
            : 'ನಿಮ್ಮ ಪಟ್ಟಿಯನ್ನು ಪ್ರಕಟಿಸುವ ಮೊದಲು ಮಾಡರೇಟರ್‌ಗಳು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.'}
        </p>
      </form>
    </div>
  );
};

export default CreateListingForm;
