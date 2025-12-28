import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@hooks/useAuth";
import { uploadProfilePhoto } from "@services/firebase/storage";
import { villages } from "@data/villages";
import { User, MapPin, Calendar, Camera, X, Phone, Pencil } from "lucide-react";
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
import ConfirmDialog, { ConfirmDialogVariant } from "../common/ConfirmDialog";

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
  const { t } = useTranslation();
  const {
    user,
    updateProfile,
    sendPhoneOTPForUpdate,
    verifyOTPAndUpdatePhone,
    checkUserExists,
  } = useAuth();
  const [phoneVerificationStep, setPhoneVerificationStep] = useState<
    "input" | "otp"
  >("input");
  const [phoneConfirmationResult, setPhoneConfirmationResult] =
    useState<any>(null);
  const [otp, setOtp] = useState("");
  const [pendingPhoneNumber, setPendingPhoneNumber] = useState<string | null>(
    null
  );
  const [isSendingOTP, setIsSendingOTP] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [pendingFormData, setPendingFormData] =
    useState<RegistrationFormValues | null>(null);

  // Disable body scroll when modal is open and reset photo states on close
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      // Reset photo states when opening
      setProfileImage(null);
      setPreview(user?.photoURL || null);
      setRemovePhoto(false);
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, user?.photoURL]);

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
  const [preview, setPreview] = useState<string | null>(user?.photoURL || null);
  const [removePhoto, setRemovePhoto] = useState(false);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large (max 5MB)");
      return;
    }

    setProfileImage(file);
    setPreview(URL.createObjectURL(file));
    setRemovePhoto(false); // Reset remove flag when selecting new image
  };

  const removeImage = () => {
    setProfileImage(null);
    setPreview(null);
    setRemovePhoto(true); // Flag that user wants to remove photo
  };

  const handlePhoneOTPSend = async (phoneNumber: string) => {
    if (!user) return;

    setIsSendingOTP(true);
    try {
      // Format phone number for storage (add +91 prefix)
      const formattedPhone = formatPhoneForStorage(phoneNumber);

      // Setup reCAPTCHA container if it doesn't exist
      let container = document.getElementById("recaptcha-phone-update");
      if (!container) {
        container = document.createElement("div");
        container.id = "recaptcha-phone-update";
        container.style.display = "none";
        document.body.appendChild(container);
      }

      const confirmationResult = await sendPhoneOTPForUpdate(
        formattedPhone,
        "recaptcha-phone-update"
      );
      setPhoneConfirmationResult(confirmationResult);
      setPendingPhoneNumber(formattedPhone);
      setPhoneVerificationStep("otp");
      toast.success("OTP sent to your phone number");
    } catch (error: any) {
      toast.error(error.message || "Failed to send OTP");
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
      setPhoneVerificationStep("input");
      setOtp("");
      setPhoneConfirmationResult(null);
      setPendingPhoneNumber(null);

      // Continue with the rest of the profile update
      const formData = watch();
      await completeProfileUpdate(formData);
    } catch (error: any) {
      // Error is handled by the mutation
      console.error("OTP verification error:", error);
    }
  };

  const completeProfileUpdate = async (data?: RegistrationFormValues) => {
    if (!user) return;

    const formData = data || watch();

    try {
      let photoURL = user?.photoURL || undefined;

      // Handle photo removal
      if (removePhoto) {
        photoURL = undefined;
      } else if (profileImage && user) {
        // Upload new photo if selected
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
      const newPhone = formData.phoneNumber || "";
      if (newPhone && newPhone === currentPhone) {
        // Format phone for storage before saving
        payload.phoneNumber = formatPhoneForStorage(formData.phoneNumber);
      }
      // If phone was changed, it's already been updated via OTP verification

      // Always include photoURL in payload (even if undefined for removal)
      payload.photoURL = photoURL || undefined;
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
        toast.error(err.message || "Failed to update profile");
      }
    }
  };

  const onSubmit = async (data: RegistrationFormValues) => {
    // Store the form data and show confirmation dialog
    setPendingFormData(data);
    setShowSubmitConfirm(true);
  };

  const handleConfirmSubmit = async () => {
    if (!pendingFormData) return;

    setShowSubmitConfirm(false);
    const data = pendingFormData;

    // Check if user is adding an email for the first time
    if (!user?.email && data.email) {
      const emailExists = await checkUserExists.mutateAsync({
        email: data.email,
      });
      if (emailExists) {
        toast.error("This email address is already in use by another account.");
        setPendingFormData(null);
        return;
      }
    } else if (
      user?.email &&
      data.email &&
      data.email.toLowerCase() !== user.email.toLowerCase()
    ) {
      // This is the existing logic that prevents email change.
      toast.error(
        "Email address cannot be changed as it's linked with authentication."
      );
      setPendingFormData(null);
      return;
    }

    // Compare phone numbers (both formatted for display - 10 digits only)
    const currentPhoneDisplay = formatPhoneForDisplay(user?.phoneNumber);
    const newPhoneDisplay = data.phoneNumber || "";

    if (
      user?.phoneNumber &&
      newPhoneDisplay &&
      newPhoneDisplay !== currentPhoneDisplay
    ) {
      toast.error(
        "Phone number cannot be changed as it's linked with authentication."
      );
      setPendingFormData(null);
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

    setPendingFormData(null);
  };

  const handleCancelClick = () => {
    setShowCancelConfirm(true);
  };

  const handleConfirmCancel = () => {
    setShowCancelConfirm(false);
    onClose();
  };

  // Cleanup reCAPTCHA on unmount
  useEffect(() => {
    return () => {
      const container = document.getElementById("recaptcha-phone-update");
      if (container) {
        container.remove();
      }
    };
  }, []);

  if (!isOpen || !user) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[1002] flex items-center justify-center bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-sm p-4 pb-8 md:pb-0"
        onClick={handleCancelClick}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl w-full max-w-md max-h-[75vh] shadow-2xl flex flex-col overflow-hidden relative transform transition-all duration-300 hover:shadow-[0_20px_60px_-15px_rgba(30,58,138,0.3)]"
        >
          <button
            onClick={handleCancelClick}
            className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200 hover:text-gray-700 transition-all duration-200 z-10"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Fixed Header */}
          <div className="px-5 sm:px-6 md:px-8 pt-5 sm:pt-6 md:pt-8 pb-4 border-b border-gray-100">
            <div className="text-center">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 font-heading">
                {t("profile.updateProfile")}
              </h2>
            </div>
          </div>

          {/* Scrollable Content */}
          <div
            className="flex-1 overflow-y-auto px-5 sm:px-6 md:px-8 py-4"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            <style>{`
            .flex-1.overflow-y-auto::-webkit-scrollbar {
              display: none;
            }
          `}</style>

            <form
              id="profile-form"
              onSubmit={handleSubmit(onSubmit)}
              className="flex flex-col gap-3 sm:gap-4"
            >
              {/* Profile Image */}
              <div className="flex flex-col items-center gap-2 sm:gap-3">
                <div className="relative w-20 h-20 sm:w-24 sm:h-24">
                  <div className="w-full h-full rounded-full overflow-hidden ring-4 ring-gray-100">
                    {preview ? (
                      <img
                        src={preview}
                        className="w-full h-full object-cover"
                        alt="Profile"
                      />
                    ) : (
                      <div className="bg-gradient-to-br from-gray-100 to-gray-200 w-full h-full flex items-center justify-center">
                        <Camera
                          size={28}
                          className="sm:w-8 sm:h-8 text-gray-400"
                        />
                      </div>
                    )}
                  </div>

                  {/* Edit Pencil Icon Overlay */}
                  <label className="absolute bottom-0 right-0 w-7 h-7 sm:w-8 sm:h-8 bg-primary hover:bg-primary-dark text-white rounded-full flex items-center justify-center cursor-pointer shadow-lg transition-colors duration-200">
                    <Pencil size={14} className="sm:w-4 sm:h-4" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageSelect}
                    />
                  </label>

                  {/* Remove Icon - Show if there's a new image selected OR if there's an existing photo */}
                  {(profileImage || (preview && !removePhoto)) && (
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute -top-1 -right-1 bg-red-500 hover:bg-red-600 text-white w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-colors duration-200 shadow-lg"
                      title="Remove photo"
                    >
                      <X size={14} className="sm:w-4 sm:h-4" />
                    </button>
                  )}
                </div>

                <span className="text-gray-600 text-xs sm:text-sm">
                  {t("profile.uploadPhoto")}
                </span>
              </div>

              {/* Name */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-primary" />
                  {t("profile.fullName")}
                </label>
                <div
                  className={`flex items-center gap-3 border-2 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-white transition-all duration-200 ${
                    errors.name
                      ? "border-red-500 ring-4 ring-red-100"
                      : "border-gray-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 hover:border-gray-300"
                  }`}
                >
                  <input
                    {...register("name")}
                    placeholder={t("profile.fullNamePlaceholder")}
                    className="flex-1 bg-transparent outline-none text-sm sm:text-base"
                  />
                </div>
                {errors.name && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.name.message}
                  </p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-2">
                  <Phone className="w-4 h-4 text-primary" />
                  {t("profile.phoneNumber")}
                </label>
                {user?.phoneNumber ? (
                  <div className="relative group">
                    <div className="flex items-center gap-3 border-2 border-gray-200 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-gray-50">
                      <input
                        value={formatPhoneForDisplay(user.phoneNumber)}
                        disabled
                        className="flex-1 bg-transparent outline-none text-gray-600 cursor-not-allowed text-sm sm:text-base"
                      />
                    </div>
                    {/* Tooltip on hover */}
                    <div className="absolute left-0 top-full mt-2 w-64 sm:w-72 p-3 bg-gray-800 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 shadow-lg">
                      <p className="leading-relaxed">
                        {t("profile.phoneNumberLinked")}
                      </p>
                      <div className="absolute -top-1 left-4 w-2 h-2 bg-gray-800 transform rotate-45"></div>
                    </div>
                  </div>
                ) : phoneVerificationStep === "otp" && pendingPhoneNumber ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 border-2 border-blue-300 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-blue-50">
                      <span className="flex-1 text-xs sm:text-sm text-gray-700">
                        {t("profile.otpSent", {
                          phone: formatPhoneForDisplay(pendingPhoneNumber),
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 border-2 border-gray-200 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-white focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
                      <input
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder={t("profile.otpPlaceholder")}
                        maxLength={6}
                        className="flex-1 bg-transparent outline-none text-sm sm:text-base"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPhoneVerificationStep("input");
                          setOtp("");
                          setPhoneConfirmationResult(null);
                          setPendingPhoneNumber(null);
                        }}
                        className="px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 font-medium text-sm sm:text-base transition-all duration-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleOTPVerify}
                        disabled={
                          otp.length !== 6 || verifyOTPAndUpdatePhone.isPending
                        }
                        className="flex-1 bg-gradient-to-r from-primary to-primary-light hover:shadow-lg hover:shadow-primary/30 text-white py-2.5 sm:py-3 rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {verifyOTPAndUpdatePhone.isPending
                          ? "Verifying..."
                          : "Verify OTP"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 border-2 border-gray-200 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-white transition-all duration-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 hover:border-gray-300">
                    <input
                      {...register("phoneNumber")}
                      placeholder={t("profile.phoneNumberPlaceholder")}
                      className="flex-1 bg-transparent outline-none text-sm sm:text-base"
                      disabled={isSendingOTP}
                      maxLength={10}
                      onInput={(e) => {
                        const value = e.currentTarget.value.replace(/\D/g, "");
                        e.currentTarget.value = value.slice(0, 10);
                      }}
                    />
                  </div>
                )}
                {errors.phoneNumber && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.phoneNumber.message}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-2">
                  <svg
                    className="w-4 h-4 text-primary"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  {t("profile.emailAddress")}
                </label>
                {user?.email ? (
                  <div className="relative group">
                    <div className="flex items-center gap-3 border-2 border-gray-200 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-gray-50">
                      <input
                        value={user.email}
                        disabled
                        className="flex-1 bg-transparent outline-none text-gray-600 cursor-not-allowed text-sm sm:text-base"
                      />
                    </div>
                    {/* Tooltip on hover */}
                    <div className="absolute left-0 top-full mt-2 w-64 sm:w-72 p-3 bg-gray-800 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 shadow-lg">
                      <p className="leading-relaxed">
                        {t("profile.emailLinked")}
                      </p>
                      <div className="absolute -top-1 left-4 w-2 h-2 bg-gray-800 transform rotate-45"></div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 border-2 border-gray-200 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-white transition-all duration-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 hover:border-gray-300">
                    <input
                      {...register("email")}
                      placeholder={t("profile.emailPlaceholder")}
                      className="flex-1 bg-transparent outline-none text-sm sm:text-base"
                    />
                  </div>
                )}
                {errors.email && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Location (Village) */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  {t("profile.locationLabel")}
                </label>
                {user?.location ? (
                  <div className="relative group">
                    <div className="flex items-center gap-3 border-2 border-gray-200 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-gray-50">
                      <input
                        value={user.location}
                        disabled
                        className="flex-1 bg-transparent outline-none text-gray-600 cursor-not-allowed text-sm sm:text-base"
                      />
                    </div>
                    {/* Tooltip on hover */}
                    <div className="absolute left-0 top-full mt-2 w-64 sm:w-72 p-3 bg-gray-800 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 shadow-lg">
                      <p className="leading-relaxed">
                        Location cannot be changed once set
                      </p>
                      <div className="absolute -top-1 left-4 w-2 h-2 bg-gray-800 transform rotate-45"></div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`flex items-center gap-3 border-2 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-white transition-all duration-200 ${
                      errors.location
                        ? "border-red-500 ring-4 ring-red-100"
                        : "border-gray-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 hover:border-gray-300"
                    }`}
                  >
                    <Controller
                      name="location"
                      control={control}
                      render={({ field }) => (
                        <SearchableDropdown
                          options={villages}
                          value={field.value}
                          placeholder={t("profile.locationPlaceholder")}
                          onSelect={(opt) => field.onChange(opt.name)}
                          onChange={field.onChange}
                          className="w-full"
                        />
                      )}
                    />
                  </div>
                )}
                {errors.location && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.location.message}
                  </p>
                )}
              </div>

              {/* Gender */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-2">
                  <svg
                    className="w-4 h-4 text-primary"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                  {t("profile.gender")}
                </label>
                <div
                  className={`flex items-center gap-3 border-2 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-white transition-all duration-200 ${
                    errors.gender
                      ? "border-red-500 ring-4 ring-red-100"
                      : "border-gray-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 hover:border-gray-300"
                  }`}
                >
                  <Controller
                    name="gender"
                    control={control}
                    render={({ field }) => {
                      const genderOptions = [
                        { id: "male", name: "Male" },
                        { id: "female", name: "Female" },
                        { id: "other", name: "Other" },
                      ];
                      const currentGenderName =
                        genderOptions.find((opt) => opt.id === field.value)
                          ?.name || "";

                      return (
                        <CustomSelectDropdown
                          options={genderOptions}
                          value={currentGenderName}
                          placeholder={t("profile.selectGender")}
                          onSelect={(option) => field.onChange(option.id)}
                          onChange={(name) => {
                            const selectedOption = genderOptions.find(
                              (opt) => opt.name === name
                            );
                            field.onChange(
                              selectedOption ? selectedOption.id : ""
                            );
                          }}
                          className="w-full"
                        />
                      );
                    }}
                  />
                </div>
                {errors.gender && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.gender.message}
                  </p>
                )}
              </div>

              {/* DOB */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  {t("profile.dateOfBirth")}
                </label>
                <div
                  className={`flex items-center gap-3 border-2 rounded-lg sm:rounded-xl py-2.5 sm:py-3 px-3 sm:px-4 bg-white transition-all duration-200 ${
                    errors.dateOfBirth
                      ? "border-red-500 ring-4 ring-red-100"
                      : "border-gray-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 hover:border-gray-300"
                  }`}
                >
                  <input
                    type="date"
                    {...register("dateOfBirth")}
                    max={
                      new Date(
                        new Date().setFullYear(new Date().getFullYear() - 16)
                      )
                        .toISOString()
                        .split("T")[0]
                    }
                    className="flex-1 bg-transparent outline-none text-sm sm:text-base"
                  />
                </div>
                {errors.dateOfBirth && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.dateOfBirth.message}
                  </p>
                )}
              </div>
            </form>
          </div>

          {/* Fixed Footer with Submit Button */}
          <div className="p-5 sm:p-6 md:p-8 pt-3 sm:pt-4 border-t border-gray-100 bg-gray-50">
            <button
              type="submit"
              form="profile-form"
              disabled={updateProfile.isPending}
              className="w-full bg-gradient-to-r from-primary via-primary-dark to-primary-light hover:shadow-lg hover:shadow-primary/30 text-white py-3 sm:py-3.5 rounded-xl font-semibold text-sm sm:text-base transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transform active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {updateProfile.isPending ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>{t("profile.saving")}</span>
                </>
              ) : (
                <>
                  <span>{t("profile.saveChangesButton")}</span>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        isOpen={showCancelConfirm}
        onClose={() => setShowCancelConfirm(false)}
        onConfirm={handleConfirmCancel}
        title={t("profile.discardChangesTitle")}
        message={t("profile.discardChangesMessage")}
        confirmText={t("profile.discardChangesButton")}
        cancelText={t("profile.keepEditing")}
        variant={ConfirmDialogVariant.WARNING}
      />

      <ConfirmDialog
        isOpen={showSubmitConfirm}
        onClose={() => setShowSubmitConfirm(false)}
        onConfirm={handleConfirmSubmit}
        title={t("profile.saveChangesTitle")}
        message={t("profile.saveChangesMessage")}
        confirmText={t("profile.saveChangesButton")}
        cancelText={t("profile.cancel")}
        variant={ConfirmDialogVariant.INFO}
        isLoading={updateProfile.isPending}
      />
    </>
  );
};

export default UpdateProfileForm;
