import { useState } from 'react';
import { useAuth } from '@hooks/useAuth';
import { uploadProfilePhoto } from '@services/firebase/storage';
import { villages } from '@data/villages';
import { HiOutlineUser, HiOutlineMapPin, HiOutlineCalendar, HiCamera, HiXMark, HiBell } from 'react-icons/hi2';
import toast from 'react-hot-toast';
import styles from './RegistrationForm.module.scss';

interface RegistrationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  redirectPath?: string;
}

const RegistrationForm = ({ isOpen, onClose, onSuccess, redirectPath }: RegistrationFormProps) => {
  const { user, updateProfile } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    location: user?.location || '',
    gender: user?.gender || '',
    dateOfBirth: '',
    emailNotifications: true,
  });
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(user?.photoURL || null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size should be less than 5MB');
        return;
      }
      setProfileImage(file);
      setProfileImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setProfileImage(null);
    setProfileImagePreview(user?.photoURL || null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      let photoURL = user?.photoURL || null;

      // Upload profile image if selected
      if (profileImage && user) {
        photoURL = await uploadProfilePhoto(user.uid, profileImage);
      }

      // Prepare update data
      const updateData: any = {
        name: formData.name,
        email: formData.email || null,
        location: formData.location,
        gender: formData.gender,
        emailNotifications: formData.emailNotifications,
      };

      if (photoURL) {
        updateData.photoURL = photoURL;
      }

      if (formData.dateOfBirth) {
        updateData.dateOfBirth = new Date(formData.dateOfBirth);
      }

      await updateProfile.mutateAsync(updateData);

      onSuccess?.();
      onClose();

      // Redirect if path provided
      if (redirectPath) {
        window.location.href = redirectPath;
      }
    } catch (error) {
      // Error handled by mutation
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    });
  };

  if (!isOpen || !user) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} className={styles.closeButton}>
          <HiXMark />
        </button>
        <div className={styles.content}>
          <h2 className={styles.title}>Complete Your Profile</h2>
          <p className={styles.subtitle}>Help us personalize your experience</p>

          <form onSubmit={handleSubmit} className={styles.form}>
            {/* Profile Image */}
            <div className={styles.profileImageSection}>
              <div className={styles.imagePreview}>
                {profileImagePreview ? (
                  <>
                    <img src={profileImagePreview} alt="Profile" />
                    {profileImage && (
                      <button
                        type="button"
                        className={styles.removeImageBtn}
                        onClick={removeImage}
                      >
                        <HiXMark />
                      </button>
                    )}
                  </>
                ) : (
                  <div className={styles.placeholder}>
                    <HiCamera />
                  </div>
                )}
              </div>
              <label className={styles.uploadLabel}>
                <HiCamera />
                <span>Upload Photo (Optional)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            {/* Name */}
            <div className={styles.inputGroup}>
              <HiOutlineUser className={styles.icon} />
              <input
                type="text"
                name="name"
                placeholder="Your Name *"
                value={formData.name}
                onChange={handleChange}
                required
                className={styles.input}
                autoFocus
              />
            </div>

            {/* Email */}
            <div className={styles.inputGroup}>
              <HiOutlineUser className={styles.icon} />
              <input
                type="email"
                name="email"
                placeholder="Email (Optional)"
                value={formData.email}
                onChange={handleChange}
                className={styles.input}
              />
            </div>

            {/* Village */}
            <div className={styles.inputGroup}>
              <HiOutlineMapPin className={styles.icon} />
              <select
                name="location"
                value={formData.location}
                onChange={handleChange}
                required
                className={styles.select}
              >
                <option value="">Select your village *</option>
                {villages.map((village) => (
                  <option key={village.id} value={village.name.en}>
                    {village.name.en} ({village.name.kn})
                  </option>
                ))}
              </select>
            </div>

            {/* Gender */}
            <div className={styles.inputGroup}>
              <HiOutlineUser className={styles.icon} />
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                required
                className={styles.select}
              >
                <option value="">Select gender *</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Date of Birth */}
            <div className={styles.inputGroup}>
              <HiOutlineCalendar className={styles.icon} />
              <input
                type="date"
                name="dateOfBirth"
                placeholder="Date of Birth (Optional)"
                value={formData.dateOfBirth}
                onChange={handleChange}
                className={styles.input}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Email Notifications */}
            <div className={styles.checkboxGroup}>
              <input
                type="checkbox"
                id="emailNotifications"
                name="emailNotifications"
                checked={formData.emailNotifications}
                onChange={handleChange}
                className={styles.checkbox}
              />
              <label htmlFor="emailNotifications" className={styles.checkboxLabel}>
                <HiBell className={styles.icon} />
                <div>
                  <strong>Email Notifications</strong>
                  <p>Receive updates about your posts and community activity</p>
                </div>
              </label>
            </div>

            <button
              type="submit"
              className={styles.submitButton}
              disabled={updateProfile?.isPending}
            >
              {updateProfile?.isPending ? 'Saving...' : 'Continue'}
            </button>
          </form>

          <p className={styles.note}>
            * Required fields • You can update this information later from your profile
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegistrationForm;
