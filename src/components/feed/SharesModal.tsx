import { useState, useEffect } from 'react';
import { X, Send } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import { getAllSharers } from '@services/firebase/firestore';
import { SharePlatform } from '@/types/feed';
import { getPlatformLabel, getPlatformIcon, getPlatformIconWithColor } from '@utils/shareUtils';
import { getInitials } from '@/utils/getInitials';
import styles from './LikesModal.module.scss';

interface Sharer {
  uid: string;
  name: string;
  photoURL: string | null;
  platform: SharePlatform;
  createdAt: Timestamp;
}

interface SharesModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string;
}

const SharesModal = ({ isOpen, onClose, postId }: SharesModalProps) => {
  const [sharers, setSharers] = useState<Sharer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlatform, setSelectedPlatform] = useState<SharePlatform | 'all'>('all');
  const [avatarErrors, setAvatarErrors] = useState<Set<string>>(new Set());

  const platformTabs: Array<{ id: SharePlatform | 'all'; icon: React.ReactNode; label: string }> = [
    { id: 'all' as const, icon: null, label: 'All' },
    { id: SharePlatform.WHATSAPP, icon: getPlatformIcon(SharePlatform.WHATSAPP), label: getPlatformLabel(SharePlatform.WHATSAPP) },
    { id: SharePlatform.INSTAGRAM, icon: getPlatformIcon(SharePlatform.INSTAGRAM), label: getPlatformLabel(SharePlatform.INSTAGRAM) },
    { id: SharePlatform.FACEBOOK, icon: getPlatformIcon(SharePlatform.FACEBOOK), label: getPlatformLabel(SharePlatform.FACEBOOK) },
    { id: SharePlatform.COPY, icon: getPlatformIcon(SharePlatform.COPY), label: getPlatformLabel(SharePlatform.COPY) },
  ];

  useEffect(() => {
    if (isOpen && postId) {
      setSharers([]);
      setLoading(true);
      fetchSharers(selectedPlatform);
    }
  }, [isOpen, postId, selectedPlatform]);

  const fetchSharers = async (platform: SharePlatform | 'all') => {
    try {
      const data = await getAllSharers(postId, platform);
      setSharers(data);
    } catch (error) {
      console.error('Error fetching sharers:', error);
    } finally {
      setLoading(false);
    }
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
          <h3 className={styles.title}>Shares</h3>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={24} />
          </button>
        </div>

        {/* Platform Tabs */}
        <div className="flex gap-2 px-4 pb-3 border-b border-gray-200 overflow-x-auto scrollbar-hide justify-center">
          {platformTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedPlatform(tab.id)}
              className="flex flex-col items-center gap-1.5 p-2 rounded-lg transition-all active:scale-95"
            >
              {tab.icon ? (
                <div className={`w-11 h-11 rounded-lg border-2 flex items-center justify-center flex-shrink-0 bg-white transition-all duration-300 ${
                  selectedPlatform === tab.id
                    ? 'bg-gradient-to-br from-blue-900 to-blue-600 text-white border-blue-900 shadow-lg'
                    : 'border-gray-300 text-blue-900 hover:bg-gradient-to-br hover:from-blue-900 hover:to-blue-600 hover:text-white hover:border-blue-900 hover:-translate-y-1 hover:scale-105 hover:shadow-lg'
                }`}>
                  {tab.icon}
                </div>
              ) : (
                <div className={`w-11 h-11 rounded-lg border-2 flex items-center justify-center flex-shrink-0 text-xs font-semibold transition-all duration-300 ${
                  selectedPlatform === tab.id
                    ? 'bg-gradient-to-br from-blue-900 to-blue-600 text-white border-blue-900 shadow-lg'
                    : 'border-gray-300 text-blue-900 bg-white hover:bg-gradient-to-br hover:from-blue-900 hover:to-blue-600 hover:text-white hover:border-blue-900 hover:-translate-y-1 hover:scale-105 hover:shadow-lg'
                }`}>
                  All
                </div>
              )}
              <span className="text-[10px] font-medium text-gray-800 text-center leading-tight whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          ))}
        </div>

        {/* Content - max height with scroll */}
        <div className={`${styles.content} max-h-[268px] overflow-y-auto`}>
          {loading ? (
            <div className={styles.loading}>
              <div className={styles.spinner} />
              <p>Loading...</p>
            </div>
          ) : sharers.length === 0 ? (
            <div className={styles.empty}>
              <Send size={48} />
              <p>No shares yet</p>
            </div>
          ) : (
            <div className={styles.likersList}>
              {sharers.map((sharer) => (
                <div key={`${sharer.uid}-${sharer.createdAt}`} className={styles.likerItem}>
                  <div className={styles.avatarWrapper}>
                    <div className={styles.avatar}>
                      {sharer.photoURL && !avatarErrors.has(sharer.uid) ? (
                        <img
                          src={sharer.photoURL}
                          alt={sharer.name}
                          onError={() => setAvatarErrors(prev => new Set(prev).add(sharer.uid))}
                        />
                      ) : (
                        <div className={styles.avatarPlaceholder}>
                          {getInitials(sharer.name)}
                        </div>
                      )}
                    </div>
                    <div className={styles.likeIconBadge}>
                      {getPlatformIconWithColor(sharer.platform)}
                    </div>
                  </div>
                  <span className={styles.name}>{sharer.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default SharesModal;
