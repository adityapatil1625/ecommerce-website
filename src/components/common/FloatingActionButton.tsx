import { Plus } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@hooks/useAuth';
import styles from './FloatingActionButton.module.scss';

const FloatingActionButton = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  // Hide on admin routes
  if (!isAuthenticated || location.pathname.startsWith('/admin')) return null;

  const handleClick = () => {
    navigate('/create-post');
  };

  return (
    <button
      className={styles.fab}
      onClick={handleClick}
      aria-label={t('nav.createPost')}
      title={t('nav.createPost')}
    >
      <Plus size={28} />
    </button>
  );
};

export default FloatingActionButton;
