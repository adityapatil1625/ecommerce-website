import { Filter, ArrowUpDown, ChevronDown } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const filterDropdownRef = useRef<HTMLDivElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target as Node)) {
        setShowFilterDropdown(false);
      }
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target as Node)) {
        setShowSortDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const categories: Array<{ value: 'all' | FeedCategory; labelKey: string }> = [
    { value: 'all', labelKey: 'feeds.categories.all' },
    { value: 'post', labelKey: 'feeds.categories.posts' },
    { value: 'event', labelKey: 'feeds.categories.events' },
    { value: 'announcement', labelKey: 'feeds.categories.announcements' },
  ];

  const getSortOptions = (): Array<{ value: SortOption; labelKey: string }> => {
    const baseOptions = [
      { value: 'newest' as SortOption, labelKey: 'feeds.sort.newest' },
      { value: 'mostLiked' as SortOption, labelKey: 'feeds.sort.mostLiked' },
    ];

    if (selectedCategory === 'event' || selectedCategory === 'all') {
      return [
        ...baseOptions,
        { value: 'eventsByDate' as SortOption, labelKey: 'feeds.sort.eventsByDate' },
        { value: 'endingSoon' as SortOption, labelKey: 'feeds.sort.endingSoon' },
      ];
    }

    return baseOptions;
  };

  const getCategoryLabel = () => {
    const category = categories.find(c => c.value === selectedCategory);
    return category ? t(category.labelKey) : t('feeds.categories.all');
  };

  const getSortLabel = () => {
    const option = getSortOptions().find(o => o.value === selectedSort);
    return option ? t(option.labelKey) : t('feeds.sort.newest');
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
              {t(category.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile: Filter Dropdown */}
      <div className={`${styles.filterSection} ${styles.mobile}`}>
        <div className={styles.dropdownWrapper} ref={filterDropdownRef}>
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
                  {t(category.labelKey)}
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
              {t(option.labelKey)}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile: Sort Dropdown */}
      <div className={`${styles.sortSection} ${styles.mobile}`}>
        <div className={styles.dropdownWrapper} ref={sortDropdownRef}>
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
                  {t(option.labelKey)}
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
