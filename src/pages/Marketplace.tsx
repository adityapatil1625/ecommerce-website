import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Filter, MapPin, IndianRupee, Eye, Tag, Package, ShoppingBag, Briefcase, ArrowRight, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { getUnifiedMarketplaceItems, MarketplaceItem } from '@services/firebase/marketplace';
import { UserRole } from '@/types/enums';
import { useAuth } from '@hooks/useAuth';
import Loading from '@components/common/Loading';
import ContentLayout from '@components/common/ContentLayout';
import styles from './Marketplace.module.scss';

const Marketplace = () => {
  const { t, i18n } = useTranslation();
  const { user, userProfile } = useAuth();
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const observerTarget = useRef(null);

  const currentLanguage = i18n.language as 'en' | 'kn';

  useEffect(() => {
    fetchItems(true);
  }, []);

  useEffect(() => {
    // Extract unique categories from items
    const uniqueCategories = Array.from(
      new Set(items.flatMap((item) => item.categories || []))
    ).sort();
    setCategories(uniqueCategories);
  }, [items]);

  const fetchItems = async (reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      } else {
        setLoadingMore(true);
      }

      const result = await getUnifiedMarketplaceItems({
        pageSize: 20,
        category: selectedCategory || undefined,
        searchQuery: searchQuery || undefined,
      });

      if (reset) {
        setItems(result.items);
      } else {
        setItems((prev) => [...prev, ...result.items]);
      }

      setHasMore(result.hasMore);
    } catch (error) {
      console.error('Error fetching marketplace items:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems(true);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory]);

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
      if (item.price.max && item.price.max !== item.price.min) {
        return `₹${item.price.min.toLocaleString('en-IN')} - ₹${item.price.max.toLocaleString('en-IN')}`;
      }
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
      case 'listing':
        return `/marketplace/${item.id}`;
      default:
        return '#';
    }
  };

  const getItemTypeBadge = (type: string) => {
    const badges = {
      product: { label: currentLanguage === 'en' ? 'Product' : 'ಉತ್ಪನ್ನ', color: 'bg-blue-100 text-blue-700' },
      service: { label: currentLanguage === 'en' ? 'Service' : 'ಸೇವೆ', color: 'bg-green-100 text-green-700' },
      business: { label: currentLanguage === 'en' ? 'Business' : 'ವ್ಯಾಪಾರ', color: 'bg-purple-100 text-purple-700' },
      listing: { label: currentLanguage === 'en' ? 'Listing' : 'ಪಟ್ಟಿ', color: 'bg-orange-100 text-orange-700' },
    };
    return badges[type as keyof typeof badges] || badges.listing;
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <ContentLayout>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerContent}>
            <h1>{currentLanguage === 'en' ? 'Marketplace' : 'ಮಾರುಕಟ್ಟೆ'}</h1>
            <p>
              {currentLanguage === 'en'
                ? 'Discover local products, services, and businesses'
                : 'ಸ್ಥಳೀಯ ಉತ್ಪನ್ನಗಳು, ಸೇವೆಗಳು ಮತ್ತು ವ್ಯಾಪಾರಗಳನ್ನು ಅನ್ವೇಷಿಸಿ'}
            </p>
          </div>
          {user && userProfile?.role === UserRole.BUSINESS_OWNER && (
            <Link to="/marketplace/create" className={styles.createButton}>
              <Plus />
              <span>{currentLanguage === 'en' ? 'Create Listing' : 'ಪಟ್ಟಿಯನ್ನು ರಚಿಸಿ'}</span>
            </Link>
          )}
        </div>

        {/* Business Registration CTA - Show for non-business users */}
        {user && user?.role !== UserRole.ADMIN && (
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

        {/* Search and Filters */}
        <div className={styles.searchSection}>
          <div className={styles.searchBar}>
            <Search className={styles.searchIcon} />
            <input
              type="text"
              placeholder={
                currentLanguage === 'en'
                  ? 'Search products, services, businesses...'
                  : 'ಉತ್ಪನ್ನಗಳು, ಸೇವೆಗಳು, ವ್ಯಾಪಾರಗಳನ್ನು ಹುಡುಕಿ...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`${styles.filterButton} ${showFilters ? styles.active : ''}`}
          >
            <Filter />
            <span>{currentLanguage === 'en' ? 'Filters' : 'ಫಿಲ್ಟರ್‌ಗಳು'}</span>
          </button>
        </div>

        {/* Filter Options */}
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={styles.filterOptions}
          >
            <div className={styles.categoryFilters}>
              <button
                onClick={() => setSelectedCategory('')}
                className={`${styles.categoryChip} ${selectedCategory === '' ? styles.active : ''}`}
              >
                {currentLanguage === 'en' ? 'All' : 'ಎಲ್ಲಾ'}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`${styles.categoryChip} ${selectedCategory === cat ? styles.active : ''}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Results Count */}
        <div className={styles.resultsInfo}>
          <p>
            {currentLanguage === 'en'
              ? `${items.length} ${items.length === 1 ? 'item' : 'items'} found`
              : `${items.length} ಐಟಂಗಳು ಕಂಡುಬಂದಿವೆ`}
          </p>
        </div>

        {/* Items Grid */}
        {items.length === 0 ? (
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
                const typeBadge = getItemTypeBadge(item.type);
                return (
                  <motion.div
                    key={`${item.type}-${item.id}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.02 }}
                  >
                    <Link to={getItemLink(item)} className={styles.listingCard}>
                      {/* Image */}
                      <div className={styles.imageContainer}>
                        {item.images.length > 0 ? (
                          <img src={item.images[0]} alt={item.name} className={styles.image} />
                        ) : (
                          <div className={styles.noImage}>
                            {item.type === 'business' ? <Briefcase size={48} /> : <Package size={48} />}
                          </div>
                        )}
                        {/* Type Badge */}
                        <div className={`${styles.typeBadge} ${typeBadge.color}`}>
                          {typeBadge.label}
                        </div>
                      </div>

                      {/* Content */}
                      <div className={styles.content}>
                        {item.categories && item.categories.length > 0 && (
                          <div className={styles.category}>{item.categories[0]}</div>
                        )}

                        <h3 className={styles.title}>{item.name || item.title}</h3>

                        <p className={styles.description}>
                          {item.description.length > 100
                            ? `${item.description.substring(0, 100)}...`
                            : item.description}
                        </p>

                        <div className={styles.meta}>
                          <div className={styles.location}>
                            <MapPin size={14} />
                            <span>{item.location}</span>
                          </div>
                          {(item.inquiryCount || item.views) && (
                            <div className={styles.views}>
                              <Eye size={14} />
                              <span>{item.inquiryCount || item.views}</span>
                            </div>
                          )}
                        </div>

                        <div className={styles.footer}>
                          <div className={styles.price}>{getItemPrice(item)}</div>
                          {item.businessName && item.type !== 'business' && (
                            <div className={styles.seller}>
                              <ShoppingBag size={12} />
                              <span>{item.businessName}</span>
                            </div>
                          )}
                        </div>

                        {item.tags && item.tags.length > 0 && (
                          <div className={styles.tags}>
                            {item.tags.slice(0, 3).map((tag, i) => (
                              <span key={i} className={styles.tag}>
                                {tag}
                              </span>
                            ))}
                            {item.tags.length > 3 && (
                              <span className={styles.tag}>+{item.tags.length - 3}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* Infinite Scroll Trigger */}
            {hasMore && (
              <div ref={observerTarget} className={styles.loadingMore}>
                {loadingMore && <Loading />}
              </div>
            )}
          </>
        )}
      </div>
    </ContentLayout>
  );
};

export default Marketplace;
