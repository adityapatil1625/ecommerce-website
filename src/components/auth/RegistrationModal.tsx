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
        formState: { errors, isValid },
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
    const [showExitConfirm, setShowExitConfirm] = useState(false);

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

    // Reset on close
    useEffect(() => {
        if (!isOpen) {
            reset();
            setStep("form");
            setConfirmationResult(null);
            setOtp("");
            setLoading(false);
        }
    }, [isOpen, reset]);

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
    const onContinue = async (data: RegistrationFormValues) => {
        if (!recaptchaVerifier) {
            toast.error("Please wait, reCAPTCHA is loading...");
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const phoneToSend = data.phoneNumber;

            const result = await sendOTP.mutateAsync({
                phoneNumber: phoneToSend,
                recaptchaVerifier,
            });

            setConfirmationResult(result);
            setStep("otp");
            toast.success(`OTP sent to ${phoneToSend}`);
        } catch (err: any) {
            toast.error(err?.message || "Failed to send OTP");
        } finally {
            setLoading(false);
        }
    };

    // ---------------- STEP B — VERIFY OTP ----------------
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
            await verifyOTP.mutateAsync({ confirmationResult, otp });
            setStep("verified");
        } catch (err: any) {
            toast.error(err?.message || "OTP verification failed");
        } finally {
            setLoading(false);
        }
    };

    // ---------------- STEP C — CREATE USER IN FIRESTORE ----------------
    const handleRegister = async (data: RegistrationFormValues) => {
        setLoading(true);

        try {
            const currentUser = auth.currentUser;
            if (!currentUser) {
                toast.error("Auth expired. Login again.");
                return;
            }

            await customCreateOrUpdateUser({
                uid: currentUser.uid,
                fullName: data.fullName,
                phoneNumber: data.phoneNumber,
                gender: data.gender,
                dateOfBirth: new Date(data.dateOfBirth),
                village: data.village,
            });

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
                className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl relative transform transition-all duration-300 hover:shadow-[0_20px_60px_-15px_rgba(30,58,138,0.3)] max-h-[75vh] flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* CLOSE BUTTON */}
                <button
                    onClick={handleCloseClick}
                    className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200 hover:text-gray-700 transition-all duration-200 z-10"
                >
                    <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                {/* Fixed Header */}
                <div className="px-4 sm:px-6 md:px-8 pt-5 sm:pt-6 md:pt-8 pb-4 border-b border-gray-100">
                    <div className="text-center">
                        <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-900 to-blue-600 bg-clip-text text-transparent font-heading mb-2">Humnabad.in</h2>
                        <p className="text-sm sm:text-base font-semibold text-gray-700">Create Account</p>
                        <p className="mt-1 text-xs sm:text-sm text-gray-500">
                            Join our community • Fill details and verify your phone
                        </p>
                    </div>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 py-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <style>{`
                        .flex-1.overflow-y-auto::-webkit-scrollbar {
                            display: none;
                        }
                    `}</style>

                {/* FORM */}
                <form
                    id="registration-form"
                    onSubmit={
                        step === "form"
                            ? handleSubmit(onContinue)
                            : (e) => e.preventDefault()
                    }
                    className="space-y-3 sm:space-y-4"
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
                            disabled={step !== "form"}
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

                        <div className="relative">
                            <div className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 sm:gap-2 pr-2 sm:pr-3 border-r border-gray-300">
                                <span className="text-gray-700 font-medium text-xs sm:text-sm">+91</span>
                            </div>
                            <input
                                {...register("phoneNumber")}
                                disabled={step !== "form"}
                                maxLength={10}
                                placeholder="Enter 10-digit mobile number"
                                className={`${inputClass} pl-16 sm:pl-20`}
                            />
                        </div>

                        {errors.phoneNumber && (
                            <p className="text-xs text-red-500">
                                {errors.phoneNumber.message}
                            </p>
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
                                disabled={step !== "form"}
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
                                step !== "form"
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
                                step !== "form"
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

                    {/* ACTIONS */}
                    <div className="mt-5 sm:mt-6">
                        {/* STEP — OTP */}
                        {step === "otp" && (
                            <div className="space-y-4 bg-gradient-to-br from-blue-50 to-indigo-50 p-4 sm:p-5 rounded-xl sm:rounded-2xl border-2 border-blue-200">
                                <div className="flex items-center gap-2 text-primary">
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                                        <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                                    </svg>
                                    <p className="text-sm font-semibold">
                                        OTP sent to +91 {watchedPhone}
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Enter 6-digit OTP
                                        </label>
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
                                            placeholder="• • • • • •"
                                            className="h-12 sm:h-14 w-full text-center text-xl sm:text-2xl tracking-[0.5em] font-semibold border-2 border-gray-300 rounded-xl outline-none focus:border-primary focus:ring-4 focus:ring-primary/20 transition-all duration-200 bg-white"
                                        />
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <button
                                            onClick={handleVerifyOtp}
                                            disabled={loading || otp.length !== 6}
                                            className="flex-1 bg-gradient-to-r from-primary to-primary-light hover:shadow-lg hover:shadow-primary/30 text-white font-semibold py-2.5 sm:py-3 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                        >
                                            {loading ? (
                                                <>
                                                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                    </svg>
                                                    <span>Verifying...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span>Verify OTP</span>
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                </>
                                            )}
                                        </button>

                                        <button
                                            onClick={() => {
                                                setStep("form");
                                                setConfirmationResult(null);
                                                setOtp("");
                                            }}
                                            className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl border-2 border-gray-300 bg-white hover:bg-gray-50 font-medium text-gray-700 transition-all duration-200"
                                        >
                                            Back
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* STEP — VERIFIED */}
                        {step === "verified" && (
                            <div className="space-y-4">
                                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 sm:p-5 rounded-xl sm:rounded-2xl border-2 border-green-300">
                                    <div className="flex items-center gap-3 text-green-700">
                                        <div className="flex-shrink-0 w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                                            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold">
                                                Phone Verified Successfully!
                                            </p>
                                            <p className="text-xs text-green-600 mt-0.5">
                                                Complete your registration to get started
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={handleSubmit(handleRegister)}
                                    disabled={loading}
                                    className="w-full bg-gradient-to-r from-accent via-accent-dark to-primary hover:shadow-lg hover:shadow-accent/30 text-white font-semibold py-3 sm:py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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
                        )}
                    </div>
                    
                    {/* RECAPTCHA — MUST ALWAYS STAY MOUNTED */}
                    <div id="recaptcha-register" className="mt-4" />
                </form>
                </div>

                {/* Fixed Footer */}
                <div className="px-4 sm:px-6 md:px-8 pb-5 sm:pb-6 md:pb-8 pt-4 border-t border-gray-100 bg-white">
                    {step === "form" && (
                        <div className="space-y-3">
                            <button
                                type="submit"
                                form="registration-form"
                                disabled={loading || !isValid}
                                className="w-full bg-gradient-to-r from-primary via-primary-dark to-primary-light hover:shadow-lg hover:shadow-primary/30 text-white font-semibold py-3 sm:py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transform active:scale-[0.98] flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <>
                                        <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        <span>Sending OTP...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Continue</span>
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                        </svg>
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                    <p className="text-center text-xs sm:text-sm text-gray-500 mt-3">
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
