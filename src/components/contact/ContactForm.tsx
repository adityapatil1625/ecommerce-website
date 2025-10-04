import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ContactForm as ContactFormData } from '@/types';
import Button from '@components/common/Button';
import styles from './ContactForm.module.scss';

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

const ContactForm = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<ContactFormData>({
    name: '',
    email: '',
    phone: '',
    message: '',
    requestType: 'general',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    // Email validation (optional, but validate format if provided)
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Phone validation (optional, but validate format if provided)
    if (formData.phone && !/^[\d\s\-+()]{10,}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    // Message validation
    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Message must be at least 10 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      // For MVP, just log the data
      console.log('Contact Form Submission:', formData);

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      setSubmitStatus('success');
      // Reset form
      setFormData({
        name: '',
        email: '',
        phone: '',
        message: '',
        requestType: 'general',
      });
      setErrors({});
    } catch (error) {
      console.error('Form submission error:', error);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      {/* Name Field */}
      <div className={styles.formGroup}>
        <label htmlFor="name" className={styles.label}>
          {t('contact.form.name')} <span className={styles.required}>*</span>
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder={t('contact.form.namePlaceholder')}
          className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
          disabled={isSubmitting}
        />
        {errors.name && <span className={styles.errorText}>{errors.name}</span>}
      </div>

      {/* Email Field */}
      <div className={styles.formGroup}>
        <label htmlFor="email" className={styles.label}>
          {t('contact.form.email')}
        </label>
        <input
          type="email"
          id="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder={t('contact.form.emailPlaceholder')}
          className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
          disabled={isSubmitting}
        />
        {errors.email && <span className={styles.errorText}>{errors.email}</span>}
      </div>

      {/* Phone Field */}
      <div className={styles.formGroup}>
        <label htmlFor="phone" className={styles.label}>
          {t('contact.form.phone')}
        </label>
        <input
          type="tel"
          id="phone"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          placeholder={t('contact.form.phonePlaceholder')}
          className={`${styles.input} ${errors.phone ? styles.inputError : ''}`}
          disabled={isSubmitting}
        />
        {errors.phone && <span className={styles.errorText}>{errors.phone}</span>}
      </div>

      {/* Request Type Field */}
      <div className={styles.formGroup}>
        <label htmlFor="requestType" className={styles.label}>
          {t('contact.form.requestType')} <span className={styles.required}>*</span>
        </label>
        <select
          id="requestType"
          name="requestType"
          value={formData.requestType}
          onChange={handleChange}
          className={styles.select}
          disabled={isSubmitting}
        >
          <option value="event">{t('contact.form.requestTypes.event')}</option>
          <option value="campaign">{t('contact.form.requestTypes.campaign')}</option>
          <option value="advertisement">{t('contact.form.requestTypes.advertisement')}</option>
          <option value="general">{t('contact.form.requestTypes.general')}</option>
          <option value="other">{t('contact.form.requestTypes.other')}</option>
        </select>
      </div>

      {/* Message Field */}
      <div className={styles.formGroup}>
        <label htmlFor="message" className={styles.label}>
          {t('contact.form.message')} <span className={styles.required}>*</span>
        </label>
        <textarea
          id="message"
          name="message"
          value={formData.message}
          onChange={handleChange}
          placeholder={t('contact.form.messagePlaceholder')}
          rows={6}
          className={`${styles.textarea} ${errors.message ? styles.inputError : ''}`}
          disabled={isSubmitting}
        />
        {errors.message && <span className={styles.errorText}>{errors.message}</span>}
      </div>

      {/* Submit Button */}
      <div className={styles.submitWrapper}>
        <Button
          type="submit"
          variant="primary"
          disabled={isSubmitting}
          className={styles.submitButton}
        >
          {isSubmitting ? t('contact.form.submitting') : t('contact.form.submit')}
        </Button>
      </div>

      {/* Status Messages */}
      {submitStatus === 'success' && (
        <div className={styles.successMessage}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M16.667 5L7.5 14.167 3.333 10"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{t('contact.form.success')}</span>
        </div>
      )}

      {submitStatus === 'error' && (
        <div className={styles.errorMessage}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM10 6v4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="10" cy="14" r="0.5" fill="currentColor" />
          </svg>
          <span>{t('contact.form.error')}</span>
        </div>
      )}
    </form>
  );
};

export default ContactForm;
