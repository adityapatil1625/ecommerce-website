// src/components/auth/RegistrationModal.tsx
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  registrationSchema,
  RegistrationFormValues,
} from "@/components/validation/user/registrationSchema";
import { X } from "lucide-react";
import { useAuth } from "@hooks/useAuth";
import toast from "react-hot-toast";
import { auth } from "@/config/firebase";
import { customCreateOrUpdateUser } from "@/services/firebase/users";
import { useTranslation } from "react-i18next";
import ConfirmDialog, {
  ConfirmDialogVariant,
} from "@/components/common/ConfirmDialog";
import {
  detectAndMatchLocation,
  getAllVillages,
} from "@/utils/locationDetection";
import SearchableDropdown from "@/components/common/SearchableDropdown";
import type { RecaptchaVerifier, ConfirmationResult } from "firebase/auth";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  openLoginModal?: () => void;
}

export default function RegistrationModal({
  isOpen,
  onClose,
  onSuccess,
  openLoginModal,
}: Props) {
  const { sendOTP, verifyOTP, setupRecaptcha, refetchUser, googleSignIn } = useAuth();
  const { t } = useTranslation();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    reset,
    setValue,
  } = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    mode: "onChange",
    defaultValues: {
      fullName: "",
      village: "",
      phoneNumber: "",
    },
  });

  const watchedPhone = watch("phoneNumber");
  const watchedFullName = watch("fullName");
  const watchedVillage = watch("village");
  const [step, setStep] = useState<"form" | "otp" | "verified">("form");
  const [recaptchaVerifier, setRecaptchaVerifier] =
    useState<RecaptchaVerifier | null>(null);
  const [confirmationResult, setConfirmationResult] =
    useState<ConfirmationResult | null>(null);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [registrationCompleted, setRegistrationCompleted] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [locationError, setLocationError] = useState<string>("");
  const [villagesList, setVillagesList] = useState<
    Array<{ id: string; name: string }>
  >([]);

  // Initialize reCAPTCHA once when modal opens
  useEffect(() => {
    if (isOpen && !recaptchaVerifier) {
      // Use requestAnimationFrame to ensure DOM is ready
      const initRecaptcha = () => {
        const element = document.getElementById("recaptcha-register");
        if (!element) {
          console.warn("reCAPTCHA element not found, retrying...");
          // Retry after a short delay
          setTimeout(initRecaptcha, 100);
          return;
        }

        try {
          const verifier = setupRecaptcha?.("recaptcha-register");
          setRecaptchaVerifier(verifier ?? null);
        } catch (err) {
          console.warn("Recaptcha init failed:", err);
        }
      };

      // Start initialization after a small delay
      const timer = setTimeout(initRecaptcha, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen, setupRecaptcha, recaptchaVerifier]);

  // Reset on close and sign out if registration incomplete
  useEffect(() => {
    if (!isOpen) {
      // If user is in OTP step but didn't complete registration, sign them out
      const cleanup = async () => {
        if (
          (step === "otp" || step === "verified") &&
          !registrationCompleted &&
          auth.currentUser
        ) {
          await auth.signOut();
          toast.error("Registration incomplete. Please try again.");
        }
      };
      cleanup();

      reset();
      setStep("form");
      setConfirmationResult(null);
      setOtp("");
      setLoading(false);
      setRegistrationCompleted(false);
    }
  }, [isOpen, reset, step, registrationCompleted]);

  // Disable body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Clear location error when moving to OTP step
  useEffect(() => {
    if (step === "otp") {
      setLocationError("");
    }
  }, [step]);

  /* ----------------------------------------------------------
      GOOGLE SIGN-UP
  ----------------------------------------------------------- */
  const handleGoogleSignUp = async () => {
    try {
      setLoading(true);
      await googleSignIn.mutateAsync();
      setRegistrationCompleted(true);
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Failed to sign up with Google");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  // ---------------- STEP A — SEND OTP ----------------
  // Note: We don't check if user exists before sending OTP because:
  // 1. User is not authenticated yet, so can't read users collection
  // 2. Firebase Auth handles phone uniqueness at auth level
  // 3. If phone is already registered, user will just sign in to existing account
  const handleSendOtp = async () => {
    // Validate phone number independently
    if (!watchedPhone || watchedPhone.length !== 10) {
      toast.error("Enter a valid 10-digit phone number");
      return;
    }

    if (!recaptchaVerifier) {
      toast.error("Please wait, reCAPTCHA is loading...");
      return;
    }

    setSendingOtp(true);
    try {
      const result = await sendOTP.mutateAsync({
        phoneNumber: watchedPhone,
        recaptchaVerifier,
      });

      setConfirmationResult(result);
      setStep("otp");
      toast.success(`OTP sent to ${watchedPhone}`);
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || "Failed to send OTP");
    } finally {
      setSendingOtp(false);
    }
  };

  // Check if all required fields are filled for OTP verification
  const isFormValid = () => {
    return (
      watchedFullName &&
      watchedFullName.trim() !== "" &&
      watchedPhone &&
      watchedPhone.length === 10 &&
      watchedVillage &&
      watchedVillage.trim() !== ""
    );
  };

  // ---------------- STEP B — VERIFY OTP AND COMPLETE REGISTRATION ----------------
  const handleVerifyOtp = async () => {
    if (!confirmationResult) {
      toast.error("No OTP request found.");
      return;
    }
    if (otp.length !== 6) {
      toast.error("Enter the 6-digit OTP");
      return;
    }

    // Get form values
    const formValues = watch();

    try {
      setLoading(true);
      // Verify OTP with Firebase - this authenticates the user
      await verifyOTP.mutateAsync({ confirmationResult, otp });

      toast.success("Phone verified!");

      // User is already authenticated from OTP verification
      const currentUser = auth.currentUser;
      if (!currentUser) {
        toast.error("Authentication failed. Please try again.");
        setLoading(false);
        return;
      }

      // Create user profile in Firestore
      await customCreateOrUpdateUser({
        uid: currentUser.uid,
        fullName: formValues.fullName,
        phoneNumber: formValues.phoneNumber,
        village: formValues.village,
      });

      // Mark registration as completed so user doesn't get signed out
      setRegistrationCompleted(true);

      toast.success("Registration completed");
      await refetchUser();
      onSuccess?.();
      onClose();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  // ---------------- DETECT LOCATION ----------------
  const handleDetectLocation = async () => {
    setDetectingLocation(true);
    setLocationError("");

    try {
      const result = await detectAndMatchLocation();

      if (result.isInHumnabad && result.village) {
        // User is in Humnabad - auto-fill location
        setValue("village", result.village, {
          shouldValidate: true,
          shouldDirty: true,
        });
        setShowLocationDropdown(false);
        toast.success(`Location detected: ${result.village}`);
      } else {
        // User is outside Humnabad or permission denied - show dropdown
        setLocationError(
          result.error || "Please select your location manually"
        );
        setShowLocationDropdown(true);

        // Load villages list for dropdown
        const villages = await getAllVillages();
        setVillagesList(
          villages.map((name, index) => ({
            id: index.toString(),
            name: name,
          }))
        );
      }
    } catch (err) {
      const error = err as Error;
      setLocationError(error.message || "Failed to detect location");
      setShowLocationDropdown(true);

      // Load villages list for dropdown
      try {
        const villages = await getAllVillages();
        setVillagesList(
          villages.map((name, index) => ({
            id: index.toString(),
            name: name,
          }))
        );
      } catch {
        toast.error("Failed to load villages list");
      }
    } finally {
      setDetectingLocation(false);
    }
  };

  // Handle close with confirmation
  const handleCloseClick = () => {
    setShowExitConfirm(true);
  };

  const handleConfirmExit = () => {
    setShowExitConfirm(false);
    onClose();
  };
  const inputClass =
    "w-full h-10 sm:h-11 px-3 sm:px-4 border-2 border-gray-200 rounded-lg sm:rounded-xl text-sm sm:text-base " +
    "focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all duration-200 hover:border-gray-300 bg-white";

  return (
    <div className="fixed inset-0 z-[1002] flex items-center justify-center bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-sm p-4 pb-8 md:pb-0">
      <div
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl relative transform transition-all duration-300 hover:shadow-[0_20px_60px_-15px_rgba(30,58,138,0.3)] max-h-[75vh] md:max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* CLOSE BUTTON */}
        <button
          onClick={handleCloseClick}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200 hover:text-gray-700 transition-all duration-200 z-10"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Fixed Header - Logo Only */}
        <div className="px-5 sm:px-6 md:px-8 pt-4 sm:pt-5 pb-3 sm:pb-4 border-b border-gray-100">
          <div className="text-center space-y-1.5">
            {/* Logo */}
            <div className="flex justify-center">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-blue-900 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
                <span className="text-xl sm:text-2xl font-bold text-white">
                  H
                </span>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-gray-500 pt-0.5">Create your account</p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          className="flex-1 overflow-y-auto px-5 sm:px-6 md:px-8 py-3 md:py-4"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <style>{`
                        .flex-1.overflow-y-auto::-webkit-scrollbar {
                            display: none;
                        }
                    `}</style>

          {/* GOOGLE SIGN-UP BUTTON */}
          <button
            type="button"
            onClick={handleGoogleSignUp}
            disabled={loading}
            className="w-full mb-4 bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-700 font-semibold py-3 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 hover:shadow-md"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            <span>Sign up with Google</span>
          </button>

          {/* DIVIDER */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 border-t border-gray-200"></div>
            <span className="text-xs text-gray-500 font-medium px-2">OR</span>
            <div className="flex-1 border-t border-gray-200"></div>
          </div>

          {/* FORM */}
          <form
            id="registration-form"
            onSubmit={(e) => e.preventDefault()}
            className="space-y-2.5 sm:space-y-3"
          >
            {/* FULL NAME */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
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
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                Full Name<span className="text-red-500 ml-0.5">*</span>
              </label>
              <input
                {...register("fullName")}
                disabled={loading || step === "otp"}
                placeholder="Enter your full name"
                className={inputClass}
              />
              {errors.fullName && (
                <p className="text-xs text-red-500">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            {/* PHONE */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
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
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                Phone Number<span className="text-red-500 ml-0.5">*</span>
              </label>

              <div className="relative">
                <div className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 sm:gap-2 pr-2 sm:pr-3 border-r border-gray-300">
                  <span className="text-gray-700 font-medium text-xs sm:text-sm">
                    +91
                  </span>
                </div>
                <input
                  {...register("phoneNumber")}
                  disabled={loading || step === "otp"}
                  maxLength={10}
                  placeholder="Enter your mobile number"
                  className={`${inputClass} pl-12 sm:pl-16 ${
                    watchedPhone && watchedPhone.length === 10
                      ? "pr-10"
                      : "pr-3"
                  }`}
                />
                {/* Edit button inside input - shown when phone is filled and in OTP step */}
                {watchedPhone &&
                  watchedPhone.length === 10 &&
                  step === "otp" && (
                    <button
                      type="button"
                      onClick={() => {
                        // Go back to form step to allow editing
                        setStep("form");
                        setOtp("");
                        setConfirmationResult(null);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-primary hover:text-primary-dark transition-colors"
                      title="Edit phone number"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                        />
                      </svg>
                    </button>
                  )}
              </div>

              {errors.phoneNumber && (
                <p className="text-xs text-red-500">
                  {errors.phoneNumber.message}
                </p>
              )}
            </div>

            {/* VILLAGE */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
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
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                Location<span className="text-red-500 ml-0.5">*</span>
              </label>

              {/* Input/Dropdown with Detect Button - Always visible */}
              <div className="flex items-center gap-2">
                {!showLocationDropdown ? (
                  // Show regular input when dropdown is not needed
                  <input
                    {...register("village")}
                    disabled={loading || detectingLocation || step === "otp"}
                    placeholder="Select location"
                    className={`${inputClass} cursor-pointer`}
                    readOnly
                    onClick={step === "otp" ? undefined : handleDetectLocation}
                  />
                ) : (
                  // Show searchable dropdown when manual selection is needed
                  <div
                    className={`${inputClass} ${
                      step === "otp" ? "pointer-events-none opacity-60" : ""
                    }`}
                  >
                    <SearchableDropdown
                      options={villagesList}
                      value={watch("village")}
                      placeholder="Select your location"
                      onSelect={(option) => {
                        setValue("village", option.name, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }}
                      onChange={(value) => {
                        setValue("village", value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }}
                      className="w-full"
                    />
                  </div>
                )}

                {/* Detect Location Button - Always visible */}
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={loading || detectingLocation || step === "otp"}
                  className="w-10 h-10 sm:w-11 sm:h-11 flex-shrink-0 bg-gray-100 border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-200 hover:scale-105 rounded-lg transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center group"
                  title="Detect my location"
                  aria-label="Detect my location"
                >
                  {detectingLocation ? (
                    <svg
                      style={{ width: "1.5rem", height: "1.5rem" }}
                      className="animate-spin text-gray-600"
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
                  ) : (
                    // Google Maps "My Location" icon - black, outlined, medium weight
                    <svg
                      style={{ width: "1.5rem", height: "1.5rem" }}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#000"
                      strokeWidth={1.5}
                    >
                      <circle cx="12" cy="12" r="2" fill="#000" stroke="none" />
                      <circle cx="12" cy="12" r="6" />
                      <path
                        d="M12 2v4M12 18v4M2 12h4M18 12h4"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </button>
              </div>

              {/* Location Error Message */}
              {locationError && (
                <p className="text-xs text-amber-600">{locationError}</p>
              )}

              {errors.village && (
                <p className="text-xs text-red-500">{errors.village.message}</p>
              )}
            </div>

            {/* OTP VERIFICATION SECTION - Shows when step is "otp" */}
            {step === "otp" && (
              <div className="space-y-2 bg-gradient-to-br from-blue-50 to-indigo-50 p-3 rounded-lg border border-blue-200">
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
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
                  Enter OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  disabled={loading}
                  placeholder="• • • • • •"
                  className={`${inputClass} text-center tracking-[0.5em] font-semibold`}
                />
              </div>
            )}

            {/* RECAPTCHA — MUST ALWAYS STAY MOUNTED */}
            <div id="recaptcha-register" className="mt-4" />
          </form>
        </div>

        {/* Fixed Footer */}
        <div className="px-5 sm:px-6 md:px-8 pb-4 sm:pb-5 pt-3 sm:pt-4 border-t border-gray-100 bg-white">
          <div className="space-y-2.5 sm:space-y-3">
            {step === "form" && (
              <button
                type="button"
                onClick={handleSubmit(handleSendOtp)}
                disabled={loading || sendingOtp}
                className="w-full bg-gradient-to-r from-accent via-accent-dark to-primary hover:shadow-lg hover:shadow-accent/30 text-white font-semibold py-3 sm:py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transform active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {sendingOtp ? (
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
                    <span>Sending OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Continue</span>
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
                        d="M13 7l5 5m0 0l-5 5m5-5H6"
                      />
                    </svg>
                  </>
                )}
              </button>
            )}

            {step === "otp" && (
              <div className="flex items-center gap-2">
                {/* Back button - takes about 1/4 of the width */}
                <button
                  type="button"
                  onClick={() => {
                    setStep("form");
                    setOtp("");
                    setConfirmationResult(null);
                  }}
                  disabled={loading}
                  className="flex-shrink-0 w-12 sm:w-14 bg-white border border-solid border-gray-300 hover:border-primary hover:bg-blue-50 text-gray-700 hover:text-primary font-semibold py-3 sm:py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-sm"
                  title="Go back"
                >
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
                      d="M10 19l-7-7m0 0l7-7m-7 7h18"
                    />
                  </svg>
                </button>

                {/* Main button - takes remaining 3/4 of the width */}
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  disabled={loading || otp.length !== 6 || !isFormValid()}
                  className="flex-1 bg-gradient-to-r from-accent via-accent-dark to-primary hover:shadow-lg hover:shadow-accent/30 text-white font-semibold py-3 sm:py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transform active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  {loading && (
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
                  )}
                  <span>Verify OTP & Submit</span>
                </button>
              </div>
            )}
          </div>
          <p className="text-center text-xs sm:text-sm text-gray-500 mt-2.5 sm:mt-3">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => {
                onClose();
                openLoginModal?.();
              }}
              className="text-primary font-semibold hover:text-primary-light transition-colors duration-200"
            >
              Login here
            </button>
          </p>
        </div>
      </div>

      {/* Exit Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showExitConfirm}
        onClose={() => setShowExitConfirm(false)}
        onConfirm={handleConfirmExit}
        title={t("profile.discardChangesTitle")}
        message={t("profile.discardChangesMessage")}
        confirmText={t("profile.discardChangesButton")}
        cancelText={t("profile.keepEditing")}
        variant={ConfirmDialogVariant.WARNING}
      />
    </div>
  );
}
