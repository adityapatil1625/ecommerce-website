import { useState, useEffect } from 'react';
import { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import { useAuth } from '@hooks/useAuth';
import { FcGoogle } from 'react-icons/fc';
import { HiOutlinePhone, HiOutlineX } from 'react-icons/hi';
import styles from './LoginModal.module.scss';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type Step = 'choose' | 'phone' | 'otp';

const LoginModal = ({ isOpen, onClose, onSuccess }: LoginModalProps) => {
  const { googleSignIn, sendOTP, verifyOTP, setupRecaptcha } = useAuth();
  const [step, setStep] = useState<Step>('choose');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (isOpen && !recaptchaVerifier) {
      // Setup reCAPTCHA when modal opens
      try {
        const verifier = setupRecaptcha('recaptcha-container');
        setRecaptchaVerifier(verifier);
      } catch (error) {
        console.error('Failed to setup reCAPTCHA:', error);
        // In production, you should show an error to the user
      }
    }
  }, [isOpen, recaptchaVerifier, setupRecaptcha]);

  useEffect(() => {
    // Reset state when modal closes
    if (!isOpen) {
      setStep('choose');
      setPhoneNumber('');
      setOtp('');
      setConfirmationResult(null);
    }
  }, [isOpen]);

  const handleGoogleSignIn = async () => {
    try {
      await googleSignIn.mutateAsync();
      onSuccess?.();
      onClose();
    } catch (error) {
      // Error handled by mutation
    }
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!recaptchaVerifier) {
      console.error('RecaptchaVerifier not initialized');
      return;
    }

    try {
      const result = await sendOTP.mutateAsync({ phoneNumber, recaptchaVerifier });
      setConfirmationResult(result);
      setStep('otp');
    } catch (error) {
      // Error handled by mutation
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!confirmationResult) return;

    try {
      await verifyOTP.mutateAsync({ confirmationResult, otp });
      onSuccess?.();
      onClose();
    } catch (error) {
      // Error handled by mutation
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeButton} onClick={onClose}>
          <HiOutlineX />
        </button>

        <div className={styles.content}>
          {step === 'choose' && (
            <>
              <h2 className={styles.title}>Welcome to Humnabad</h2>
              <p className={styles.subtitle}>Sign in to continue</p>

              <div className={styles.methods}>
                <button
                  className={styles.googleButton}
                  onClick={handleGoogleSignIn}
                  disabled={googleSignIn?.isPending}
                >
                  <FcGoogle className={styles.icon} />
                  <span>Continue with Google</span>
                </button>

                <div className={styles.divider}>
                  <span>or</span>
                </div>

                <button
                  className={styles.phoneButton}
                  onClick={() => setStep('phone')}
                >
                  <HiOutlinePhone className={styles.icon} />
                  <span>Continue with Phone</span>
                </button>
              </div>
            </>
          )}

          {step === 'phone' && (
            <>
              <h2 className={styles.title}>Phone Number</h2>
              <p className={styles.subtitle}>We'll send you a verification code</p>

              <form onSubmit={handleSendOTP} className={styles.form}>
                <div className={styles.inputGroup}>
                  <span className={styles.prefix}>+91</span>
                  <input
                    type="tel"
                    placeholder="Enter phone number"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    required
                    className={styles.input}
                    autoFocus
                  />
                </div>

                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={sendOTP?.isPending || phoneNumber.length !== 10}
                >
                  {sendOTP?.isPending ? 'Sending...' : 'Send OTP'}
                </button>

                <button
                  type="button"
                  className={styles.backButton}
                  onClick={() => setStep('choose')}
                >
                  Back
                </button>
              </form>
            </>
          )}

          {step === 'otp' && (
            <>
              <h2 className={styles.title}>Verify OTP</h2>
              <p className={styles.subtitle}>
                Enter the code sent to +91{phoneNumber}
              </p>

              <form onSubmit={handleVerifyOTP} className={styles.form}>
                <input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  maxLength={6}
                  pattern="[0-9]{6}"
                  required
                  className={styles.otpInput}
                  autoFocus
                />

                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={verifyOTP?.isPending || otp.length !== 6}
                >
                  {verifyOTP?.isPending ? 'Verifying...' : 'Verify OTP'}
                </button>

                <button
                  type="button"
                  className={styles.backButton}
                  onClick={() => {
                    setStep('phone');
                    setOtp('');
                  }}
                >
                  Change Number
                </button>
              </form>
            </>
          )}
        </div>

        {/* Invisible reCAPTCHA container */}
        <div id="recaptcha-container"></div>
      </div>
    </div>
  );
};

export default LoginModal;
