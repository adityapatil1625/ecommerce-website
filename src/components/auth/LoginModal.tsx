// src/components/auth/LoginModal.tsx
import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { useAuth } from "@hooks/useAuth";
import toast from "react-hot-toast";
import { userExistsPhoneOnly } from "@/services/firebase/users";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  openRegistrationModal?: () => void;
}

export default function LoginModal({
  isOpen,
  onClose,
  onSuccess,
  openRegistrationModal,
}: LoginModalProps) {
  const { googleSignIn, sendOTP, verifyOTP, setupRecaptcha } = useAuth();

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [confirmationResult, setConfirmationResult] = useState<any | null>(
    null
  );
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  /* ------------------------------------------------------------------
      FIXED: ReCAPTCHA must initialize ONCE globally.
      This prevents "client element removed" forever.
  ------------------------------------------------------------------ */
  useEffect(() => {
    if (!recaptchaVerifier) {
      try {
        const verifier = setupRecaptcha?.("recaptcha-login");
        setRecaptchaVerifier(verifier ?? null);
      } catch (err) {
        console.warn("Recaptcha init error:", err);
      }
    }
  }, [setupRecaptcha, recaptchaVerifier]);

  /* Reset modal when closed */
  useEffect(() => {
    if (!isOpen) {
      setPhone("");
      setOtp("");
      setConfirmationResult(null);
      setErrorMsg(null);
      setLoading(false);
    }
  }, [isOpen]);

  const primary = "bg-[#1a73e8]";
  const primaryHover = "hover:bg-[#1669d6]";

  /* ----------------------------------------------------------
      STEP 1 — Check userExists → Then send OTP
  ----------------------------------------------------------- */
  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanPhone = phone.replace(/\D/g, "");

    if (cleanPhone.length !== 10) {
      setErrorMsg("Enter a valid 10-digit phone number");
      return;
    }

    // Check if user exists
    const exists = await userExistsPhoneOnly(cleanPhone);
    if (!exists) {
      toast.error("User does not exist. Please register first.");
      return;
    }

    if (!recaptchaVerifier) {
      setErrorMsg("reCAPTCHA not ready. Try again.");
      return;
    }

    try {
      setLoading(true);

      const result = await sendOTP.mutateAsync({
        phoneNumber: cleanPhone,
        recaptchaVerifier,
      });

      setConfirmationResult(result);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };
  

  /* ----------------------------------------------------------
      STEP 2 — Verify OTP
  ----------------------------------------------------------- */
  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!confirmationResult) {
      setErrorMsg("No OTP request found.");
      return;
    }

    if (otp.length !== 6) {
      setErrorMsg("Enter the 6-digit OTP");
      return;
    }

    try {
      setLoading(true);

      await verifyOTP.mutateAsync({ confirmationResult, otp });

      onSuccess?.();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 ${!isOpen && "hidden"}`}
      aria-modal="true"
      role="dialog"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md mx-4 bg-white rounded-2xl shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          aria-label="Close"
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
          onClick={onClose}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-900">Login</h2>
          <p className="mt-1 text-sm text-gray-500">
            Continue to your account
          </p>
        </div>

        {/* FORM */}
        <form
          onSubmit={
            confirmationResult ? handleVerifyOTP : handleSendOTP
          }
          className="space-y-4"
        >
          {/* PHONE INPUT */}
          <>
            <label className="block text-sm font-medium text-gray-700">
              Phone Number
            </label>

            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-lg border border-gray-300 px-3 py-2 w-full focus-within:border-[#1a73e8]">
                <span className="text-gray-600 text-sm">+91</span>

                <input
                  inputMode="tel"
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, ""))
                  }
                  maxLength={10}
                  placeholder="Enter phone number"
                  className="ml-3 w-full bg-transparent outline-none text-sm text-gray-900"
                  autoFocus
                  disabled={!!confirmationResult}
                />
              </div>
            </div>
          </>

          {/* OTP INPUT */}
          {confirmationResult && (
            <>
              <p className="text-sm text-green-600 font-medium mb-2">
                OTP sent to +91 {phone}
              </p>

              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Enter OTP
              </label>

              <div className="w-full flex items-center justify-between gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  placeholder="000000"
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  className="
          h-12 w-full text-center text-lg tracking-widest 
          border-2 border-gray-300 rounded-xl outline-none 
          focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100
        "
                />
              </div>
            </>
          )}


          {/* ERROR */}
          {errorMsg && (
            <div className="text-sm text-red-600">{errorMsg}</div>
          )}

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={
              loading ||
              (!confirmationResult &&
                (phone.replace(/\D/g, "").length !== 10 ||
                  !recaptchaVerifier)) ||
              (confirmationResult && otp.length !== 6)
            }
            className={`w-full rounded-lg py-2 text-white font-medium ${primary} ${primaryHover} transition disabled:opacity-60 disabled:cursor-not-allowed`}
          >
            {loading
              ? confirmationResult
                ? "Verifying..."
                : "Sending..."
              : confirmationResult
                ? "Login"
                : "Send OTP"}
          </button>
        </form>

        {/* GOOGLE + REGISTER */}
        <div className="mt-4 space-y-4">
            <div className={`flex items-center gap-3 ${!!confirmationResult && 'opacity-50'}`}>
              <div className="h-px bg-gray-300 flex-1" />
              <div className="text-sm text-gray-500">or</div>
              <div className="h-px bg-gray-300 flex-1" />
            </div>

            <button
              onClick={async () => {
                try {
                  await googleSignIn.mutateAsync();
                  onSuccess?.();
                  onClose();
                } catch { }
              }}
              className="w-full rounded-lg border border-gray-300 py-2 flex items-center justify-center gap-3 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={!!confirmationResult}
            >
              <FcGoogle className="w-5 h-5" />
              <span className="text-sm text-gray-700 font-medium">
                Continue with Google
              </span>
            </button>

            <p className={`text-center text-sm text-gray-600 ${!!confirmationResult && 'opacity-50'}`}>
              New user?{" "}
              <button
                type="button"
                className="text-[#1a73e8] font-medium hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => {
                  onClose();
                  openRegistrationModal?.();
                }}
                disabled={!!confirmationResult}
              >
                Create an account
              </button>
            </p>
        </div>
      </div>

      {/* GLOBAL RECAPTCHA CONTAINER */}
      <div id="recaptcha-login" className="absolute -top-[9999px] -left-[9999px]" />
    </div>
  );
}
