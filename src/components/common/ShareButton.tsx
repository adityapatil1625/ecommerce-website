import { useState, useRef } from 'react';
import { Share2 } from 'lucide-react';
import SharePopup from './SharePopup';

interface ShareButtonProps {
  shareUrl: string;
  title?: string;
  className?: string;
  iconSize?: number;
  onShare?: (platform: string) => void;
}

const ShareButton = ({ shareUrl, title, className = '', iconSize = 18, onShare }: ShareButtonProps) => {
  const [isSharePopupOpen, setIsSharePopupOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleShare = (platform: string) => {
    if (onShare) {
      onShare(platform);
    }
    setIsSharePopupOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        className={`bg-transparent border-0 cursor-pointer transition-all duration-200 active:scale-95 hover:bg-gray-100/40 rounded-full ${className}`}
        style={{ padding: '0.3rem' }}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setIsSharePopupOpen(!isSharePopupOpen);
        }}
        aria-label="Share"
      >
        <Share2 size={iconSize} className="text-gray-600 hover:text-gray-900 transition-colors duration-200" />
      </button>

      <SharePopup
        isOpen={isSharePopupOpen}
        onClose={() => setIsSharePopupOpen(false)}
        shareUrl={shareUrl}
        title={title || 'Check this out'}
        onShare={handleShare}
        buttonRef={containerRef}
      />
    </div>
  );
};

export default ShareButton;
