import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Filter, Plus, MapPin, IndianRupee, Eye, Tag, Briefcase, ArrowRight, Home } from 'lucide-react';
import { motion } from 'framer-motion';
import { getApprovedListings } from '@services/firebase/marketplace';
import { Listing, MarketplaceCategory } from '@/types/marketplace';
import { UserRole } from '@/types/enums';
import { useAuth } from '@hooks/useAuth';
import Loading from '@components/common/Loading';
import styles from './Marketplace.module.scss';

const CATEGORIES: { value: MarketplaceCategory; label: { en: string; kn: string } }[] = [
  { value: 'products', label: { en: 'Products', kn: 'ಉತ್ಪನ್ನಗಳು' } },
  { value: 'services', label: { en: 'Services', kn: 'ಸೇವೆಗಳು' } },
  { value: 'local-goods', label: { en: 'Local Goods', kn: 'ಸ್ಥಳೀಯ ಸರಕುಗಳು' } },
  { value: 'other', label: { en: 'Other', kn: 'ಇತರೆ' } },
];

const Marketplace = () => {
  const { t, i18n } = useTranslation();
  const { user, userProfile } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [filteredListings, setFilteredListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MarketplaceCategory | ''>('');
  const [showFilters, setShowFilters] = useState(false);

  const currentLanguage = i18n.language as 'en' | 'kn';

  useEffect(() => {
    fetchListings();
  }, []);

  useEffect(() => {
    filterListings();
  }, [searchQuery, selectedCategory, listings]);

  const fetchListings = async () => {
    try {
      setLoading(true);
      const data = await getApprovedListings();
      setListings(data);
      setFilteredListings(data);
    } catch (error) {
      console.error('Error fetching listings:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterListings = () => {
    let filtered = [...listings];

    // Category filter
    if (selectedCategory) {
      filtered = filtered.filter((listing) => listing.category === selectedCategory);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (listing) =>
          listing.title.toLowerCase().includes(query) ||
          listing.description.toLowerCase().includes(query) ||
          listing.tags.some((tag) => tag.toLowerCase().includes(query)) ||
          listing.sellerVillage.toLowerCase().includes(query)
      );
    }

    setFilteredListings(filtered);
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <div className={styles.container}>
      {/* Floating Back to Home Button */}
      <Link
        to="/"
        className="hidden md:flex fixed bottom-6 right-6 z-40 items-center gap-2 px-5 py-3 bg-blue-900 text-white rounded-full shadow-lg hover:bg-blue-950 hover:shadow-xl transition-all"
      >
        <Home className="text-base" />
        <span className="font-medium">Home</span>
      </Link>

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1>{currentLanguage === 'en' ? 'Marketplace' : 'ಮಾರುಕಟ್ಟೆ'}</h1>
          <p>
            {currentLanguage === 'en'
              ? 'Discover local products and services'
              : 'ಸ್ಥಳೀಯ ಉತ್ಪನ್ನಗಳು ಮತ್ತು ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ'}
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
      {user && userProfile?.role !== UserRole.BUSINESS_OWNER && (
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
              currentLanguage === 'en' ? 'Search products, services...' : 'ಉತ್ಪನ್ನಗಳು, ಸೇವೆಗಳನ್ನು ಹುಡುಕಿ...'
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
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`${styles.categoryChip} ${selectedCategory === cat.value ? styles.active : ''}`}
              >
                {cat.label[currentLanguage]}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Results Count */}
      <div className={styles.resultsInfo}>
        <p>
          {currentLanguage === 'en'
            ? `${filteredListings.length} ${filteredListings.length === 1 ? 'listing' : 'listings'} found`
            : `${filteredListings.length} ಪಟ್ಟಿಗಳು ಕಂಡುಬಂದಿವೆ`}
        </p>
      </div>

      {/* Listings Grid */}
      {filteredListings.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📦</div>
          <h3>{currentLanguage === 'en' ? 'No listings found' : 'ಯಾವುದೇ ಪಟ್ಟಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ'}</h3>
          <p>
            {currentLanguage === 'en'
              ? 'Try adjusting your search or filters'
              : 'ನಿಮ್ಮ ಹುಡುಕಾಟ ಅಥವಾ ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಸರಿಹೊಂದಿಸಲು ಪ್ರಯತ್ನಿಸಿ'}
          </p>
        </div>
      ) : (
        <div className={styles.listingsGrid}>
          {filteredListings.map((listing, index) => (
            <motion.div
              key={listing.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <Link to={`/marketplace/${listing.id}`} className={styles.listingCard}>
                {/* Image */}
                <div className={styles.imageContainer}>
                  {listing.images.length > 0 ? (
                    <img src={listing.images[0]} alt={listing.title} className={styles.image} />
                  ) : (
                    <div className={styles.noImage}>
                      <Tag size={48} />
                    </div>
                  )}
                  {!listing.isAvailable && (
                    <div className={styles.soldBadge}>
                      {currentLanguage === 'en' ? 'SOLD' : 'ಮಾರಾಟವಾಗಿದೆ'}
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className={styles.content}>
                  <div className={styles.category}>
                    {CATEGORIES.find((c) => c.value === listing.category)?.label[currentLanguage]}
                  </div>

                  <h3 className={styles.title}>{listing.title}</h3>

                  <p className={styles.description}>
                    {listing.description.length > 100
                      ? `${listing.description.substring(0, 100)}...`
                      : listing.description}
                  </p>

                  <div className={styles.meta}>
                    <div className={styles.location}>
                      <MapPin size={14} />
                      <span>{listing.sellerVillage}</span>
                    </div>
                    <div className={styles.views}>
                      <Eye size={14} />
                      <span>{listing.views}</span>
                    </div>
                  </div>

                  <div className={styles.footer}>
                    <div className={styles.price}>
                      {listing.price !== null ? (
                        <>
                          <IndianRupee size={18} />
                          <span>{listing.price.toLocaleString('en-IN')}</span>
                        </>
                      ) : (
                        <span className={styles.contactPrice}>
                          {currentLanguage === 'en' ? 'Contact for price' : 'ಬೆಲೆಗಾಗಿ ಸಂಪರ್ಕಿಸಿ'}
                        </span>
                      )}
                    </div>
                    <div className={styles.seller}>{listing.sellerName}</div>
                  </div>

                  {listing.tags.length > 0 && (
                    <div className={styles.tags}>
                      {listing.tags.slice(0, 3).map((tag, i) => (
                        <span key={i} className={styles.tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Marketplace;
