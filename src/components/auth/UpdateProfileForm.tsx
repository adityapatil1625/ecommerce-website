import { useState, useEffect } from "react";
import { useAuth } from "@hooks/useAuth";
import { uploadProfilePhoto } from "@services/firebase/storage";
import { villages } from "@data/villages";
import {
  User,
  MapPin,
  Calendar,
  Camera,
  X,
  Phone,
} from "lucide-react";
import toast from "react-hot-toast";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  registrationFormSchema,
  RegistrationFormValues,
} from "@/components/validation/user/RegistrationForm.schema";
import { UpdateUserData } from "@/types/user";
import SearchableDropdown from "../common/SearchableDropdown";
import CustomSelectDropdown from "../common/CustomSelectDropdown";

interface UpdateProfileFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  redirectPath?: string;
}

const UpdateProfileForm = ({
  isOpen,
  onClose,
  onSuccess,
  redirectPath,
}: UpdateProfileFormProps) => {
  const { user, updateProfile, sendPhoneOTPForUpdate, verifyOTPAndUpdatePhone, checkUserExists } = useAuth();
  
  const [phoneVerificationStep, setPhoneVerificationStep] = useState<'input' | 'otp'>('input');
  const [phoneConfirmationResult, setPhoneConfirmationResult] = useState<any>(null);
  const [otp, setOtp] = useState('');
  const [pendingPhoneNumber, setPendingPhoneNumber] = useState<string | null>(null);
  const [isSendingOTP, setIsSendingOTP] = useState(false);

  const formatDate = (value: any) => {
    if (!value) return "";
    let d: Date;

    if (value instanceof Date) d = value;
    else if (typeof value === "object" && value.seconds)
      d = new Date(value.seconds * 1000);
    else if (value?.toDate) d = value.toDate();
    else return "";

    return d.toISOString().split("T")[0];
  };

  // Format phone number to show only last 10 digits (remove +91 prefix)
  const formatPhoneForDisplay = (phone: string | null | undefined): string => {
    if (!phone) return "";
    // Remove +91 prefix and any spaces, then take last 10 digits
    const cleaned = phone.replace(/^\+91/, "").replace(/\s+/g, "");
    return cleaned.slice(-10); // Take last 10 digits
  };

  // Format phone number for storage (add +91 prefix)
  const formatPhoneForStorage = (phone: string): string => {
    if (!phone) return "";
    // Remove any non-digit characters
    const digits = phone.replace(/\D/g, "");
    // Take last 10 digits
    const last10 = digits.slice(-10);
    // Add +91 prefix
    return `+91${last10}`;
  };

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: {
      name: user?.name || "",
      phoneNumber: formatPhoneForDisplay(user?.phoneNumber),
      email: user?.email || "",
      location: user?.location || "", // Standardized to location
      gender: (user?.gender as "male" | "female" | "other") || undefined,
      dateOfBirth: formatDate(user?.dateOfBirth),
    },
  });

  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(
    user?.photoURL || null
  );

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large (max 5MB)");
      return;
    }

    setProfileImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    setProfileImage(null);
    setPreview(user?.photoURL || null);
  };

  const handlePhoneOTPSend = async (phoneNumber: string) => {
    if (!user) return;
    
    setIsSendingOTP(true);
    try {
      // Format phone number for storage (add +91 prefix)
      const formattedPhone = formatPhoneForStorage(phoneNumber);
      
      // Setup reCAPTCHA container if it doesn't exist
      let container = document.getElementById('recaptcha-phone-update');
      if (!container) {
        container = document.createElement('div');
        container.id = 'recaptcha-phone-update';
        container.style.display = 'none';
        document.body.appendChild(container);
      }

      const confirmationResult = await sendPhoneOTPForUpdate(formattedPhone, 'recaptcha-phone-update');
      setPhoneConfirmationResult(confirmationResult);
      setPendingPhoneNumber(formattedPhone);
      setPhoneVerificationStep('otp');
      toast.success('OTP sent to your phone number');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send OTP');
    } finally {
      setIsSendingOTP(false);
    }
  };

  const handleOTPVerify = async () => {
    if (!phoneConfirmationResult || !pendingPhoneNumber || !user) return;

    try {
      await verifyOTPAndUpdatePhone.mutateAsync({
        confirmationResult: phoneConfirmationResult,
        otp: otp,
        newPhoneNumber: pendingPhoneNumber,
      });

      // Reset phone verification state
      setPhoneVerificationStep('input');
      setOtp('');
      setPhoneConfirmationResult(null);
      setPendingPhoneNumber(null);

      // Continue with the rest of the profile update
      const formData = watch();
      await completeProfileUpdate(formData);
    } catch (error: any) {
      // Error is handled by the mutation
      console.error('OTP verification error:', error);
    }
  };

  const completeProfileUpdate = async (data?: RegistrationFormValues) => {
    if (!user) return;

    const formData = data || watch();
    
    try {
      let photoURL = user?.photoURL || null;

      if (profileImage && user) {
        photoURL = await uploadProfilePhoto(user.uid, profileImage);
      }

      const payload: UpdateUserData = {
        name: formData.name,
        gender: formData.gender || undefined,
        location: formData.location, // Standardized to location
        email: formData.email,
      };

      // Only include phone if it wasn't changed (phone changes are handled via OTP)
      const currentPhone = formatPhoneForDisplay(user?.phoneNumber);
      const newPhone = formData.phoneNumber || '';
      if (newPhone && newPhone === currentPhone) {
        // Format phone for storage before saving
        payload.phoneNumber = formatPhoneForStorage(formData.phoneNumber);
      }
      // If phone was changed, it's already been updated via OTP verification

      if (photoURL) payload.photoURL = photoURL;
      if (formData.dateOfBirth)
        payload.dateOfBirth = new Date(formData.dateOfBirth);

      await updateProfile.mutateAsync(payload);

      onSuccess?.();
      onClose();

      if (redirectPath) window.location.href = redirectPath;
    } catch (err: any) {
      if (err.message === "PHONE_VERIFICATION_REQUIRED") {
        // Phone number changed, need OTP verification
        const phoneNumber = formData.phoneNumber;
        await handlePhoneOTPSend(phoneNumber);
      } else {
        console.error(err);
        toast.error(err.message || 'Failed to update profile');
      }
    }
  };

  const onSubmit = async (data: RegistrationFormValues) => {
    // Check if user is adding an email for the first time
    if (!user?.email && data.email) {
        const emailExists = await checkUserExists.mutateAsync({ email: data.email });
        if (emailExists) {
            toast.error("This email address is already in use by another account.");
            return;
        }
    } else if (user?.email && data.email && data.email.toLowerCase() !== user.email.toLowerCase()) {
      // This is the existing logic that prevents email change.
      toast.error("Email address cannot be changed as it's linked with authentication.");
      return;
    }

    // Compare phone numbers (both formatted for display - 10 digits only)
    const currentPhoneDisplay = formatPhoneForDisplay(user?.phoneNumber);
    const newPhoneDisplay = data.phoneNumber || '';
    
    if (user?.phoneNumber && newPhoneDisplay && newPhoneDisplay !== currentPhoneDisplay) {
      toast.error("Phone number cannot be changed as it's linked with authentication.");
      return;
    }

    // Check if phone number is being added (user doesn't have phone, but providing one)
    if (newPhoneDisplay && !user?.phoneNumber) {
      // Adding phone number for the first time, need OTP verification
      await handlePhoneOTPSend(newPhoneDisplay);
    } else {
      // No phone change or addition, proceed with normal update
      await completeProfileUpdate(data);
    }
  };

  // Cleanup reCAPTCHA on unmount
  useEffect(() => {
    return () => {
      const container = document.getElementById('recaptcha-phone-update');
      if (container) {
        container.remove();
      }
    };
  }, []);

  if (!isOpen || !user) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center backdrop-blur-sm"
      style={{ backgroundColor: "rgba(15,23,42,0.6)" }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl w-[90%] max-w-md max-h-[90vh] shadow-2xl flex flex-col overflow-hidden relative"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200"
        >
          <X />
        </button>

        <div className="p-8 overflow-y-auto">
          <h2 className="text-2xl font-bold text-gray-900 text-center">
            Update Profile
          </h2>
          <p className="text-gray-600 text-center mb-6">
            Update your personal details
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            {/* Profile Image */}
            <div className="flex flex-col items-center gap-3">
              <div className="w-24 h-24 rounded-full overflow-hidden relative">
                {preview ? (
                  <>
                    <img
                      src={preview}
                      className="w-full h-full object-cover"
                    />
                    {profileImage && (
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute top-1 right-1 bg-black/70 text-white w-6 h-6 rounded-full flex items-center justify-center"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </>
                ) : (
                  <div className="bg-gray-200 w-full h-full flex items-center justify-center">
                    <Camera size={32} />
                  </div>
                )}
              </div>

              <label className="text-blue-900 flex items-center gap-2 cursor-pointer">
                <Camera size={18} />
                Upload Photo
                <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
              </label>
            </div>

            {/* Name */}
            <div>
              <div
                className={`flex items-center gap-3 border rounded-xl py-3 px-4 bg-gray-50 ${
                  errors.name ? "border-red-500" : "border-gray-300"
                }`}
              >
                <User />
                <input
                  {...register("name")}
                  placeholder="Full Name"
                  className="flex-1 bg-transparent outline-none"
                />
              </div>
              {errors.name && <p className="text-red-500 text-xs">{errors.name.message}</p>}
            </div>

            {/* Phone */}
            <div>
              {user?.phoneNumber ? (
                <div className="relative group">
                  <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3 px-4 bg-gray-100">
                    <Phone />
                    <input
                      value={formatPhoneForDisplay(user.phoneNumber)}
                      disabled
                      className="flex-1 bg-transparent outline-none text-gray-600 cursor-not-allowed"
                    />
                  </div>
                  {/* Tooltip on hover */}
                  <div className="absolute left-0 top-full mt-2 w-72 p-3 bg-gray-800 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 shadow-lg">
                    <p className="leading-relaxed">
                      This phone number is linked with your authentication account and cannot be modified. To use a different phone number, please create a new account.
                    </p>
                    <div className="absolute -top-1 left-4 w-2 h-2 bg-gray-800 transform rotate-45"></div>
                  </div>
                </div>
              ) : phoneVerificationStep === 'otp' && pendingPhoneNumber ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 border border-blue-300 rounded-xl py-3 px-4 bg-blue-50">
                    <Phone />
                    <span className="flex-1 text-sm text-gray-700">
                      OTP sent to {formatPhoneForDisplay(pendingPhoneNumber)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3 px-4 bg-gray-50">
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      maxLength={6}
                      className="flex-1 bg-transparent outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleOTPVerify}
                      disabled={otp.length !== 6 || verifyOTPAndUpdatePhone.isPending}
                      className="flex-1 bg-blue-900 hover:bg-blue-800 text-white py-2 rounded-xl font-medium disabled:opacity-50"
                    >
                      {verifyOTPAndUpdatePhone.isPending ? "Verifying..." : "Verify OTP"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneVerificationStep('input');
                        setOtp('');
                        setPhoneConfirmationResult(null);
                        setPendingPhoneNumber(null);
                      }}
                      className="px-4 py-2 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3 px-4 bg-gray-50">
                  <Phone />
                  <input
                    {...register("phoneNumber")}
                    placeholder="Enter 10-digit phone number"
                    className="flex-1 bg-transparent outline-none"
                    disabled={isSendingOTP}
                    maxLength={10}
                    onInput={(e) => {
                      // Only allow digits, remove any non-digit characters
                      const value = e.currentTarget.value.replace(/\D/g, '');
                      e.currentTarget.value = value.slice(0, 10); // Limit to 10 digits
                    }}
                  />
                </div>
              )}
              {errors.phoneNumber && <p className="text-red-500 text-xs">{errors.phoneNumber.message}</p>}
            </div>

            {/* Email */}
            <div>
              {user?.email ? (
                <div className="relative group">
                  <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3 px-4 bg-gray-100">
                    <User />
                    <input
                      value={user.email}
                      disabled
                      className="flex-1 bg-transparent outline-none text-gray-600 cursor-not-allowed"
                    />
                  </div>
                  {/* Tooltip on hover */}
                  <div className="absolute left-0 top-full mt-2 w-72 p-3 bg-gray-800 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 shadow-lg">
                    <p className="leading-relaxed">
                      This email address is linked with your authentication account and cannot be modified. To use a different email address, please create a new account.
                    </p>
                    <div className="absolute -top-1 left-4 w-2 h-2 bg-gray-800 transform rotate-45"></div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 border border-gray-300 rounded-xl py-3 px-4 bg-gray-50">
                  <User />
                  <input
                    {...register("email")}
                    placeholder="Email Address"
                    className="flex-1 bg-transparent outline-none"
                  />
                </div>
              )}
              {errors.email && <p className="text-red-500 text-xs">{errors.email.message}</p>}
            </div>

            {/* Location (Village) */}
            <div>
              <div
                className={`flex items-center gap-3 border rounded-xl py-3 px-4 bg-gray-50 ${
                  errors.location ? "border-red-500" : "border-gray-300"
                }`}
              >
                <MapPin />
                <Controller
                  name="location"
                  control={control}
                  render={({ field }) => (
                    <SearchableDropdown
                      options={villages}
                      value={field.value}
                      placeholder="Select your village"
                      onSelect={(opt) => field.onChange(opt.name)}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
              {errors.location && <p className="text-red-500 text-xs">{errors.location.message}</p>}
            </div>

            {/* Gender */}
            <div>
              <div
                className={`flex items-center gap-3 border rounded-xl py-3 px-4 bg-gray-50 ${
                  errors.gender ? "border-red-500" : "border-gray-300"
                }`}
              >
                <User />
                <Controller
                  name="gender"
                  control={control}
                  render={({ field }) => {
                    const genderOptions = [
                      { id: "male", name: "Male" },
                      { id: "female", name: "Female" },
                      { id: "other", name: "Other" },
                    ];
                    const currentGenderName = genderOptions.find(opt => opt.id === field.value)?.name || '';
                    
                    return (
                      <CustomSelectDropdown
                        options={genderOptions}
                        value={currentGenderName}
                        placeholder="Select Gender"
                        onSelect={(option) => field.onChange(option.id)}
                        onChange={(name) => {
                            const selectedOption = genderOptions.find(opt => opt.name === name);
                            field.onChange(selectedOption ? selectedOption.id : '');
                        }}
                      />
                    );
                  }}
                />
              </div>
              {errors.gender && <p className="text-red-500 text-xs">{errors.gender.message}</p>}
            </div>

            {/* DOB */}
            <div>
              <div className={`flex items-center gap-3 border rounded-xl py-3 px-4 bg-gray-50 ${
                errors.dateOfBirth ? "border-red-500" : "border-gray-300"
              }`}>
                <Calendar />
                <input
                  type="date"
                  {...register("dateOfBirth")}
                  max={new Date(new Date().setFullYear(new Date().getFullYear() - 16)).toISOString().split("T")[0]}
                  className="flex-1 bg-transparent outline-none"
                />
              </div>
              {errors.dateOfBirth && <p className="text-red-500 text-xs mt-1">{errors.dateOfBirth.message}</p>}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={updateProfile.isPending}
              className="bg-blue-900 hover:bg-blue-800 text-white py-3 rounded-xl font-medium"
            >
              {updateProfile.isPending ? "Saving..." : "Save"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UpdateProfileForm;