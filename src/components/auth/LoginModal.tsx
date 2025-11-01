import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import { useAuth } from '@hooks/useAuth';
import { FcGoogle } from 'react-icons/fc';
import { Phone, X } from 'lucide-react';
import styles from './LoginModal.module.scss';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type Step = 'choose' | 'phone' | 'otp';

const LoginModal = ({ isOpen, onClose, onSuccess }: LoginModalProps) => {
  const { t } = useTranslation();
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
          <X />
        </button>

        <div className={styles.content}>
          {step === 'choose' && (
            <>
              <h2 className={styles.title}>{t('auth.login.title')}</h2>
              <p className={styles.subtitle}>{t('auth.login.subtitle')}</p>

              <div className={styles.methods}>
                <button
                  className={styles.googleButton}
                  onClick={handleGoogleSignIn}
                  disabled={googleSignIn?.isPending}
                >
                  <FcGoogle className={styles.icon} />
                  <span>{t('auth.login.continueWithGoogle')}</span>
                </button>

                <div className={styles.divider}>
                  <span>{t('common.or')}</span>
                </div>

                <button
                  className={styles.phoneButton}
                  onClick={() => setStep('phone')}
                >
                  <Phone className={styles.icon} />
                  <span>{t('auth.login.continueWithPhone')}</span>
                </button>
              </div>
            </>
          )}

          {step === 'phone' && (
            <>
              <h2 className={styles.title}>{t('auth.login.phoneNumberTitle')}</h2>
              <p className={styles.subtitle}>{t('auth.login.phoneNumberSubtitle')}</p>

              <form onSubmit={handleSendOTP} className={styles.form}>
                <div className={styles.inputGroup}>
                  <span className={styles.prefix}>{t('auth.login.phonePrefix')}</span>
                  <input
                    type="tel"
                    placeholder={t('auth.login.phonePlaceholder')}
                    value={phoneNumber}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, ''); // Remove non-digits
                      if (value.length === 0 || /^[6-9]/.test(value)) {
                        setPhoneNumber(value);
                      }
                    }}
                    maxLength={10}
                    pattern="[6-9][0-9]{9}"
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
                  {sendOTP?.isPending ? t('auth.login.sending') : t('auth.login.sendOTP')}
                </button>

                <button
                  type="button"
                  className={styles.backButton}
                  onClick={() => setStep('choose')}
                >
                  {t('common.back')}
                </button>
              </form>
            </>
          )}

          {step === 'otp' && (
            <>
              <h2 className={styles.title}>{t('auth.login.verifyOTPTitle')}</h2>
              <p className={styles.subtitle}>
                {t('auth.login.verifyOTPSubtitle', { phoneNumber })}
              </p>

              <form onSubmit={handleVerifyOTP} className={styles.form}>
                <input
                  type="text"
                  placeholder={t('auth.login.otpPlaceholder')}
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
                  {verifyOTP?.isPending ? t('auth.login.verifying') : t('auth.login.verifyOTP')}
                </button>

                <button
                  type="button"
                  className={styles.backButton}
                  onClick={() => {
                    setStep('phone');
                    setOtp('');
                  }}
                >
                  {t('auth.login.changeNumber')}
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
