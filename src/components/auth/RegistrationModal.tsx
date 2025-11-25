// src/components/auth/RegistrationModal.tsx
import React, { useEffect, useState } from "react";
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
import {
    customCreateOrUpdateUser,
    userExistsPhoneOnly,
} from "@/services/firebase/users";
import SearchableDropdown from "@/components/common/SearchableDropdown";
import CustomSelectDropdown from "@/components/common/CustomSelectDropdown";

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

    const primary = "bg-[#1a73e8]";
    const primaryHover = "hover:bg-[#1669d6]";

    // Initialize reCAPTCHA once when modal opens
    useEffect(() => {
        if (isOpen) {
            try {
                const verifier = setupRecaptcha?.("recaptcha-register");
                setRecaptchaVerifier(verifier ?? null);
            } catch (err) {
                console.warn("Recaptcha init failed:", err);
            }
        }
    }, [isOpen, setupRecaptcha]);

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

    if (!isOpen) return null;

    // ---------------- STEP A — SEND OTP ----------------
    const onContinue = async (data: RegistrationFormValues) => {
        setLoading(true);
        try {
            if (!recaptchaVerifier) {
                toast.error("reCAPTCHA not ready. Try again.");
                return;
            }

            const phoneToSend = data.phoneNumber;

            // Check if user exists
            const exists = await userExistsPhoneOnly(phoneToSend);
            if (exists) {
                toast.error("User already exists with this phone number.");
                return;
            }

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
    const inputClass =
        "w-full h-12 px-4 border-2 border-gray-200 rounded-xl text-sm sm:text-base " +
        "focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 outline-none transition-all";

    const dropdownWrapperClass =
        "w-full h-12 border-2 border-gray-200 rounded-xl flex items-center px-4 bg-white " +
        "focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100 transition-all";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div
                className="bg-white w-full max-w-2xl rounded-2xl shadow-xl p-5 sm:p-8 relative"
                onClick={(e) => e.stopPropagation()}
            >
                {/* CLOSE BUTTON */}
                <button
                    onClick={onClose}
                    className="absolute right-4 top-4 text-gray-500 hover:text-gray-700"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* TITLE */}
                <h2 className="text-2xl font-semibold text-center text-gray-900">
                    Create Account
                </h2>
                <p className="text-sm text-gray-500 text-center mb-6">
                    Fill details and verify your phone to register
                </p>

                {/* FORM */}
                <form
                    onSubmit={
                        step === "form"
                            ? handleSubmit(onContinue)
                            : (e) => e.preventDefault()
                    }
                    className="space-y-4"
                >
                    {/* FULL NAME */}
                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-gray-700">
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
                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-gray-700">
                            Phone Number
                        </label>

                        <input
                            {...register("phoneNumber")}
                            disabled={step !== "form"}
                            maxLength={10}
                            placeholder="10-digit mobile number"
                            className={inputClass}
                        />

                        {errors.phoneNumber && (
                            <p className="text-xs text-red-500">
                                {errors.phoneNumber.message}
                            </p>
                        )}
                    </div>

                    {/* DOB + GENDER */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* DOB */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">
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
                            className={`space-y-1.5 ${
                                step !== "form"
                                    ? "pointer-events-none opacity-60"
                                    : ""
                            }`}
                        >
                            <label className="text-sm font-semibold text-gray-700">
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
                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-gray-700">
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
                    <div className="mt-2">
                        {/* STEP — FORM */}
                        {step === "form" && (
                            <div className="flex flex-col sm:flex-row gap-3">
                                <button
                                    type="button"
                                    onClick={()=>{
                                        onClose();
                                        openLoginModal?.();
                                    }}
                                    className="h-12 px-4 rounded-xl border border-gray-300 bg-white text-gray-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading || !isValid}
                                    className={`h-12 w-full rounded-xl text-white font-medium ${primary} ${primaryHover}
                  disabled:opacity-50 disabled:cursor-not-allowed`}
                                >
                                    {loading ? "Sending..." : "Continue"}
                                </button>
                            </div>
                        )}

                        {/* STEP — OTP */}
                        {step === "otp" && (
                            <div className="space-y-3">
                                <p className="text-sm text-gray-700">
                                    Enter the OTP sent to {watchedPhone}
                                </p>

                                <div className="flex flex-col sm:flex-row gap-3">
                                    <div className="space-y-2 w-full sm:w-60">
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
                                            placeholder="000000"
                                            className="
      h-12 w-full text-center text-lg tracking-widest
      border-2 border-gray-300 rounded-xl outline-none
      focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100
    "
                                        />
                                    </div>

                                    <button
                                        onClick={handleVerifyOtp}
                                        disabled={loading || otp.length !== 6}
                                        className={`h-12 px-4 rounded-xl text-white font-medium ${primary} ${primaryHover}
                    disabled:opacity-50`}
                                    >
                                        {loading
                                            ? "Verifying..."
                                            : "Verify OTP"}
                                    </button>

                                    <button
                                        onClick={() => {
                                            setStep("form");
                                            setConfirmationResult(null);
                                            setOtp("");
                                        }}
                                        className="h-12 px-4 rounded-xl border border-gray-300"
                                    >
                                        Back
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* STEP — VERIFIED */}
                        {step === "verified" && (
                            <div className="space-y-4">
                                <p className="text-sm text-green-600">
                                    Phone verified. Complete registration.
                                </p>

                                <div className="flex flex-col sm:flex-row gap-3">
                                    <button
                                        onClick={handleSubmit(handleRegister)}
                                        disabled={loading}
                                        className={`h-12 w-full rounded-xl text-white font-medium ${primary} ${primaryHover}`}
                                    >
                                        {loading
                                            ? "Registering..."
                                            : "Register"}
                                    </button>
                                </div>

                                <div className="text-center text-sm">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onClose();
                                            openLoginModal?.();
                                        }}
                                        className="text-[#1a73e8] font-medium hover:underline"
                                    >
                                        Already have an account? Login
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </form>

                {/* RECAPTCHA — MUST ALWAYS STAY MOUNTED */}
                <div id="recaptcha-register" className="mt-2" />
            </div>
        </div>
    );
}
