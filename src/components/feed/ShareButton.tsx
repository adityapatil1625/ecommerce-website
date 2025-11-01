import { Send } from 'lucide-react';

interface ShareButtonProps {
  shareCount: number;
  onClick: () => void;
  onCountClick?: () => void;
  isOpen?: boolean;
}

const ShareButton = ({ shareCount, onClick, onCountClick }: ShareButtonProps) => {
  const handleCountClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onCountClick) {
      onCountClick();
    }
  };

  return (
    <div className="flex items-center gap-1 group">
      <button
        className="bg-transparent border-0 cursor-pointer transition-colors duration-200 active:scale-95"
        onClick={onClick}
      >
        <Send size={20} className="text-gray-600 group-hover:text-gray-900 transition-colors duration-200" />
      </button>
      {shareCount > 0 && (
        <span
          className="text-sm font-medium text-gray-600 group-hover:text-gray-900 transition-colors duration-200 cursor-pointer"
          onClick={handleCountClick}
        >
          {shareCount}
        </span>
      )}
    </div>
  );
};

export default ShareButton;
