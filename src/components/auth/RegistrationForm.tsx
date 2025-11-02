import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@hooks/useAuth';
import { uploadProfilePhoto } from '@services/firebase/storage';
import { villages } from '@data/villages';
import {
  User,
  MapPin,
  Calendar,
  Camera,
  X,
  Bell,
  Phone,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Timestamp } from 'firebase/firestore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  registrationFormSchema,
  RegistrationFormData,
} from '@/components/validation/user/RegistrationForm.schema';
import { UpdateUserData } from '@/types/user';
import SearchableDropdown from '../common/SearchableDropdown';
import CustomSelectDropdown from '../common/CustomSelectDropdown'; // Assumed import path
import { Controller } from 'react-hook-form';

interface RegistrationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  redirectPath?: string;
}

const RegistrationForm = ({
  isOpen,
  onClose,
  onSuccess,
  redirectPath,
}: RegistrationFormProps) => {
  const { t } = useTranslation();
  const { user, updateProfile } = useAuth();

  const formatTimestampForDateInput = (
    dateValue: any | null | undefined
  ): string => {
    let date: Date;

    if (!dateValue) {
      return '';
    }

    // 1. Check for plain {seconds, ...} object
    if (
      typeof dateValue === 'object' &&
      dateValue !== null &&
      typeof dateValue.seconds === 'number'
    ) {
      date = new Date(dateValue.seconds * 1000);
    }
    // 2. Check for Firebase Timestamp class instance
    else if (typeof (dateValue as Timestamp).toDate === 'function') {
      date = (dateValue as Timestamp).toDate();
    }
    // 3. Check for standard Date object
    else if (dateValue instanceof Date) {
      date = dateValue;
    }
    // Unrecognized format
    else {
      return '';
    }

    if (isNaN(date.getTime())) {
      return '';
    }

    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const paddedMonth = String(month).padStart(2, '0');
    const paddedDay = String(day).padStart(2, '0');

    return `${year}-${paddedMonth}-${paddedDay}`;
  };

  const {
    register,
    handleSubmit,
    watch,
    control,
    formState: { errors },
  } = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: {
      name: user?.name || '',
      phoneNumber: user?.phoneNumber || '',
      email: user?.email || '',
      location: user?.location || '',
      gender: user?.gender || '',
      dateOfBirth: formatTimestampForDateInput(user?.dateOfBirth) || '',
      emailNotifications: user?.emailNotifications ?? true,
    },
  });

  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(
    user?.photoURL || null
  );

  const emailNotifications = watch('emailNotifications');
  
  // --- Gender Options for CustomSelectDropdown ---
  const genderOptions = [
    { id: 'male', name: t('auth.registration.genderMale') },
    { id: 'female', name: t('auth.registration.genderFemale') },
    { id: 'other', name: t('auth.registration.genderOther') },
  ];
  // ------------------------------------------------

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

  const onSubmit = async (data: RegistrationFormData) => {
    try {
      let photoURL = user?.photoURL || null;

      if (profileImage && user) {
        photoURL = await uploadProfilePhoto(user.uid, profileImage);
      }

      const updateData: UpdateUserData = {
        name: data.name,
        phoneNumber: data.phoneNumber,
        email: data.email || null,
        location: data.location,
        gender: data.gender,
        emailNotifications: data.emailNotifications,
      };

      if (photoURL) {
        updateData.photoURL = photoURL;
      }

      if (data.dateOfBirth) {
        updateData.dateOfBirth = new Date(data.dateOfBirth);
      }

      await updateProfile.mutateAsync(updateData);

      onSuccess?.();
      onClose();

      if (redirectPath) {
        window.location.href = redirectPath;
      }
    } catch (error) {
      // Error handled by mutation
    }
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
          <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">
            {t('auth.registration.title')}
          </h2>
          <p className="text-sm text-gray-600 mb-8 text-center">
            {t('auth.registration.subtitle')}
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            {/* Profile Image */}
            <div className="flex flex-col items-center gap-3 mb-2">
              <div className="w-24 h-24 rounded-full overflow-hidden relative border-3 border-gray-200">
                {profileImagePreview ? (
                  <>
                    <img
                      src={profileImagePreview}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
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
                onMouseEnter={(e) => (e.currentTarget.style.color = '#1E40AF')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#1E3A8A')}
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
            <div>
              <div
                className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white"
                style={{
                  borderColor: errors.name ? '#EF4444' : '',
                }}
                onFocus={(e) =>
                  (e.currentTarget.style.borderColor = '#1E3A8A')
                }
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = errors.name
                    ? '#EF4444'
                    : '#E2E8F0')
                }
              >
                <User className="text-xl text-gray-600 flex-shrink-0" />
                <input
                  type="text"
                  placeholder={t('auth.registration.namePlaceholder')}
                  {...register('name')}
                  className="flex-1 border-0 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400"
                  autoFocus
                />
              </div>
              {errors.name && (
                <p className="text-red-500 text-xs mt-1 pl-4">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Phone Number (Compulsory) */}
            <div>
              <div
                className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white"
                style={{
                  borderColor: errors.phoneNumber ? '#EF4444' : '',
                }}
                onFocus={(e) =>
                  (e.currentTarget.style.borderColor = '#1E3A8A')
                }
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = errors.phoneNumber
                    ? '#EF4444'
                    : '#E2E8F0')
                }
              >
                <Phone className="text-xl text-gray-600 flex-shrink-0" />
                <input
                  type="tel"
                  placeholder={t('auth.registration.phonePlaceholder')}
                  {...register('phoneNumber')}
                  maxLength={10}
                  onInput={(e: React.ChangeEvent<HTMLInputElement>) => {
                    e.target.value = e.target.value.replace(/\D/g, '');
                  }}
                  className="flex-1 border-0 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400"
                />
              </div>
              {errors.phoneNumber && (
                <p className="text-red-500 text-xs mt-1 pl-4">
                  {errors.phoneNumber.message}
                </p>
              )}
            </div>

            {/* Email (Optional) */}
            <div>
              <div
                className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white"
                style={{
                  borderColor: errors.email ? '#EF4444' : '',
                }}
                onFocus={(e) =>
                  (e.currentTarget.style.borderColor = '#1E3A8A')
                }
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = errors.email
                    ? '#EF4444'
                    : '#E2E8F0')
                }
              >
                <User className="text-xl text-gray-600 flex-shrink-0" />
                <input
                  type="email"
                  placeholder={t('auth.registration.emailPlaceholder')}
                  {...register('email')}
                  className="flex-1 border-0 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400"
                />
              </div>
              {errors.email && (
                <p className="text-red-500 text-xs mt-1 pl-4">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Village (Searchable Dropdown) */}
            <div>
              <div
                className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white"
                style={{
                  borderColor: errors.location ? '#EF4444' : '',
                }}
                onFocus={(e) =>
                  (e.currentTarget.style.borderColor = '#1E3A8A')
                }
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = errors.location
                    ? '#EF4444'
                    : '#E2E8F0')
                }
              >
                <MapPin className="text-xl text-gray-600 flex-shrink-0" />
                <Controller
                  name="location"
                  control={control}
                  render={({ field }) => (
                    <SearchableDropdown
                      options={villages}
                      placeholder={t('auth.registration.selectVillage')}
                      // Pass react-hook-form field props to SearchableDropdown
                      value={field.value}
                      onChange={field.onChange}
                      onSelect={(option) => field.onChange(option.name)}
                    />
                  )}
                />
              </div>
              {errors.location && (
                <p className="text-red-500 text-xs mt-1 pl-4">
                  {errors.location.message}
                </p>
              )}
            </div>

            {/* Gender (Custom Select Dropdown) */}
            <div>
              <div
                className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white"
                style={{
                  borderColor: errors.gender ? '#EF4444' : '',
                }}
                onFocus={(e) =>
                  (e.currentTarget.style.borderColor = '#1E3A8A')
                }
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = errors.gender
                    ? '#EF4444'
                    : '#E2E8F0')
                }
              >
                <User className="text-xl text-gray-600 flex-shrink-0" />
                <Controller
                  name="gender"
                  control={control}
                  render={({ field }) => {
                    const currentGenderName = genderOptions.find(opt => opt.id === field.value)?.name || '';

                    return (
                      <CustomSelectDropdown
                        options={genderOptions}
                        placeholder={t('auth.registration.selectGender')}
                        // Display value is the translated name
                        value={currentGenderName}
                        // On select, set the form field value to the ID ('male', 'female', 'other')
                        onSelect={(option) => field.onChange(option.id)}
                        // On change (only when clearing or internal logic runs, we must update with the ID)
                        onChange={(name) => {
                          const selectedOption = genderOptions.find(opt => opt.name === name);
                          field.onChange(selectedOption ? selectedOption.id : '');
                        }}
                      />
                    );
                  }}
                />
              </div>
              {errors.gender && (
                <p className="text-red-500 text-xs mt-1 pl-4">
                  {errors.gender.message}
                </p>
              )}
            </div>

            {/* Date of Birth */}
            <div>
              <div
                className="flex items-center gap-3 border border-gray-300 rounded-xl py-3.5 px-4 bg-gray-50 transition-all focus-within:bg-white"
                style={{ borderColor: '' }}
                onFocus={(e) =>
                  (e.currentTarget.style.borderColor = '#1E3A8A')
                }
                onBlur={(e) => (e.currentTarget.style.borderColor = '#E2E8F0')}
              >
                <Calendar className="text-xl text-gray-600 flex-shrink-0" />
                <input
                  type="date"
                  placeholder={t('auth.registration.dateOfBirthPlaceholder')}
                  {...register('dateOfBirth')}
                  className="flex-1 border-0 bg-transparent text-base text-gray-900 outline-none cursor-pointer"
                  max={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>

            {/* Email Notifications */}
            <div
              className="flex items-start gap-3 p-4 bg-gray-50 border rounded-xl cursor-pointer transition-all hover:bg-white"
              style={{
                borderColor: emailNotifications ? '#1E3A8A' : '#E2E8F0',
              }}
            >
              <input
                type="checkbox"
                id="emailNotifications"
                {...register('emailNotifications')}
                className="w-5 h-5 mt-0.5 cursor-pointer flex-shrink-0"
                style={{ accentColor: '#1E3A8A' }}
              />
              <label
                htmlFor="emailNotifications"
                className="flex items-start gap-3 cursor-pointer flex-1"
              >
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

            {/* Submit Button */}
            <button
              type="submit"
              style={{
                backgroundColor: updateProfile?.isPending
                  ? '#9CA3AF'
                  : '#1E3A8A',
                cursor: updateProfile?.isPending ? 'not-allowed' : 'pointer',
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
              {updateProfile?.isPending
                ? t('auth.registration.saving')
                : t('auth.registration.continue')}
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