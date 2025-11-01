import { useState, useEffect } from 'react';
import { X, Heart } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import { getAllLikers } from '@services/firebase/firestore';
import { getInitials } from '@/utils/getInitials';
import styles from './LikesModal.module.scss';

interface Liker {
  uid: string;
  name: string;
  photoURL: string | null;
  likedAt: Timestamp;
}

interface LikesModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string;
  totalLikes: number;
}

const LikesModal = ({ isOpen, onClose, postId, totalLikes }: LikesModalProps) => {
  const [likers, setLikers] = useState<Liker[]>([]);
  const [loading, setLoading] = useState(true);
  const [avatarErrors, setAvatarErrors] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isOpen && postId) {
      setLikers([]); // Reset likers
      setLoading(true);
      fetchLikers();
    }
  }, [isOpen, postId]);

  const fetchLikers = async () => {
    try {
      const data = await getAllLikers(postId);
      setLikers(data);
    } catch (error) {
      console.error('Error fetching likers:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate content height based on state
  const getContentHeight = () => {
    if (loading) {
      // Show loading state height based on expected count
      const expectedCount = totalLikes || 1;
      return Math.min(expectedCount * 76 + 40, 500);
    }
    if (likers.length === 0) {
      return 200; // Empty state height
    }
    return Math.min(likers.length * 76 + 40, 500);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className={styles.backdrop} onClick={onClose} />

      {/* Modal */}
      <div className={styles.modal}>
        {/* Header */}
        <div className={styles.header}>
          <h3 className={styles.title}>Likes</h3>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.content} style={{ height: `${getContentHeight()}px` }}>
          {loading ? (
            <div className={styles.loading}>
              <div className={styles.spinner} />
              <p>Loading...</p>
            </div>
          ) : likers.length === 0 ? (
            <div className={styles.empty}>
              <Heart size={48} />
              <p>No likes yet</p>
            </div>
          ) : (
            <div className={styles.likersList}>
              {likers.map((liker) => (
                <div key={liker.uid} className={styles.likerItem}>
                  <div className={styles.avatarWrapper}>
                    <div className={styles.avatar}>
                      {liker.photoURL && !avatarErrors.has(liker.uid) ? (
                        <img
                          src={liker.photoURL}
                          alt={liker.name}
                          onError={() => setAvatarErrors(prev => new Set(prev).add(liker.uid))}
                        />
                      ) : (
                        <div className={styles.avatarPlaceholder}>
                          {getInitials(liker.name)}
                        </div>
                      )}
                    </div>
                    <div className={styles.likeIconBadge}>
                      <Heart size={14} fill="currentColor" />
                    </div>
                  </div>
                  <span className={styles.name}>{liker.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default LikesModal;
