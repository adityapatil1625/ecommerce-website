import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { SharePlatform } from '@/types/feed';
import { getPlatformLabel, getPlatformIcon } from '@utils/shareUtils';

interface SharePopupProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string;
  shareUrl: string;
  onShare: (platform: SharePlatform) => void;
}

interface ShareOption {
  platform: SharePlatform;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

const SharePopup = ({ isOpen, onClose, shareUrl, onShare }: SharePopupProps) => {
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  const handleShareToWhatsApp = () => {
    const text = `Check out this post: ${shareUrl}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
    onShare(SharePlatform.WHATSAPP);
  };

  const handleShareToInstagram = async () => {
    try {
      // Try to open Instagram app using deep link
      const instagramUrl = `instagram://story-camera`;

      // Copy link to clipboard for user to paste
      await navigator.clipboard.writeText(shareUrl);

      // Try to open Instagram app
      const opened = window.open(instagramUrl, '_blank');

      if (!opened || opened.closed || typeof opened.closed === 'undefined') {
        // If deep link fails, show instructions
        toast.success('Link copied! Open Instagram and paste in your story or post', { duration: 4000 });
      } else {
        toast.success('Link copied! Paste in Instagram to share', { duration: 3000 });
      }

      // Track the share
      onShare(SharePlatform.INSTAGRAM);
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const handleShareToFacebook = () => {
    const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    window.open(facebookShareUrl, '_blank', 'width=600,height=400');
    onShare(SharePlatform.FACEBOOK);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Link copied to clipboard!');
      onShare(SharePlatform.COPY);
    } catch (error) {
      console.error('Error copying link:', error);
      toast.error('Failed to copy link');
    }
  };

  const shareOptions: ShareOption[] = [
    {
      platform: SharePlatform.WHATSAPP,
      label: getPlatformLabel(SharePlatform.WHATSAPP),
      icon: getPlatformIcon(SharePlatform.WHATSAPP, 'w-5 h-5'),
      onClick: handleShareToWhatsApp,
    },
    {
      platform: SharePlatform.INSTAGRAM,
      label: getPlatformLabel(SharePlatform.INSTAGRAM),
      icon: getPlatformIcon(SharePlatform.INSTAGRAM, 'w-5 h-5'),
      onClick: handleShareToInstagram,
    },
    {
      platform: SharePlatform.FACEBOOK,
      label: getPlatformLabel(SharePlatform.FACEBOOK),
      icon: getPlatformIcon(SharePlatform.FACEBOOK, 'w-5 h-5'),
      onClick: handleShareToFacebook,
    },
    {
      platform: SharePlatform.COPY,
      label: getPlatformLabel(SharePlatform.COPY),
      icon: getPlatformIcon(SharePlatform.COPY, 'w-5 h-5'),
      onClick: handleCopyLink,
    },
  ];

  const desktopVariants = {
    hidden: { opacity: 0, y: 10, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.2,
        ease: [0.25, 0.46, 0.45, 0.94]
      }
    },
    exit: {
      opacity: 0,
      y: 10,
      scale: 0.95,
      transition: { duration: 0.15 }
    }
  };

  const mobileVariants = {
    hidden: { opacity: 0, y: '100%' },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.3,
        ease: [0.25, 0.46, 0.45, 0.94]
      }
    },
    exit: {
      opacity: 0,
      y: '100%',
      transition: { duration: 0.25 }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Desktop popup - positioned to the right of share button */}
          <motion.div
            ref={popupRef}
            className="hidden md:block absolute left-full top-0 translate-y-full ml-2 -mt-12 bg-white border border-gray-200 rounded-xl shadow-md hover:shadow-lg p-1 z-[100] transition-shadow duration-300"
            variants={desktopVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="flex gap-2">
              {shareOptions.map((option) => {
                const Icon = () => option.icon;

                return (
                  <button
                    key={option.platform}
                    className="flex flex-col items-center gap-1.5 p-2 bg-transparent border-0 rounded-lg cursor-pointer transition-all active:scale-95"
                    onClick={option.onClick}
                  >
                    <div className="w-11 h-11 rounded-lg border-2 border-gray-300 text-blue-900 flex items-center justify-center flex-shrink-0 bg-white transition-all duration-300 hover:bg-gradient-to-br hover:from-blue-900 hover:to-blue-600 hover:text-white hover:border-blue-900 hover:-translate-y-1 hover:scale-105 hover:shadow-lg">
                      <Icon />
                    </div>
                    <span className="text-[10px] font-medium text-gray-800 text-center leading-tight whitespace-nowrap">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Mobile bottom sheet */}
          <motion.div
            className="md:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-xl p-3 pb-safe z-[1000] shadow-[0_-4px_20px_rgba(0,0,0,0.15)]"
            variants={mobileVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-2" />
            <h3 className="text-xs font-semibold text-gray-800 mb-3 text-center">Share</h3>

            <div className="flex justify-around gap-1.5 px-1 pb-1">
              {shareOptions.map((option) => {
                const Icon = () => option.icon;

                return (
                  <button
                    key={option.platform}
                    className="flex flex-col items-center gap-1.5 p-1 bg-transparent border-0 cursor-pointer transition-all active:scale-95 flex-1 max-w-[60px]"
                    onClick={option.onClick}
                  >
                    <div className="w-11 h-11 rounded-lg border-2 border-gray-300 text-blue-900 flex items-center justify-center flex-shrink-0 bg-white transition-all duration-300 active:bg-gradient-to-br active:from-blue-900 active:to-blue-600 active:text-white active:border-blue-900">
                      <Icon />
                    </div>
                    <span className="text-[9px] font-medium text-gray-800 text-center leading-tight whitespace-nowrap">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SharePopup;
