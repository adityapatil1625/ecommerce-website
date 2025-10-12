import { Filter, ArrowUpDown, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { FeedCategory } from '@/types/feed';
import styles from './FeedControls.module.scss';

export type SortOption = 'newest' | 'mostLiked' | 'eventsByDate' | 'endingSoon';

interface FeedControlsProps {
  selectedCategory: 'all' | FeedCategory;
  onCategoryChange: (category: 'all' | FeedCategory) => void;
  selectedSort: SortOption;
  onSortChange: (sort: SortOption) => void;
}

const FeedControls = ({
  selectedCategory,
  onCategoryChange,
  selectedSort,
  onSortChange,
}: FeedControlsProps) => {
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  const categories: Array<{ value: 'all' | FeedCategory; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'post', label: 'Posts' },
    { value: 'event', label: 'Events' },
    { value: 'announcement', label: 'Announcements' },
  ];

  const getSortOptions = (): Array<{ value: SortOption; label: string }> => {
    const baseOptions = [
      { value: 'newest' as SortOption, label: 'Newest First' },
      { value: 'mostLiked' as SortOption, label: 'Most Liked' },
    ];

    if (selectedCategory === 'event' || selectedCategory === 'all') {
      return [
        ...baseOptions,
        { value: 'eventsByDate' as SortOption, label: 'Events by Date' },
        { value: 'endingSoon' as SortOption, label: 'Ending Soon' },
      ];
    }

    return baseOptions;
  };

  const getCategoryLabel = () => {
    const category = categories.find(c => c.value === selectedCategory);
    return category?.label || 'All';
  };

  const getSortLabel = () => {
    const option = getSortOptions().find(o => o.value === selectedSort);
    return option?.label || 'Newest First';
  };

  return (
    <div className={styles.feedControls}>
      {/* Desktop: Category Filter Pills */}
      <div className={`${styles.filterSection} ${styles.desktop}`}>
        <div className={styles.filterLabel}>
          <Filter size={16} />
        </div>
        <div className={styles.categoryPills}>
          {categories.map((category) => (
            <button
              key={category.value}
              className={`${styles.pill} ${
                selectedCategory === category.value ? styles.active : ''
              } ${styles[category.value]}`}
              onClick={() => onCategoryChange(category.value)}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile: Filter Dropdown */}
      <div className={`${styles.filterSection} ${styles.mobile}`}>
        <div className={styles.dropdownWrapper}>
          <button
            className={styles.dropdownButton}
            onClick={() => {
              setShowFilterDropdown(!showFilterDropdown);
              setShowSortDropdown(false);
            }}
          >
            <Filter size={14} />
            <span>{getCategoryLabel()}</span>
            <ChevronDown size={14} className={showFilterDropdown ? styles.rotated : ''} />
          </button>
          {showFilterDropdown && (
            <div className={styles.dropdownMenu}>
              {categories.map((category) => (
                <button
                  key={category.value}
                  className={`${styles.dropdownItem} ${selectedCategory === category.value ? styles.active : ''}`}
                  onClick={() => {
                    onCategoryChange(category.value);
                    setShowFilterDropdown(false);
                  }}
                >
                  {category.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Desktop: Sort Dropdown */}
      <div className={`${styles.sortSection} ${styles.desktop}`}>
        <div className={styles.sortLabel}>
          <ArrowUpDown size={16} />
        </div>
        <select
          className={styles.sortDropdown}
          value={selectedSort}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
        >
          {getSortOptions().map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile: Sort Dropdown */}
      <div className={`${styles.sortSection} ${styles.mobile}`}>
        <div className={styles.dropdownWrapper}>
          <button
            className={styles.dropdownButton}
            onClick={() => {
              setShowSortDropdown(!showSortDropdown);
              setShowFilterDropdown(false);
            }}
          >
            <ArrowUpDown size={14} />
            <span>{getSortLabel()}</span>
            <ChevronDown size={14} className={showSortDropdown ? styles.rotated : ''} />
          </button>
          {showSortDropdown && (
            <div className={styles.dropdownMenu}>
              {getSortOptions().map((option) => (
                <button
                  key={option.value}
                  className={`${styles.dropdownItem} ${selectedSort === option.value ? styles.active : ''}`}
                  onClick={() => {
                    onSortChange(option.value);
                    setShowSortDropdown(false);
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FeedControls;
