import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@hooks/useAuth';
import { uploadProfilePhoto } from '@services/firebase/storage';
import { villages } from '@data/villages';
import { User, MapPin, Calendar, Camera, X, Bell } from 'lucide-react';
import toast from 'react-hot-toast';
import { Timestamp } from 'firebase/firestore';

interface RegistrationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  redirectPath?: string;
}

const RegistrationForm = ({ isOpen, onClose, onSuccess, redirectPath }: RegistrationFormProps) => {
  const { t } = useTranslation();
  const { user, updateProfile } = useAuth();

  
  const formatTimestampForDateInput = (timestamp: Timestamp | { seconds: number, nanoseconds: number } | null | undefined): string => {
    if (!timestamp || typeof timestamp.seconds !== 'number') {
      return '';
    }
  
    const date = new Date(timestamp.seconds * 1000);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const paddedMonth = String(month).padStart(2, '0');
    const paddedDay = String(day).padStart(2, '0');
  
    return `${year}-${paddedMonth}-${paddedDay}`;
  };

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    location: user?.location || '',
    gender: user?.gender || '',
    dateOfBirth: formatTimestampForDateInput(user?.dateOfBirth as Timestamp | null | undefined) || '',
    emailNotifications: true,
  });
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(user?.photoURL || null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(t('auth.registration.imageError'));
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
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center backdrop-blur-sm animate-fadeIn"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.6)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-[90%] max-w-md max-h-[90vh] shadow-2xl flex flex-col overflow-hidden relative animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full border-0 bg-gray-100 text-gray-500 flex items-center justify-center cursor-pointer transition-all z-10 hover:bg-gray-200 hover:text-gray-900 hover:rotate-90 active:rotate-90 active:scale-95"
        >
          <X className="text-xl" />
        </button>

        {/* Scrollable Content */}
        <div className="p-10 pt-10 pb-8 overflow-y-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">{t('auth.registration.title')}</h2>
          <p className="text-sm text-gray-600 mb-8 text-center">{t('auth.registration.subtitle')}</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Profile Image */}
            <div className="flex flex-col items-center gap-3 mb-2">
              <div className="w-24 h-24 rounded-full overflow-hidden relative border-3 border-gray-200">
                {profileImagePreview ? (
                  <>
                    <img src={profileImagePreview} alt="Profile" className="w-full h-full object-cover" />
                    {profileImage && (
                      <button
                        type="button"
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white border-0 cursor-pointer flex items-center justify-center transition-colors hover:bg-red-500"
                        onClick={removeImage}
                      >
                        <X className="text-base" />
                      </button>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400">
                    <Camera className="text-4xl" />
                  </div>
                )}
              </div>
              <label
                style={{ color: '#1E3A8A' }}
                className="flex items-center gap-1.5 text-sm font-medium cursor-pointer transition-colors"
                onMouseEnter={(e) => e.currentTarget.style.color = '#1E40AF'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#1E3A8A'}
              >
                <Camera className="text-lg" />
                <span>{t('auth.registration.uploadPhoto')}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </label>
            </div>

            {/* Name */}
            <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white" style={{ borderColor: '' }} onFocus={(e) => e.currentTarget.style.borderColor = '#1E3A8A'} onBlur={(e) => e.currentTarget.style.borderColor = '#E2E8F0'}>
              <User className="text-xl text-gray-600 flex-shrink-0" />
              <input
                type="text"
                name="name"
                placeholder={t('auth.registration.namePlaceholder')}
                value={formData.name}
                onChange={handleChange}
                required
                className="flex-1 border-0 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400"
                autoFocus
              />
            </div>

            {/* Email */}
            <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white" style={{ borderColor: '' }} onFocus={(e) => e.currentTarget.style.borderColor = '#1E3A8A'} onBlur={(e) => e.currentTarget.style.borderColor = '#E2E8F0'}>
              <User className="text-xl text-gray-600 flex-shrink-0" />
              <input
                type="email"
                name="email"
                placeholder={t('auth.registration.emailPlaceholder')}
                value={formData.email}
                onChange={handleChange}
                className="flex-1 border-0 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400"
              />
            </div>

            {/* Village */}
            <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white" style={{ borderColor: '' }} onFocus={(e) => e.currentTarget.style.borderColor = '#1E3A8A'} onBlur={(e) => e.currentTarget.style.borderColor = '#E2E8F0'}>
              <MapPin className="text-xl text-gray-600 flex-shrink-0" />
              <select
                name="location"
                value={formData.location}
                onChange={handleChange}
                required
                className="flex-1 border-0 bg-transparent text-base text-gray-900 outline-none cursor-pointer appearance-none pr-8"
                style={{
                  backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 8px center',
                  backgroundSize: '16px'
                }}
              >
                <option value="">{t('auth.registration.selectVillage')}</option>
                {villages.map((village) => (
                  <option key={village.id} value={village.name}>
                    {village.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Gender */}
            <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white" style={{ borderColor: '' }} onFocus={(e) => e.currentTarget.style.borderColor = '#1E3A8A'} onBlur={(e) => e.currentTarget.style.borderColor = '#E2E8F0'}>
              <User className="text-xl text-gray-600 flex-shrink-0" />
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                required
                className="flex-1 border-0 bg-transparent text-base text-gray-900 outline-none cursor-pointer appearance-none pr-8"
                style={{
                  backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 8px center',
                  backgroundSize: '16px'
                }}
              >
                <option value="">{t('auth.registration.selectGender')}</option>
                <option value="male">{t('auth.registration.genderMale')}</option>
                <option value="female">{t('auth.registration.genderFemale')}</option>
                <option value="other">{t('auth.registration.genderOther')}</option>
              </select>
            </div>

            {/* Date of Birth */}
            <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white" style={{ borderColor: '' }} onFocus={(e) => e.currentTarget.style.borderColor = '#1E3A8A'} onBlur={(e) => e.currentTarget.style.borderColor = '#E2E8F0'}>
              <Calendar className="text-xl text-gray-600 flex-shrink-0" />
              <input
                type="date"
                name="dateOfBirth"
                placeholder={t('auth.registration.dateOfBirthPlaceholder')}
                value={formData.dateOfBirth}
                onChange={handleChange}
                className="flex-1 border-0 bg-transparent text-base text-gray-900 outline-none cursor-pointer"
                max={new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Email Notifications */}
            <div
              className="flex items-start gap-3 p-4 bg-gray-50 border rounded-xl cursor-pointer transition-all hover:bg-white"
              style={{
                borderColor: formData.emailNotifications ? '#1E3A8A' : '#E2E8F0'
              }}
            >
              <input
                type="checkbox"
                id="emailNotifications"
                name="emailNotifications"
                checked={formData.emailNotifications}
                onChange={handleChange}
                className="w-5 h-5 mt-0.5 cursor-pointer flex-shrink-0"
                style={{ accentColor: '#1E3A8A' }}
              />
              <label htmlFor="emailNotifications" className="flex items-start gap-3 cursor-pointer flex-1">
                <Bell className="text-xl text-gray-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <strong className="block text-gray-900 text-sm font-semibold mb-1 leading-normal">
                    {t('auth.registration.emailNotificationsTitle')}
                  </strong>
                  <p className="text-[13px] text-gray-600 m-0 leading-relaxed">
                    {t('auth.registration.emailNotificationsDescription')}
                  </p>
                </div>
              </label>
            </div>

            <button
              type="submit"
              style={{
                backgroundColor: updateProfile?.isPending ? '#9CA3AF' : '#1E3A8A',
                cursor: updateProfile?.isPending ? 'not-allowed' : 'pointer'
              }}
              className="text-white border-0 rounded-xl py-3.5 px-6 text-base font-semibold transition-all mt-2 disabled:opacity-50"
              disabled={updateProfile?.isPending}
              onMouseEnter={(e) => {
                if (!updateProfile?.isPending) {
                  e.currentTarget.style.backgroundColor = '#1E40AF';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseLeave={(e) => {
                if (!updateProfile?.isPending) {
                  e.currentTarget.style.backgroundColor = '#1E3A8A';
                  e.currentTarget.style.transform = 'translateY(0)';
                }
              }}
            >
              {updateProfile?.isPending ? t('auth.registration.saving') : t('auth.registration.continue')}
            </button>
          </form>

          <p className="text-xs text-gray-400 text-center mt-4 mb-0">
            {t('auth.registration.requiredFieldsNote')}
          </p>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default RegistrationForm;
