// src/components/auth/LoginModal.tsx
import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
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
  const { sendOTP, verifyOTP, setupRecaptcha, googleSignIn } = useAuth();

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
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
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
      GOOGLE SIGN-IN
  ----------------------------------------------------------- */
  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    try {
      setLoading(true);
      await googleSignIn.mutateAsync();
      onSuccess?.();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to sign in with Google");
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
      className={`fixed inset-0 z-[1002] flex items-center justify-center bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-sm transition-all duration-300 p-4 pb-20 md:pb-0 ${
        !isOpen && "hidden"
      }`}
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
                <span className="text-xl sm:text-2xl font-bold text-white">
                  H
                </span>
              </div>
            </div>

            {/* Login Description */}
            <p className="text-sm text-gray-500 pt-0.5">
              Sign In to continue to your account
            </p>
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

          {/* GOOGLE SIGN-IN BUTTON */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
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
            <span>Sign in with Google</span>
          </button>

          {/* DIVIDER */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 border-t border-gray-200"></div>
            <span className="text-xs text-gray-500 font-medium px-2">OR</span>
            <div className="flex-1 border-t border-gray-200"></div>
          </div>

          {/* FORM */}
          <form
            onSubmit={confirmationResult ? handleVerifyOTP : handleSendOTP}
            className="space-y-2.5 sm:space-y-3"
          >
            {/* PHONE INPUT */}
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
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                Phone Number<span className="text-red-500 ml-0.5">*</span>
              </label>

              <div className="relative">
                <div className="flex items-center rounded-xl border-2 border-gray-200 px-3 sm:px-4 py-2.5 sm:py-3 w-full transition-all duration-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 hover:border-gray-300">
                  <div className="flex items-center gap-2 pr-3 border-r border-gray-300">
                    <span className="text-gray-700 font-medium text-sm">
                      +91
                    </span>
                  </div>
                  
                  <input
                    inputMode="tel"
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, ""))
                    }
                    maxLength={10}
                    placeholder="Enter your mobile number"
                    className={`ml-3 w-full bg-transparent outline-none text-base text-gray-900 placeholder:text-gray-400 ${
                      phone.length === 10 && confirmationResult ? "pr-8" : ""
                    }`}
                    autoFocus
                    disabled={!!confirmationResult}
                  />

                  {/* Edit button inside input - shown when phone is filled and OTP sent */}
                  {phone.length === 10 && confirmationResult && (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmationResult(null);
                        setOtp("");
                        setErrorMsg(null);
                      }}
                      className="absolute right-3 text-primary hover:text-primary-dark transition-colors"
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
              </div>
            </div>

            {/* OTP INPUT */}
            {confirmationResult && (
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
                  placeholder="• • • • • •"
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  disabled={loading}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-center text-base tracking-[0.5em] font-semibold border-2 border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-200 hover:border-gray-300 bg-white"
                />
              </div>
            )}

            {/* ERROR */}
            {errorMsg && <div className="text-sm text-red-600">{errorMsg}</div>}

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
              className="w-full bg-gradient-to-r from-primary via-primary-dark to-primary-light hover:shadow-lg hover:shadow-primary/30 text-white font-semibold py-3 sm:py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transform active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {loading ? (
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
                  <span>
                    {confirmationResult ? "Verifying..." : "Sending..."}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {confirmationResult ? "Verify & Login" : "Send OTP"}
                  </span>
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
          </form>

          {/* REGISTER LINK */}
          <div className="mt-4 sm:mt-5">
            <div
              className={`text-center ${
                !!confirmationResult && "opacity-50 pointer-events-none"
              }`}
            >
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
      <div
        id="recaptcha-login"
        className="absolute -top-[9999px] -left-[9999px]"
      />
    </div>
  );
}
