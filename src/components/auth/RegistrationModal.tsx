// src/components/auth/RegistrationModal.tsx
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    registrationSchema,
    RegistrationFormValues,
} from "@/components/validation/user/registrationSchema";
import { X } from "lucide-react";
import { useAuth } from "@hooks/useAuth";
import toast from "react-hot-toast";
import { auth } from "@/config/firebase";
import { villages } from "@data/villages";
import { customCreateOrUpdateUser } from "@/services/firebase/users";
import SearchableDropdown from "@/components/common/SearchableDropdown";
import CustomSelectDropdown from "@/components/common/CustomSelectDropdown";
import { useTranslation } from "react-i18next";
import ConfirmDialog, { ConfirmDialogVariant } from "@/components/common/ConfirmDialog";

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
    const { sendOTP, verifyOTP, setupRecaptcha, refetchUser } = useAuth();
    const { t } = useTranslation();

    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
        watch,
        reset,
    } = useForm<RegistrationFormValues>({
        resolver: zodResolver(registrationSchema),
        mode: "onChange",
        defaultValues: {
            fullName: "",
            gender: "male",
            dateOfBirth: "",
            village: "",
            phoneNumber: "",
        },
    });

    const watchedPhone = watch("phoneNumber");
    const [step, setStep] = useState<"form" | "otp" | "verified">("form");
    const [recaptchaVerifier, setRecaptchaVerifier] = useState<any | null>(
        null
    );
    const [confirmationResult, setConfirmationResult] = useState<any | null>(
        null
    );
    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const [registrationCompleted, setRegistrationCompleted] = useState(false);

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
            // If user verified OTP but didn't complete registration, sign them out
            const cleanup = async () => {
                if (step === "verified" && !registrationCompleted && auth.currentUser) {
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
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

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
        } catch (err: any) {
            toast.error(err?.message || "Failed to send OTP");
        } finally {
            setSendingOtp(false);
        }
    };

    // ---------------- STEP B — VERIFY OTP WITH FIREBASE ----------------
    const handleVerifyOtp = async () => {
        if (!confirmationResult) {
            toast.error("No OTP request found.");
            return;
        }
        if (otp.length !== 6) {
            toast.error("Enter the 6-digit OTP");
            return;
        }

        try {
            setLoading(true);
            // Verify OTP with Firebase - this authenticates the user
            await verifyOTP.mutateAsync({ confirmationResult, otp });

            // OTP is verified and user is temporarily logged in
            // They will stay logged in only if they complete registration
            setStep("verified");
            toast.success("Phone verified! Complete the form to finish registration.");
        } catch (err: any) {
            toast.error(err?.message || "Invalid OTP");
        } finally {
            setLoading(false);
        }
    };

    // ---------------- STEP C — CREATE USER PROFILE ----------------
    const handleRegister = async (data: RegistrationFormValues) => {
        setLoading(true);

        try {
            // User is already authenticated from OTP verification in step B
            const currentUser = auth.currentUser;
            if (!currentUser) {
                toast.error("Please verify your phone number first");
                setLoading(false);
                return;
            }

            // Create user profile in Firestore
            await customCreateOrUpdateUser({
                uid: currentUser.uid,
                fullName: data.fullName,
                phoneNumber: data.phoneNumber,
                gender: data.gender,
                dateOfBirth: new Date(data.dateOfBirth),
                village: data.village,
            });

            // Mark registration as completed so user doesn't get signed out
            setRegistrationCompleted(true);

            toast.success("Registration completed");
            await refetchUser();
            onSuccess?.();
            onClose();
        } catch (err: any) {
            toast.error(err?.message || "Failed to register");
        } finally {
            setLoading(false);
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

    const dropdownWrapperClass =
        "w-full h-10 sm:h-11 border-2 border-gray-200 rounded-lg sm:rounded-xl flex items-center px-3 sm:px-4 bg-white " +
        "focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all duration-200 hover:border-gray-300";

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
                                <span className="text-xl sm:text-2xl font-bold text-white">H</span>
                            </div>
                        </div>

                        {/* Description */}
                        <p className="text-sm text-gray-500 pt-0.5">
                            Create your account
                        </p>
                    </div>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto px-5 sm:px-6 md:px-8 py-3 md:py-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <style>{`
                        .flex-1.overflow-y-auto::-webkit-scrollbar {
                            display: none;
                        }
                    `}</style>

                {/* FORM */}
                <form
                    id="registration-form"
                    onSubmit={(e) => e.preventDefault()}
                    className="space-y-2.5 sm:space-y-3"
                >
                    {/* FULL NAME */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                            <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            Full Name
                        </label>
                        <input
                            {...register("fullName")}
                            disabled={loading}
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
                            <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            Phone Number
                        </label>

                        <div className="flex items-center gap-2">
                            <div className="relative flex-1">
                                <div className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 sm:gap-2 pr-2 sm:pr-3 border-r border-gray-300">
                                    <span className="text-gray-700 font-medium text-xs sm:text-sm">+91</span>
                                </div>
                                <input
                                    {...register("phoneNumber")}
                                    disabled={step !== "form"}
                                    maxLength={10}
                                    placeholder="Enter 10-digit mobile number"
                                    className={`${inputClass} pl-12 sm:pl-16 pr-10`}
                                />
                                {/* Verification Status Indicator */}
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 group">
                                    {step === "verified" ? (
                                        <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                        </svg>
                                    ) : (
                                        <>
                                            <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                            </svg>
                                            {/* Tooltip */}
                                            <div className="absolute right-0 top-7 w-48 bg-gray-800 text-white text-xs rounded-lg px-3 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
                                                Phone number needs to be verified
                                                <div className="absolute -top-1 right-2 w-2 h-2 bg-gray-800 transform rotate-45"></div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Verify OTP Button */}
                            {step === "form" && (
                                <button
                                    type="button"
                                    onClick={handleSendOtp}
                                    disabled={sendingOtp || !watchedPhone || watchedPhone.length !== 10}
                                    className="w-10 h-10 sm:w-11 sm:h-11 flex-shrink-0 bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 hover:from-blue-700 hover:via-blue-800 hover:to-blue-900 hover:shadow-lg hover:scale-105 text-white rounded-lg transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center group relative"
                                    title="Send OTP to verify phone number"
                                    aria-label="Send OTP to verify phone number"
                                >
                                    {sendingOtp ? (
                                        <svg style={{ width: '1.5rem', height: '1.5rem' }} className="animate-spin" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                    ) : (
                                        <svg style={{ width: '1.5rem', height: '1.5rem' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    )}

                                    {/* Tooltip */}
                                    <div className="absolute right-0 top-full mt-2 w-32 bg-gray-900 text-white text-xs rounded-lg px-2 py-1.5 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-20 pointer-events-none">
                                        Verify via OTP
                                        <div className="absolute -top-1 right-2 w-2 h-2 bg-gray-900 transform rotate-45"></div>
                                    </div>
                                </button>
                            )}
                        </div>

                        {errors.phoneNumber && (
                            <p className="text-xs text-red-500">
                                {errors.phoneNumber.message}
                            </p>
                        )}

                        {/* OTP Section - Shows below phone input */}
                        {step === "otp" && (
                            <div className="space-y-3 bg-gradient-to-br from-blue-50 to-indigo-50 p-3 sm:p-4 rounded-xl border border-blue-200 mt-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-primary">
                                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                            <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                                            <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                                        </svg>
                                        <p className="text-xs sm:text-sm font-semibold">
                                            OTP sent to +91 {watchedPhone}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setStep("form");
                                            setConfirmationResult(null);
                                            setOtp("");
                                        }}
                                        className="text-xs sm:text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
                                    >
                                        Edit
                                    </button>
                                </div>

                                <div className="space-y-2">
                                    {/* OTP Input with Verify Icon */}
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={6}
                                            value={otp}
                                            onChange={(e) =>
                                                setOtp(
                                                    e.target.value.replace(
                                                        /\D/g,
                                                        ""
                                                    )
                                                )
                                            }
                                            disabled={loading}
                                            placeholder="• • • • • •"
                                            className="flex-1 px-3 py-2 sm:py-2.5 text-center text-sm sm:text-base tracking-[0.5em] font-semibold border-2 border-gray-300 rounded-lg sm:rounded-xl outline-none focus:border-primary focus:ring-4 focus:ring-primary/20 transition-all duration-200 bg-white disabled:opacity-60 disabled:cursor-not-allowed"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleVerifyOtp}
                                            disabled={otp.length !== 6 || loading}
                                            className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0 bg-gradient-to-r from-primary to-primary-light hover:shadow-lg hover:shadow-primary/30 text-white rounded-lg sm:rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                                            title="Verify OTP"
                                        >
                                            {loading ? (
                                                <svg style={{ width: '1.5rem', height: '1.5rem' }} className="animate-spin" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                </svg>
                                            ) : (
                                                <svg style={{ width: '1.8rem', height: '1.8rem' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                </svg>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* DOB + GENDER */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                        {/* DOB */}
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                Date of Birth
                            </label>
                            <input
                                type="date"
                                {...register("dateOfBirth")}
                                disabled={loading}
                                max={new Date().toISOString().split("T")[0]}
                                className={inputClass}
                            />
                            {errors.dateOfBirth && (
                                <p className="text-xs text-red-500">
                                    {errors.dateOfBirth.message}
                                </p>
                            )}
                        </div>

                        {/* GENDER */}
                        <div
                            className={`space-y-2 ${
                                loading
                                    ? "pointer-events-none opacity-60"
                                    : ""
                            }`}
                        >
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                                Gender
                            </label>

                            <div className={dropdownWrapperClass}>
                                <Controller
                                    control={control}
                                    name="gender"
                                    render={({ field }) => {
                                        const genderOptions = [
                                            { id: "male", name: "Male" },
                                            { id: "female", name: "Female" },
                                            { id: "other", name: "Other" },
                                        ];
                                        const currentGenderName =
                                            genderOptions.find(
                                                (opt) => opt.id === field.value
                                            )?.name || "";

                                        return (
                                            <CustomSelectDropdown
                                                options={genderOptions}
                                                value={currentGenderName}
                                                placeholder="Select Gender"
                                                onSelect={(option) =>
                                                    field.onChange(option.id)
                                                }
                                                onChange={(name) => {
                                                    const selectedOption =
                                                        genderOptions.find(
                                                            (opt) =>
                                                                opt.name === name
                                                        );
                                                    field.onChange(
                                                        selectedOption
                                                            ? selectedOption.id
                                                            : ""
                                                    );
                                                }}
                                                className="w-full"
                                            />
                                        );
                                    }}
                                />
                            </div>

                            {errors.gender && (
                                <p className="text-xs text-red-500">
                                    {errors.gender.message}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* VILLAGE */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                            <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            Location
                        </label>

                        <div
                            className={
                                loading
                                    ? "pointer-events-none opacity-60"
                                    : dropdownWrapperClass
                            }
                        >
                            <Controller
                                control={control}
                                name="village"
                                render={({ field }) => (
                                    <SearchableDropdown
                                        options={villages.map((v) => ({
                                            id: v.id ?? v.name,
                                            name: v.name,
                                        }))}
                                        value={field.value}
                                        onSelect={(opt) =>
                                            field.onChange(opt.name)
                                        }
                                        onChange={(val) => field.onChange(val)}
                                        className="w-full"
                                        placeholder="Select village"
                                    />
                                )}
                            />
                        </div>

                        {errors.village && (
                            <p className="text-xs text-red-500">
                                {errors.village.message}
                            </p>
                        )}
                    </div>
                    
                    {/* RECAPTCHA — MUST ALWAYS STAY MOUNTED */}
                    <div id="recaptcha-register" className="mt-4" />
                </form>
                </div>

                {/* Fixed Footer */}
                <div className="px-5 sm:px-6 md:px-8 pb-4 sm:pb-5 pt-3 sm:pt-4 border-t border-gray-100 bg-white">
                    {/* Phone Verification Note */}
                    {step !== "verified" && (
                        <div className="mb-2 flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            <svg className="w-4 h-4 text-amber-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                            <p className="text-xs text-amber-800">
                                Please verify your phone number before completing registration
                            </p>
                        </div>
                    )}

                    <div className="space-y-2.5 sm:space-y-3">
                        <button
                            type="button"
                            onClick={handleSubmit(handleRegister)}
                            disabled={loading || step !== "verified"}
                            className="w-full bg-gradient-to-r from-accent via-accent-dark to-primary hover:shadow-lg hover:shadow-accent/30 text-white font-semibold py-3 sm:py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transform active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    <span>Creating Account...</span>
                                </>
                            ) : (
                                <>
                                    <span>Complete Registration</span>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </>
                            )}
                        </button>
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
                title={t('profile.discardChangesTitle')}
                message={t('profile.discardChangesMessage')}
                confirmText={t('profile.discardChangesButton')}
                cancelText={t('profile.keepEditing')}
                variant={ConfirmDialogVariant.WARNING}
            />
        </div>
    );
}
