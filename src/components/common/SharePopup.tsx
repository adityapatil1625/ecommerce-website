import { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { SharePlatform } from '@/types/feed';
import { getPlatformLabel, getPlatformIconWithColor } from '@utils/shareUtils';

interface SharePopupProps {
  isOpen: boolean;
  onClose: () => void;
  shareUrl: string;
  title?: string;
  onShare: (platform: SharePlatform) => void;
  buttonRef?: React.RefObject<HTMLDivElement>;
}

interface ShareOption {
  platform: SharePlatform;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

const SharePopup = ({ isOpen, onClose, shareUrl, title = 'Check this out', onShare, buttonRef }: SharePopupProps) => {
  const popupRef = useRef<HTMLDivElement>(null);
  const [buttonPosition, setButtonPosition] = useState<{ top: number; right: number } | null>(null);

  // Calculate button position for desktop popup
  useEffect(() => {
    if (isOpen && buttonRef?.current) {
      const updatePosition = () => {
        const rect = buttonRef.current!.getBoundingClientRect();
        setButtonPosition({
          top: rect.top,
          right: window.innerWidth - rect.right
        });
      };

      updatePosition();
      window.addEventListener('resize', updatePosition);
      window.addEventListener('scroll', updatePosition);

      return () => {
        window.removeEventListener('resize', updatePosition);
        window.removeEventListener('scroll', updatePosition);
      };
    }
  }, [isOpen, buttonRef]);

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
    const text = `${title}: ${shareUrl}`;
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
      icon: getPlatformIconWithColor(SharePlatform.WHATSAPP),
      onClick: handleShareToWhatsApp,
    },
    {
      platform: SharePlatform.INSTAGRAM,
      label: getPlatformLabel(SharePlatform.INSTAGRAM),
      icon: getPlatformIconWithColor(SharePlatform.INSTAGRAM),
      onClick: handleShareToInstagram,
    },
    {
      platform: SharePlatform.FACEBOOK,
      label: getPlatformLabel(SharePlatform.FACEBOOK),
      icon: getPlatformIconWithColor(SharePlatform.FACEBOOK),
      onClick: handleShareToFacebook,
    },
    {
      platform: SharePlatform.COPY,
      label: getPlatformLabel(SharePlatform.COPY),
      icon: getPlatformIconWithColor(SharePlatform.COPY),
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

  const popupContent = (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Mobile Backdrop */}
          <motion.div
            className="md:hidden fixed inset-0 bg-black/30 z-[10000]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Desktop popup - positioned near button */}
          {buttonPosition && (
            <motion.div
              ref={popupRef}
              className="hidden md:block fixed bg-white border border-gray-200 rounded-xl shadow-lg p-2 z-[10001]"
              style={{
                top: `${buttonPosition.top - 60}px`,
                right: `${buttonPosition.right}px`,
              }}
              variants={desktopVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <div className="flex gap-3">
                {shareOptions.map((option) => {
                  const Icon = () => option.icon;

                  return (
                    <button
                      key={option.platform}
                      className="flex flex-col items-center gap-1 p-1.5 bg-transparent border-0 rounded-lg cursor-pointer transition-all hover:bg-gray-50 active:scale-95"
                      onClick={option.onClick}
                    >
                      <div className="w-8 h-8 flex items-center justify-center flex-shrink-0 transition-transform duration-200 hover:scale-110">
                        <Icon />
                      </div>
                      <span className="text-[9px] font-medium text-gray-600 text-center leading-tight whitespace-nowrap">
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Mobile bottom sheet */}
          <motion.div
            className="md:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-xl p-3 pb-safe z-[10001] shadow-[0_-4px_20px_rgba(0,0,0,0.15)]"
            variants={mobileVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-2" />
            <h3 className="text-xs font-semibold text-gray-800 mb-3 text-center">Share</h3>

            <div className="flex justify-around gap-2 px-2 pb-1">
              {shareOptions.map((option) => {
                const Icon = () => option.icon;

                return (
                  <button
                    key={option.platform}
                    className="flex flex-col items-center gap-1.5 p-2 bg-transparent border-0 cursor-pointer transition-all active:scale-95 flex-1 max-w-[70px] hover:bg-gray-50 rounded-lg"
                    onClick={option.onClick}
                  >
                    <div className="w-10 h-10 flex items-center justify-center flex-shrink-0">
                      <Icon />
                    </div>
                    <span className="text-[9px] font-medium text-gray-600 text-center leading-tight whitespace-nowrap">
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

  return createPortal(popupContent, document.body);
};

export default SharePopup;
