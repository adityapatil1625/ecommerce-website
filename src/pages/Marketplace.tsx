import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Eye, Tag, Package, Briefcase, ArrowRight, Phone, Mail, User, ChevronDown, ChevronUp, Building2, X, SlidersHorizontal, TrendingUp, Clock, SortAsc, ExternalLink, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getUnifiedMarketplaceItems, MarketplaceItem, recordInquiry, getAllAvailableCategories } from '@services/firebase/marketplace';
import { getBusiness, getBusinessesByOwnerId } from '@services/firebase/business';
import { UserRole } from '@/types/enums';
import { useAuth } from '@hooks/useAuth';
import ContentLayout from '@components/common/ContentLayout';
import ItemDetailDrawer from '@components/marketplace/ItemDetailDrawer';
import styles from './Marketplace.module.scss';

type TypeFilter = 'product' | 'service' | 'business';
type SortOption = 'latest' | 'popular' | 'alphabetical';

const Marketplace = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab') as TypeFilter | null;
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<TypeFilter>(
    (tabFromUrl && ['service', 'product', 'business'].includes(tabFromUrl)) ? tabFromUrl : 'service'
  );
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [viewingContacts, setViewingContacts] = useState<Set<string>>(new Set());
  const [businessDetails, setBusinessDetails] = useState<Record<string, any>>({});
  const [userHasBusiness, setUserHasBusiness] = useState(false);
  const [descriptionTooltipId, setDescriptionTooltipId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerViewingContact, setDrawerViewingContact] = useState(false);
  const observerTarget = useRef(null);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Helper function to check if text is truncated
  const isTextTruncated = (text: string, maxLines: number, fontSize: number, lineHeight: number, maxWidth: number) => {
    // Create a temporary element to measure text
    const temp = document.createElement('div');
    temp.style.position = 'absolute';
    temp.style.visibility = 'hidden';
    temp.style.width = `${maxWidth}px`;
    temp.style.fontSize = `${fontSize}rem`;
    temp.style.lineHeight = `${lineHeight}`;
    temp.style.wordWrap = 'break-word';
    temp.textContent = text;
    document.body.appendChild(temp);

    const height = temp.offsetHeight;
    const maxHeight = fontSize * lineHeight * maxLines * 16; // Convert rem to px (assuming 16px base)

    document.body.removeChild(temp);
    return height > maxHeight;
  };

  const needsTooltip = (item: MarketplaceItem) => {
    // Approximate card width (accounting for padding)
    const cardWidth = 250; // Based on grid minmax
    const contentPadding = 24; // 0.75rem * 2 = 1.5rem = 24px
    const iconSpace = 18; // Info icon + gap
    const maxWidth = cardWidth - contentPadding - iconSpace;

    // Check if title is truncated (1 line, 0.9375rem, 1.3 line-height)
    const titleTruncated = isTextTruncated(item.name, 1, 0.9375, 1.3, maxWidth);

    // Check if description is truncated (2 lines, 0.8125rem, 1.4 line-height)
    const descTruncated = isTextTruncated(item.description, 2, 0.8125, 1.4, maxWidth);

    return titleTruncated || descTruncated;
  };

  const currentLanguage = i18n.language as 'en' | 'kn';

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target as Node)) {
        setShowCategoryDropdown(false);
      }
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target as Node)) {
        setShowSortDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Check if user has a business
  useEffect(() => {
    const checkUserBusiness = async () => {
      if (user?.uid) {
        try {
          const businesses = await getBusinessesByOwnerId(user.uid);
          setUserHasBusiness(businesses.length > 0);
        } catch (error) {
          console.error('Error checking user business:', error);
          setUserHasBusiness(false);
        }
      } else {
        setUserHasBusiness(false);
      }
    };

    checkUserBusiness();
  }, [user?.uid]);

  useEffect(() => {
    fetchItems(true);
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    const allCategories = await getAllAvailableCategories();
    setCategories(allCategories);
  };

  const fetchItems = async (reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      } else {
        setLoadingMore(true);
      }

      const currentPage = reset ? 1 : page;
      const offset = (currentPage - 1) * 20;

      const result = await getUnifiedMarketplaceItems({
        pageSize: 20,
        offset: offset,
        type: selectedType,
        category: undefined, // Fetch all, filter on client
        searchQuery: searchQuery || undefined,
        sortBy: sortBy,
      });

      // Filter by selected categories on client side
      let filteredItems = result.items;
      if (selectedCategories.length > 0) {
        filteredItems = result.items.filter(item =>
          item.categories?.some(cat => selectedCategories.includes(cat))
        );
      }

      if (reset) {
        setItems(filteredItems);
      } else {
        setItems((prev) => [...prev, ...filteredItems]);
      }

      setHasMore(result.hasMore);
    } catch (error) {
      console.error('Error fetching marketplace items:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Debounced search and filter changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems(true);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategories, selectedType, sortBy]);

  // Infinite scroll
  const handleObserver = useCallback((entries: IntersectionObserverEntry[]) => {
    const [target] = entries;
    if (target.isIntersecting && hasMore && !loadingMore) {
      setPage((prev) => prev + 1);
      fetchItems(false);
    }
  }, [hasMore, loadingMore]);

  useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;

    const option = {
      root: null,
      rootMargin: '20px',
      threshold: 0,
    };

    const observer = new IntersectionObserver(handleObserver, option);
    observer.observe(element);

    return () => observer.unobserve(element);
  }, [handleObserver]);

  const getItemPrice = (item: MarketplaceItem) => {
    if (!item.price) {
      return currentLanguage === 'en' ? 'Contact for price' : 'ಬೆಲೆಗಾಗಿ ಸಂಪರ್ಕಿಸಿ';
    }

    if (typeof item.price === 'number') {
      return `₹${item.price.toLocaleString('en-IN')}`;
    }

    if (typeof item.price === 'object' && 'min' in item.price) {
      // Always show range if both min and max exist
      if (item.price.max && item.price.max > item.price.min) {
        return `₹${item.price.min.toLocaleString('en-IN')} - ${item.price.max.toLocaleString('en-IN')}`;
      }
      // If only min or both are same, show single value
      return `₹${item.price.min.toLocaleString('en-IN')}`;
    }

    return currentLanguage === 'en' ? 'Contact for price' : 'ಬೆಲೆಗಾಗಿ ಸಂಪರ್ಕಿಸಿ';
  };

  const getItemLink = (item: MarketplaceItem) => {
    switch (item.type) {
      case 'product':
        return `/products/${item.id}`;
      case 'service':
        return `/services/${item.id}`;
      case 'business':
        return `/businesses/${item.id}`;
      default:
        return '#';
    }
  };

  const getSortLabel = (sort: SortOption) => {
    const labels = {
      latest: currentLanguage === 'en' ? 'Latest' : 'ಇತ್ತೀಚಿನದು',
      popular: currentLanguage === 'en' ? 'Popular' : 'ಜನಪ್ರಿಯ',
      alphabetical: currentLanguage === 'en' ? 'A-Z' : 'ಅ-ಹ',
    };
    return labels[sort];
  };


  const getBusinessInitials = (businessName: string) => {
    return businessName
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .substring(0, 2);
  };

  const handleViewContact = async (item: MarketplaceItem, e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation();

    if (!user) {
      // Redirect to login or show login modal
      alert(currentLanguage === 'en' ? 'Please login to view contact details' : 'ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಮಾಡಿ');
      return;
    }

    // Toggle view
    if (viewingContacts.has(item.id)) {
      // Close contact details
      setViewingContacts(prev => {
        const newSet = new Set(prev);
        newSet.delete(item.id);
        return newSet;
      });
      return;
    }

    try {
      // Record inquiry (only for products and services)
      if (item.type === 'product' || item.type === 'service') {
        await recordInquiry(item.id, item.type, user.uid, user.name || 'Anonymous');

        // Fetch business details if not already cached
        if (item.businessId && !businessDetails[item.businessId]) {
          const business = await getBusiness(item.businessId);
          setBusinessDetails(prev => ({ ...prev, [item.businessId!]: business }));
        }
      }

      // For businesses, contact details are in originalData, no need to fetch

      // Mark as viewing
      setViewingContacts(prev => new Set(prev).add(item.id));
    } catch (error) {
      console.error('Error viewing contact:', error);
      alert(currentLanguage === 'en' ? 'Error loading contact details' : 'ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ಲೋಡ್ ಮಾಡುವಲ್ಲಿ ದೋಷ');
    }
  };

  const handleItemClick = (item: MarketplaceItem) => {
    // Only open drawer for products and services
    if (item.type === 'product' || item.type === 'service') {
      setSelectedItem(item);
      setDrawerOpen(true);
      setDrawerViewingContact(false);
    }
  };

  const handleDrawerClose = () => {
    setDrawerOpen(false);
    setDrawerViewingContact(false);
    // Reset selected item after animation completes
    setTimeout(() => setSelectedItem(null), 300);
  };

  const handleDrawerViewContact = async () => {
    if (!selectedItem || !user) {
      if (!user) {
        alert(currentLanguage === 'en' ? 'Please login to view contact details' : 'ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಮಾಡಿ');
      }
      return;
    }

    // Toggle view
    if (drawerViewingContact) {
      setDrawerViewingContact(false);
      return;
    }

    try {
      // Record inquiry (only for products and services)
      if (selectedItem.type === 'product' || selectedItem.type === 'service') {
        await recordInquiry(selectedItem.id, selectedItem.type, user.uid, user.name || 'Anonymous');
      }

      // Fetch business details if not already cached
      if (selectedItem.businessId && !businessDetails[selectedItem.businessId]) {
        const business = await getBusiness(selectedItem.businessId);
        setBusinessDetails(prev => ({ ...prev, [selectedItem.businessId!]: business }));
      }

      setDrawerViewingContact(true);
    } catch (error) {
      console.error('Error viewing contact:', error);
      alert(currentLanguage === 'en' ? 'Error loading contact details' : 'ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು ಲೋಡ್ ಮಾಡುವಲ್ಲಿ ದೋಷ');
    }
  };

  return (
    <ContentLayout>
      <div className={styles.container}>
        {/* Business Registration CTA - Show for non-business users */}
        {user && user?.role !== UserRole.ADMIN && !userHasBusiness && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={styles.businessCTA}
          >
            <div className={styles.ctaContent}>
              <div className={styles.ctaIcon}>
                <Briefcase size={32} />
              </div>
              <div className={styles.ctaText}>
                <h3>
                  {currentLanguage === 'en'
                    ? 'Want to sell your products or services?'
                    : 'ನಿಮ್ಮ ಉತ್ಪನ್ನಗಳು ಅಥವಾ ಸೇವೆಗಳನ್ನು ಮಾರಾಟ ಮಾಡಲು ಬಯಸುವಿರಾ?'}
                </h3>
                <p>
                  {currentLanguage === 'en'
                    ? 'Register your business and start reaching customers in Humnabad'
                    : 'ನಿಮ್ಮ ವ್ಯಾಪಾರವನ್ನು ನೋಂದಾಯಿಸಿ ಮತ್ತು ಹುಮನಾಬಾದದಲ್ಲಿ ಗ್ರಾಹಕರನ್ನು ತಲುಪಲು ಪ್ರಾರಂಭಿಸಿ'}
                </p>
              </div>
              <Link to="/business/register" className={styles.ctaButton}>
                <span>{currentLanguage === 'en' ? 'Register Business' : 'ವ್ಯಾಪಾರ ನೋಂದಣಿ'}</span>
                <ArrowRight size={20} />
              </Link>
            </div>
          </motion.div>
        )}

        {/* Not logged in - Show login CTA */}
        {!user && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={styles.businessCTA}
          >
            <div className={styles.ctaContent}>
              <div className={styles.ctaIcon}>
                <Briefcase size={32} />
              </div>
              <div className={styles.ctaText}>
                <h3>
                  {currentLanguage === 'en'
                    ? 'Sell your products & services to local customers'
                    : 'ಸ್ಥಳೀಯ ಗ್ರಾಹಕರಿಗೆ ನಿಮ್ಮ ಉತ್ಪನ್ನಗಳು ಮತ್ತು ಸೇವೆಗಳನ್ನು ಮಾರಾಟ ಮಾಡಿ'}
                </h3>
                <p>
                  {currentLanguage === 'en'
                    ? 'Join hundreds of local businesses in Humnabad. Register for free!'
                    : 'ಹುಮನಾಬಾದದಲ್ಲಿ ನೂರಾರು ಸ್ಥಳೀಯ ವ್ಯಾಪಾರಗಳಿಗೆ ಸೇರಿ. ಉಚಿತವಾಗಿ ನೋಂದಾಯಿಸಿ!'}
                </p>
              </div>
              <Link to="/business/register" className={styles.ctaButton}>
                <span>{currentLanguage === 'en' ? 'Get Started' : 'ಪ್ರಾರಂಭಿಸಿ'}</span>
                <ArrowRight size={20} />
              </Link>
            </div>
          </motion.div>
        )}

        {/* Header with Tabs */}
        <div className={styles.headerRow}>
          <div className={styles.headerLeft}>
            <h1>{currentLanguage === 'en' ? 'Marketplace' : 'ಮಾರುಕಟ್ಟೆ'}</h1>
            <p>
              {currentLanguage === 'en'
                ? 'Discover local products, services, and businesses'
                : 'ಸ್ಥಳೀಯ ಉತ್ಪನ್ನಗಳು, ಸೇವೆಗಳು ಮತ್ತು ವ್ಯಾಪಾರಗಳನ್ನು ಅನ್ವೇಷಿಸಿ'}
            </p>
          </div>

          {/* Type Tabs - Right Side */}
          <div className={styles.typeTabs}>
            <button
              onClick={() => {
                setSelectedType('service');
                navigate('/marketplace?tab=service', { replace: true });
              }}
              className={`${styles.typeTab} ${selectedType === 'service' ? styles.active : ''}`}
              title={currentLanguage === 'en' ? 'Services' : 'ಸೇವೆಗಳು'}
            >
              <Tag size={16} />
              <span className={styles.tabLabel}>Services</span>
            </button>
            <button
              onClick={() => {
                setSelectedType('product');
                navigate('/marketplace?tab=product', { replace: true });
              }}
              className={`${styles.typeTab} ${selectedType === 'product' ? styles.active : ''}`}
              title={currentLanguage === 'en' ? 'Products' : 'ಉತ್ಪನ್ನಗಳು'}
            >
              <Package size={16} />
              <span className={styles.tabLabel}>Products</span>
            </button>
            <button
              onClick={() => {
                setSelectedType('business');
                navigate('/marketplace?tab=business', { replace: true });
              }}
              className={`${styles.typeTab} ${selectedType === 'business' ? styles.active : ''}`}
              title={currentLanguage === 'en' ? 'Businesses' : 'ವ್ಯಾಪಾರಗಳು'}
            >
              <Briefcase size={16} />
              <span className={styles.tabLabel}>Businesses</span>
            </button>
          </div>
        </div>

        {/* Search and Filters Row */}
        <div className={styles.searchSection}>
          <div className={styles.searchRow}>
            {/* Search Bar */}
            <div className={styles.searchBar}>
              <Search className={styles.searchIcon} size={18} />
              <input
                type="text"
                placeholder={
                  currentLanguage === 'en'
                    ? 'Search by name, tags...'
                    : 'ಹೆಸರು, ಟ್ಯಾಗ್‌ಗಳ ಮೂಲಕ ಹುಡುಕಿ...'
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className={styles.clearSearch}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Category & Sort */}
            <div className={styles.filterActions}>
              {/* Category Multi-Select */}
              {categories.length > 0 && (
                <div className={styles.categoryDropdownWrapper} ref={categoryDropdownRef}>
                  <button
                    onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                    className={styles.categoryButton}
                  >
                    <SlidersHorizontal size={16} />
                    <span>
                      {selectedCategories.length === 0
                        ? (currentLanguage === 'en' ? 'All Categories' : 'ಎಲ್ಲಾ ವರ್ಗಗಳು')
                        : `${selectedCategories.length} ${currentLanguage === 'en' ? 'selected' : 'ಆಯ್ಕೆ'}`}
                    </span>
                    <ChevronDown size={16} />
                  </button>

                  {showCategoryDropdown && (
                    <div className={styles.categoryDropdown}>
                      {selectedCategories.length > 0 && (
                        <div className={styles.categoryActionsTop}>
                          <button
                            onClick={() => setSelectedCategories([])}
                            className={styles.clearButton}
                          >
                            {currentLanguage === 'en' ? 'Clear All' : 'ಎಲ್ಲವನ್ನು ತೆರವುಗೊಳಿಸಿ'}
                          </button>
                        </div>
                      )}
                      <div className={styles.categoryOptions}>
                        {categories.map((cat) => (
                          <label key={cat} className={styles.categoryOption}>
                            <input
                              type="checkbox"
                              checked={selectedCategories.includes(cat)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedCategories([...selectedCategories, cat]);
                                } else {
                                  setSelectedCategories(selectedCategories.filter(c => c !== cat));
                                }
                              }}
                            />
                            <span>{cat}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sort Dropdown */}
              <div className={styles.sortDropdownWrapper} ref={sortDropdownRef}>
                <button
                  onClick={() => setShowSortDropdown(!showSortDropdown)}
                  className={styles.sortButton}
                >
                  <SortAsc size={16} />
                  <span>{getSortLabel(sortBy)}</span>
                  <ChevronDown size={16} />
                </button>

                {showSortDropdown && (
                  <div className={styles.sortDropdown}>
                    <div className={styles.sortOptions}>
                      <button
                        onClick={() => {
                          setSortBy('latest');
                          setShowSortDropdown(false);
                        }}
                        className={`${styles.sortOption} ${sortBy === 'latest' ? styles.active : ''}`}
                      >
                        <Clock size={16} />
                        <span>{currentLanguage === 'en' ? 'Latest' : 'ಇತ್ತೀಚಿನದು'}</span>
                      </button>
                      <button
                        onClick={() => {
                          setSortBy('popular');
                          setShowSortDropdown(false);
                        }}
                        className={`${styles.sortOption} ${sortBy === 'popular' ? styles.active : ''}`}
                      >
                        <TrendingUp size={16} />
                        <span>{currentLanguage === 'en' ? 'Popular' : 'ಜನಪ್ರಿಯ'}</span>
                      </button>
                      <button
                        onClick={() => {
                          setSortBy('alphabetical');
                          setShowSortDropdown(false);
                        }}
                        className={`${styles.sortOption} ${sortBy === 'alphabetical' ? styles.active : ''}`}
                      >
                        <SortAsc size={16} />
                        <span>{currentLanguage === 'en' ? 'A-Z' : 'ಅ-ಹ'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Items Grid */}
        {loading ? (
          <div className={styles.listingsGrid}>
            {[...Array(8)].map((_, index) => (
              <div key={index} className={styles.skeletonCard}>
                <div className={styles.skeletonImage}></div>
                <div className={styles.skeletonContent}>
                  <div className={styles.skeletonTitle}></div>
                  <div className={styles.skeletonDescription}></div>
                  <div className={styles.skeletonDescription} style={{ width: '70%' }}></div>
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📦</div>
            <h3>{currentLanguage === 'en' ? 'No items found' : 'ಯಾವುದೇ ಐಟಂಗಳು ಕಂಡುಬಂದಿಲ್ಲ'}</h3>
            <p>
              {currentLanguage === 'en'
                ? 'Try adjusting your search or filters'
                : 'ನಿಮ್ಮ ಹುಡುಕಾಟ ಅಥವಾ ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಸರಿಹೊಂದಿಸಲು ಪ್ರಯತ್ನಿಸಿ'}
            </p>
          </div>
        ) : (
          <>
            <div className={styles.listingsGrid}>
              {items.map((item, index) => {
                return (
                  <motion.div
                    key={`${item.type}-${item.id}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.02 }}
                  >
                    <div
                      className={styles.listingCard}
                      onClick={() => handleItemClick(item)}
                      style={{ cursor: item.type !== 'business' ? 'pointer' : 'default' }}
                    >
                      {item.type === 'business' ? (
                        <>
                          {/* Image */}
                          <div className={styles.imageContainer}>
                            {item.images.length > 0 ? (
                              <img src={item.images[0]} alt={item.name} className={styles.image} />
                            ) : (
                              <div className={styles.businessInitials}>
                                {getBusinessInitials(item.name)}
                              </div>
                            )}
                          </div>

                          {/* Content */}
                          <div className={styles.content}>
                            {/* Business Card - Simple */}
                            <div className={styles.titleRow}>
                              <Link to={`/business/${item.id}`} className={styles.businessTitleLink}>
                                <h3 className={styles.title}>
                                  {item.name}
                                  <svg className={styles.verifiedCheckmark} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                </h3>
                              </Link>
                              <Link to={`/business/${item.id}`} className={styles.externalLinkIcon}>
                                <ExternalLink size={20} />
                              </Link>
                            </div>

                            <div className={styles.descriptionWrapper}>
                              <p className={styles.description}>
                                {item.description}
                              </p>
                              {needsTooltip(item) && (
                                <div
                                  className={styles.infoIconWrapper}
                                  onMouseEnter={() => setDescriptionTooltipId(item.id)}
                                  onMouseLeave={() => setDescriptionTooltipId(null)}
                                >
                                  <Info size={14} className={styles.infoIcon} />
                                  {descriptionTooltipId === item.id && (
                                    <div className={styles.descriptionTooltip}>
                                      <div className={styles.tooltipTitle}>{item.name}</div>
                                      <div className={styles.tooltipDescription}>{item.description}</div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          {/* Image */}
                          <div className={styles.imageContainer}>
                            {item.images.length > 0 ? (
                              <img src={item.images[0]} alt={item.name} className={styles.image} />
                            ) : (
                              <div className={styles.noImage}>
                                <Package size={48} />
                              </div>
                            )}
                          </div>

                          {/* Content */}
                          <div className={styles.content}>
                            {/* Product/Service Card - No clickable title */}
                            <h3 className={styles.title}>{item.name}</h3>

                            <div className={styles.descriptionWrapper}>
                              <p className={styles.description}>
                                {item.description}
                              </p>
                              {needsTooltip(item) && (
                                <div
                                  className={styles.infoIconWrapper}
                                  onMouseEnter={() => setDescriptionTooltipId(item.id)}
                                  onMouseLeave={() => setDescriptionTooltipId(null)}
                                >
                                  <Info size={14} className={styles.infoIcon} />
                                  {descriptionTooltipId === item.id && (
                                    <div className={styles.descriptionTooltip}>
                                      <div className={styles.tooltipTitle}>{item.name}</div>
                                      <div className={styles.tooltipDescription}>{item.description}</div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className={styles.footer}>
                              <div className={styles.price}>{getItemPrice(item)}</div>
                              {(item.inquiryCount || item.views) && (
                                <div className={styles.views}>
                                  <Eye size={13} />
                                  <span>
                                    {item.inquiryCount || item.views}{' '}
                                    {currentLanguage === 'en' ? 'views' : 'ವೀಕ್ಷಣೆಗಳು'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </>
                      )}

                      {/* View Contact Button - For all types */}
                      <button
                        onClick={(e) => handleViewContact(item, e)}
                        className={`${styles.viewContactButton} ${viewingContacts.has(item.id) ? styles.active : ''}`}
                      >
                        <User size={18} />
                        <span>
                          {currentLanguage === 'en' ? 'View Owner Details' : 'ಮಾಲೀಕರ ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಿ'}
                        </span>
                        {viewingContacts.has(item.id) ? (
                          <ChevronDown size={18} />
                        ) : (
                          <ChevronUp size={18} />
                        )}
                      </button>

                          {/* Contact Details Overlay */}
                          <AnimatePresence mode="wait">
                            {viewingContacts.has(item.id) && (
                              <motion.div
                                key={`overlay-${item.id}`}
                                className={styles.contactOverlay}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{
                                  duration: 0.2,
                                  ease: [0.4, 0, 0.2, 1]
                                }}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleViewContact(item, e);
                                }}
                              >
                                <motion.div
                                  className={styles.contactDetails}
                                  initial={{ y: '100%' }}
                                  animate={{ y: 0 }}
                                  exit={{ y: '100%' }}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 300,
                                    damping: 30,
                                    mass: 0.8
                                  }}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                >
                                <div className={styles.contactHeader}>
                                  <Building2 size={18} />
                                  <h4>{currentLanguage === 'en' ? 'Business Contact' : 'ವ್ಯಾಪಾರ ಸಂಪರ್ಕ'}</h4>
                                  <button
                                    onClick={(e) => handleViewContact(item, e)}
                                    className={styles.closeButton}
                                    aria-label="Close"
                                  >
                                    <X size={20} />
                                  </button>
                                </div>
                              {/* For businesses, show contact details directly from originalData */}
                              {item.type === 'business' && item.originalData && (
                                <div className={styles.contactInfo}>
                                  {/* Owner Name - icon only */}
                                  <div className={styles.contactItem}>
                                    <User size={16} />
                                    <span className={styles.contactValue}>
                                      {item.originalData.ownerName}
                                    </span>
                                  </div>

                                  {/* Phone Numbers - comma separated */}
                                  <div className={styles.contactItem}>
                                    <Phone size={16} />
                                    <span className={styles.contactValue}>
                                      {(() => {
                                        const business = item.originalData;
                                        const phones = new Set<string>();

                                        // Add all available phone numbers
                                        if (business.ownerPhone) phones.add(business.ownerPhone);
                                        if (business.contact?.phone) phones.add(business.contact.phone);
                                        if (business.contact?.whatsapp) phones.add(business.contact.whatsapp);

                                        const phoneList = Array.from(phones);

                                        return phoneList.map((phone, index) => (
                                          <span key={phone}>
                                            <a href={`tel:${phone}`}>{phone}</a>
                                            {index < phoneList.length - 1 && ', '}
                                          </span>
                                        ));
                                      })()}
                                    </span>
                                  </div>

                                  {/* Email - icon only */}
                                  {item.originalData.contact?.email && (
                                    <div className={styles.contactItem}>
                                      <Mail size={16} />
                                      <span className={styles.contactValue}>
                                        <a href={`mailto:${item.originalData.contact.email}`}>
                                          {item.originalData.contact.email}
                                        </a>
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* For products/services, show business details */}
                              {item.type !== 'business' && item.businessId && businessDetails[item.businessId] && (
                                <div className={styles.contactInfo}>
                                  {/* Business Name - with title */}
                                  <div className={styles.contactItem}>
                                    <Building2 size={16} />
                                    <div>
                                      <span className={styles.contactLabel}>
                                        {currentLanguage === 'en' ? 'Business' : 'ವ್ಯಾಪಾರ'}
                                      </span>
                                      <span className={styles.contactValue}>
                                        {businessDetails[item.businessId].businessName}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Owner Name - icon only */}
                                  <div className={styles.contactItem}>
                                    <User size={16} />
                                    <span className={styles.contactValue}>
                                      {businessDetails[item.businessId].ownerName}
                                    </span>
                                  </div>

                                  {/* Phone Numbers - comma separated */}
                                  <div className={styles.contactItem}>
                                    <Phone size={16} />
                                    <span className={styles.contactValue}>
                                      {(() => {
                                        const business = businessDetails[item.businessId];
                                        const phones = new Set<string>();

                                        // Add all available phone numbers
                                        if (business.ownerPhone) phones.add(business.ownerPhone);
                                        if (business.contact.phone) phones.add(business.contact.phone);
                                        if (business.contact.whatsapp) phones.add(business.contact.whatsapp);

                                        const phoneList = Array.from(phones);

                                        return phoneList.map((phone, index) => (
                                          <span key={phone}>
                                            <a href={`tel:${phone}`}>{phone}</a>
                                            {index < phoneList.length - 1 && ', '}
                                          </span>
                                        ));
                                      })()}
                                    </span>
                                  </div>

                                  {/* Email - icon only */}
                                  {businessDetails[item.businessId].contact.email && (
                                    <div className={styles.contactItem}>
                                      <Mail size={16} />
                                      <span className={styles.contactValue}>
                                        <a href={`mailto:${businessDetails[item.businessId].contact.email}`}>
                                          {businessDetails[item.businessId].contact.email}
                                        </a>
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                                </motion.div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Infinite Scroll Section */}
            {loadingMore && (
              <div className={styles.listingsGrid}>
                {[...Array(4)].map((_, index) => (
                  <div key={index} className={styles.skeletonCard}>
                    <div className={styles.skeletonImage}></div>
                    <div className={styles.skeletonContent}>
                      <div className={styles.skeletonTitle}></div>
                      <div className={styles.skeletonDescription}></div>
                      <div className={styles.skeletonDescription} style={{ width: '70%' }}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Observer Target for Infinite Scroll */}
            {hasMore && <div ref={observerTarget} style={{ height: '20px' }}></div>}

            {/* End of Results Message */}
            {!hasMore && items.length > 0 && (
              <div className={styles.endMessage}>
                <div className={styles.endLine}></div>
                <span className={styles.endText}>
                  {currentLanguage === 'en' ? 'You have reached the end' : 'ನೀವು ಕೊನೆಯನ್ನು ತಲುಪಿದ್ದೀರಿ'}
                </span>
                <div className={styles.endLine}></div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Item Detail Drawer */}
      <ItemDetailDrawer
        item={selectedItem}
        isOpen={drawerOpen}
        onClose={handleDrawerClose}
        businessDetails={selectedItem?.businessId ? businessDetails[selectedItem.businessId] : null}
        onViewContact={handleDrawerViewContact}
        viewingContact={drawerViewingContact}
        currentLanguage={currentLanguage}
        getItemPrice={getItemPrice}
      />
    </ContentLayout>
  );
};

export default Marketplace;
