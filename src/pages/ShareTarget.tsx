import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Share2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import styles from './ShareTarget.module.scss';

/**
 * Share Target Page
 * Handles content shared TO this app from other apps via Web Share Target API
 */
const ShareTarget = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [, setSharedContent] = useState<{
    title?: string;
    text?: string;
    url?: string;
    files?: File[];
  }>({});

  useEffect(() => {
    const handleSharedContent = async () => {
      try {
        // Get shared data from URL params (POST request)
        const formData = await fetch(window.location.href, {
          method: 'POST',
        }).then((res) => res.formData());

        const title = formData.get('title')?.toString();
        const text = formData.get('text')?.toString();
        const url = formData.get('url')?.toString();
        const files = formData.getAll('media') as File[];

        setSharedContent({ title, text, url, files });

        // Navigate to create post with shared content
        navigate('/create-post', {
          state: {
            sharedTitle: title,
            sharedText: text,
            sharedUrl: url,
            sharedFiles: files,
          },
        });
      } catch (error) {
        console.error('Failed to process shared content:', error);
        // Fallback: just navigate to create post
        navigate('/create-post');
      }
    };

    // Only process if it's a POST request
    if (window.location.search.includes('share')) {
      handleSharedContent();
    } else {
      // Direct navigation, redirect to home
      navigate('/');
    }
  }, [navigate]);

  return (
    <div className={styles.shareTarget}>
      <div className={styles.loading}>
        <Share2 className={styles.icon} />
        <h2>{t('share.processing')}</h2>
        <p>{t('share.pleaseWait')}</p>
      </div>
    </div>
  );
};

export default ShareTarget;
