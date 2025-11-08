import { useState } from 'react';
import { Star } from 'lucide-react';
import styles from './StarRating.module.scss';

interface StarRatingProps {
  rating: number; // 0-5
  onChange?: (rating: number) => void;
  readonly?: boolean;
  size?: number;
  showCount?: boolean;
  count?: number;
  showLabel?: boolean;
  disabled?: boolean;
}

const StarRating = ({
  rating,
  onChange,
  readonly = false,
  size = 16,
  showCount = false,
  count = 0,
  showLabel = false,
  disabled = false,
}: StarRatingProps) => {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const handleStarClick = (starIndex: number) => {
    if (!readonly && !disabled && onChange) {
      onChange(starIndex + 1);
    }
  };

  const handleMouseEnter = (starIndex: number) => {
    if (!readonly && !disabled) {
      setHoverRating(starIndex + 1);
    }
  };

  const handleMouseLeave = () => {
    setHoverRating(null);
  };

  const displayRating = hoverRating ?? rating;

  const getRatingLabel = (rating: number): string => {
    if (rating === 0) return '';
    if (rating <= 1) return 'Poor';
    if (rating <= 2) return 'Fair';
    if (rating <= 3) return 'Good';
    if (rating <= 4) return 'Very Good';
    return 'Excellent';
  };

  const renderStar = (index: number) => {
    const fillPercentage = Math.max(0, Math.min(1, displayRating - index)) * 100;
    const isActive = fillPercentage > 0;
    const isHovering = hoverRating !== null && index < hoverRating;

    return (
      <div
        key={index}
        className={`${styles.starWrapper} ${
          readonly ? styles.readonly : styles.interactive
        } ${isHovering ? styles.hovering : ''} ${disabled ? styles.disabled : ''}`}
        onClick={() => handleStarClick(index)}
        onMouseEnter={() => handleMouseEnter(index)}
        style={{ width: size, height: size }}
      >
        <Star
          size={size}
          className={styles.starOutline}
          strokeWidth={1.5}
        />
        <div
          className={styles.starFillContainer}
          style={{ width: `${fillPercentage}%` }}
        >
          <Star
            size={size}
            className={`${styles.starFill} ${isActive ? styles.active : ''}`}
            fill="currentColor"
            strokeWidth={0}
          />
        </div>
      </div>
    );
  };

  return (
    <div className={styles.starRating}>
      <div
        className={styles.starsContainer}
        onMouseLeave={handleMouseLeave}
      >
        {[0, 1, 2, 3, 4].map((index) => renderStar(index))}
      </div>
      {showCount && count > 0 && (
        <span className={styles.ratingCount}>({count})</span>
      )}
      {showLabel && !readonly && hoverRating !== null && (
        <span className={styles.ratingLabel}>
          {getRatingLabel(hoverRating)}
        </span>
      )}
    </div>
  );
};

export default StarRating;
