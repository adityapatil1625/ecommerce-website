import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import styles from './FloatingActionButton.module.scss';

const FloatingActionButton = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) return null;

  const handleClick = () => {
    navigate('/create-post');
  };

  return (
    <button
      className={styles.fab}
      onClick={handleClick}
      aria-label="Create post"
      title="Create post"
    >
      <Plus size={28} />
    </button>
  );
};

export default FloatingActionButton;
