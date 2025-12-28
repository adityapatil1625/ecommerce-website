// src/components/auth/LoginModal.tsx
import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { useAuth } from "@hooks/useAuth";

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

  /* Disable body scroll when modal is open */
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

  /* ----------------------------------------------------------
      STEP 1 — Send OTP (existence check happens after verification)
  ----------------------------------------------------------- */
  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanPhone = phone.replace(/\D/g, "");

    if (cleanPhone.length !== 10) {
      setErrorMsg("Enter a valid 10-digit phone number");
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
      className={`fixed inset-0 z-[1002] flex items-center justify-center bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-sm transition-all duration-300 p-4 pb-20 md:pb-0 ${!isOpen && "hidden"}`}
      aria-modal="true"
      role="dialog"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl transform transition-all duration-300 hover:shadow-[0_20px_60px_-15px_rgba(30,58,138,0.3)] max-h-[75vh] md:max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          aria-label="Close"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200 hover:text-gray-700 transition-all duration-200 z-10"
          onClick={onClose}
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

            {/* Login Description */}
            <p className="text-sm text-gray-500 pt-0.5">
              Sign In to continue to your account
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
          onSubmit={
            confirmationResult ? handleVerifyOTP : handleSendOTP
          }
          className="space-y-2.5 sm:space-y-3"
        >
          {/* PHONE INPUT */}
          <div>
            <div className="relative">
              <div className="flex items-center rounded-xl border-2 border-gray-200 px-3 sm:px-4 py-2.5 sm:py-3 w-full transition-all duration-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 hover:border-gray-300">
                <div className="flex items-center gap-2 pr-3 border-r border-gray-300">
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span className="text-gray-700 font-medium text-sm">+91</span>
                </div>

                <input
                  inputMode="tel"
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, ""))
                  }
                  maxLength={10}
                  placeholder="Enter your mobile number"
                  className="ml-3 w-full bg-transparent outline-none text-base text-gray-900 placeholder:text-gray-400"
                  autoFocus
                  disabled={!!confirmationResult}
                />
              </div>
            </div>
          </div>

          {/* OTP INPUT */}
          {confirmationResult && (
            <div className="space-y-3 bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-xl border border-green-200">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-green-700">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <p className="text-sm font-medium">
                    OTP sent to +91 {phone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmationResult(null);
                    setOtp("");
                    setErrorMsg(null);
                  }}
                  className="text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
                >
                  Edit
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-700">
                  Enter 6-digit OTP
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  placeholder="• • • • • •"
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-center text-base tracking-[0.5em] font-semibold border-2 border-gray-300 rounded-xl outline-none focus:border-primary focus:ring-4 focus:ring-primary/20 transition-all duration-200 bg-white"
                />
              </div>
            </div>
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
            className="w-full bg-gradient-to-r from-primary via-primary-dark to-primary-light hover:shadow-lg hover:shadow-primary/30 text-white font-semibold py-3 sm:py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transform active:scale-[0.98] flex items-center justify-center gap-2">
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{confirmationResult ? "Verifying..." : "Sending..."}</span>
              </>
            ) : (
              <>
                <span>{confirmationResult ? "Verify & Login" : "Send OTP"}</span>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </>
            )}
          </button>
        </form>

        {/* GOOGLE + REGISTER */}
        <div className="mt-4 sm:mt-5 space-y-2.5 sm:space-y-3">
            <div className={`flex items-center gap-4 ${!!confirmationResult && 'opacity-50 pointer-events-none'}`}>
              <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent flex-1" />
              <div className="text-sm font-medium text-gray-400 uppercase tracking-wider">or</div>
              <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent flex-1" />
            </div>

            <button
              onClick={async () => {
                try {
                  await googleSignIn.mutateAsync();
                  onSuccess?.();
                  onClose();
                } catch { }
              }}
              className="w-full rounded-xl border-2 border-gray-200 py-2.5 sm:py-3 flex items-center justify-center gap-3 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed group"
              disabled={!!confirmationResult}
            >
              <FcGoogle className="w-6 h-6" />
              <span className="text-sm text-gray-700 font-semibold group-hover:text-gray-900">
                Continue with Google
              </span>
            </button>

            <div className={`text-center pt-1 ${!!confirmationResult && 'opacity-50 pointer-events-none'}`}>
              <p className="text-sm text-gray-600">
                Don't have an account?{" "}
                <button
                  type="button"
                  className="text-primary font-semibold hover:text-primary-light hover:underline transition-colors duration-200"
                  onClick={() => {
                    onClose();
                    openRegistrationModal?.();
                  }}
                  disabled={!!confirmationResult}
                >
                  Sign up now
                </button>
              </p>
            </div>
        </div>
        </div>
      </div>

      {/* GLOBAL RECAPTCHA CONTAINER */}
      <div id="recaptcha-login" className="absolute -top-[9999px] -left-[9999px]" />
    </div>
  );
}
