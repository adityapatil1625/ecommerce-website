import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Filter, MapPin, IndianRupee, Eye, Tag, Package, ShoppingBag } from 'lucide-react';
import { motion } from 'framer-motion';
import { getMarketplaceProducts } from '@services/firebase/products';
import { Product } from '@/types/business';
import { getBusiness } from '@services/firebase/business';
import Loading from '@components/common/Loading';
import ContentLayout from '@components/common/ContentLayout';
import styles from './Marketplace.module.scss';

interface ProductWithBusiness extends Product {
  businessName?: string;
  businessLocation?: string;
}

const MarketplaceProducts = () => {
  const { t, i18n } = useTranslation();
  const [products, setProducts] = useState<ProductWithBusiness[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<ProductWithBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);

  const currentLanguage = i18n.language as 'en' | 'kn';

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [searchQuery, selectedCategory, products]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const productsData = await getMarketplaceProducts();

      // Fetch business details for each product
      const productsWithBusiness = await Promise.all(
        productsData.map(async (product) => {
          try {
            const business = await getBusiness(product.businessId);
            return {
              ...product,
              businessName: business?.businessName || 'Unknown Business',
              businessLocation: business?.address?.village || 'Unknown Location',
            };
          } catch (error) {
            console.error('Error fetching business:', error);
            return {
              ...product,
              businessName: 'Unknown Business',
              businessLocation: 'Unknown Location',
            };
          }
        })
      );

      setProducts(productsWithBusiness);
      setFilteredProducts(productsWithBusiness);

      // Extract unique categories
      const uniqueCategories = Array.from(
        new Set(productsWithBusiness.flatMap((p) => p.categories || []))
      ).sort();
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = () => {
    let filtered = [...products];

    // Category filter
    if (selectedCategory) {
      filtered = filtered.filter((product) =>
        product.categories?.includes(selectedCategory)
      );
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (product) =>
          product.name.toLowerCase().includes(query) ||
          product.description.toLowerCase().includes(query) ||
          product.tags?.some((tag) => tag.toLowerCase().includes(query)) ||
          product.businessName?.toLowerCase().includes(query) ||
          product.businessLocation?.toLowerCase().includes(query)
      );
    }

    setFilteredProducts(filtered);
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
                ? 'Discover local products and services from Humnabad businesses'
                : 'ಹುಮನಾಬಾದ ವ್ಯಾಪಾರಗಳಿಂದ ಸ್ಥಳೀಯ ಉತ್ಪನ್ನಗಳು ಮತ್ತು ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ'}
            </p>
          </div>
        </div>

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
              ? `${filteredProducts.length} ${
                  filteredProducts.length === 1 ? 'product' : 'products'
                } found`
              : `${filteredProducts.length} ಉತ್ಪನ್ನಗಳು ಕಂಡುಬಂದಿವೆ`}
          </p>
        </div>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <Package size={64} />
            </div>
            <h3>
              {currentLanguage === 'en' ? 'No products found' : 'ಯಾವುದೇ ಉತ್ಪನ್ನಗಳು ಕಂಡುಬಂದಿಲ್ಲ'}
            </h3>
            <p>
              {currentLanguage === 'en'
                ? 'Try adjusting your search or filters'
                : 'ನಿಮ್ಮ ಹುಡುಕಾಟ ಅಥವಾ ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಸರಿಹೊಂದಿಸಲು ಪ್ರಯತ್ನಿಸಿ'}
            </p>
          </div>
        ) : (
          <div className={styles.listingsGrid}>
            {filteredProducts.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
                <Link to={`/products/${product.id}`} className={styles.listingCard}>
                  {/* Image */}
                  <div className={styles.imageContainer}>
                    {product.images && product.images.length > 0 ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className={styles.image}
                      />
                    ) : (
                      <div className={styles.noImage}>
                        <Package size={48} />
                      </div>
                    )}
                    {product.inquiryCount > 0 && (
                      <div className={styles.inquiryBadge}>
                        <Eye size={12} />
                        <span>{product.inquiryCount}</span>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className={styles.content}>
                    {/* Categories */}
                    {product.categories && product.categories.length > 0 && (
                      <div className={styles.category}>
                        {product.categories[0]}
                      </div>
                    )}

                    <h3 className={styles.title}>{product.name}</h3>

                    <p className={styles.description}>
                      {product.description.length > 100
                        ? `${product.description.substring(0, 100)}...`
                        : product.description}
                    </p>

                    <div className={styles.meta}>
                      <div className={styles.location}>
                        <MapPin size={14} />
                        <span>{product.businessLocation}</span>
                      </div>
                      <div className={styles.business}>
                        <ShoppingBag size={14} />
                        <span>{product.businessName}</span>
                      </div>
                    </div>

                    <div className={styles.footer}>
                      <div className={styles.price}>
                        {product.priceRange ? (
                          <>
                            <IndianRupee size={18} />
                            <span>
                              {product.priceRange.min.toLocaleString('en-IN')}
                              {product.priceRange.max &&
                                product.priceRange.max !== product.priceRange.min &&
                                ` - ${product.priceRange.max.toLocaleString('en-IN')}`}
                            </span>
                          </>
                        ) : (
                          <span className={styles.contactPrice}>
                            {currentLanguage === 'en' ? 'Contact for price' : 'ಬೆಲೆಗಾಗಿ ಸಂಪರ್ಕಿಸಿ'}
                          </span>
                        )}
                      </div>
                    </div>

                    {product.tags && product.tags.length > 0 && (
                      <div className={styles.tags}>
                        {product.tags.slice(0, 3).map((tag, i) => (
                          <span key={i} className={styles.tag}>
                            {tag}
                          </span>
                        ))}
                        {product.tags.length > 3 && (
                          <span className={styles.tag}>+{product.tags.length - 3}</span>
                        )}
                      </div>
                    )}
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </ContentLayout>
  );
};

export default MarketplaceProducts;
