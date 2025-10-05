import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HiOutlineMagnifyingGlass, HiOutlineXMark } from 'react-icons/hi2';
import styles from './SearchBar.module.scss';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const SearchBar = ({ value, onChange, placeholder }: SearchBarProps) => {
  const { t } = useTranslation();
  const [isFocused, setIsFocused] = useState(false);

  const handleClear = () => {
    onChange('');
  };

  return (
    <div className={`${styles.searchBar} ${isFocused ? styles.focused : ''} ${value ? styles.hasValue : ''}`}>
      <div className={styles.searchIcon}>
        <HiOutlineMagnifyingGlass />
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder || t('villages.search')}
        className={styles.searchInput}
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className={styles.clearButton}
          aria-label="Clear search"
        >
          <HiOutlineXMark />
        </button>
      )}
    </div>
  );
};

export default SearchBar;
