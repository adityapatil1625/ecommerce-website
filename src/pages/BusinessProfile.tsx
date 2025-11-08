import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Tag, Briefcase, Package, ArrowLeft, User, Phone, Mail, ChevronDown, ChevronUp, Eye, Info, CheckCircle, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getBusiness, addOrUpdateBusinessRating } from '@services/firebase/business';
import { getUnifiedMarketplaceItems, MarketplaceItem } from '@services/firebase/marketplace';
import { Business } from '@/types/business';
import { useAuth } from '@hooks/useAuth';
import Loading from '@components/common/Loading';
import ContentLayout from '@components/common/ContentLayout';
import StarRating from '@components/common/StarRating';
import styles from './BusinessProfile.module.scss';
import marketplaceStyles from './Marketplace.module.scss';

type OfferingsTab = 'products' | 'services';

const BusinessProfile = () => {
  const { businessId } = useParams<{ businessId: string }>();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);
  const [products, setProducts] = useState<MarketplaceItem[]>([]);
  const [services, setServices] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showContactDetails, setShowContactDetails] = useState(false);
  const [selectedTab, setSelectedTab] = useState<OfferingsTab>('products');
  const [descriptionTooltipId, setDescriptionTooltipId] = useState<string | null>(null);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingSuccess, setRatingSuccess] = useState(false);

  const currentLanguage = i18n.language as 'en' | 'kn';

  useEffect(() => {
    if (businessId) {
      fetchBusinessData();
    }
  }, [businessId]);

  // Fetch user's existing rating when business loads
  useEffect(() => {
    const fetchUserRating = async () => {
      if (business && user) {
        const ratings = business.customerRating?.ratings || [];
        const existingRating = ratings.find((r: any) => r.userId === user.uid);
        setUserRating(existingRating ? existingRating.rate : null);
      } else {
        setUserRating(null);
      }
    };

    fetchUserRating();
  }, [business, user]);

  // Auto-switch to services tab if products is empty
  useEffect(() => {
    if (!loading && products.length === 0 && services.length > 0) {
      setSelectedTab('services');
    }
  }, [loading, products.length, services.length]);

  const fetchBusinessData = async () => {
    try {
      setLoading(true);

      // Fetch business details
      const businessData = await getBusiness(businessId!);
      setBusiness(businessData);

      // Fetch products from this business
      const productsResult = await getUnifiedMarketplaceItems({
        type: 'product',
        pageSize: 100,
      });
      const businessProducts = productsResult.items.filter(
        item => item.businessId === businessId
      );
      setProducts(businessProducts);

      // Fetch services from this business
      const servicesResult = await getUnifiedMarketplaceItems({
        type: 'service',
        pageSize: 100,
      });
      const businessServices = servicesResult.items.filter(
        item => item.businessId === businessId
      );
      setServices(businessServices);
    } catch (error) {
      console.error('Error fetching business data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContactClick = () => {
    setShowContactDetails(!showContactDetails);
    // TODO: Record enquiry
  };

  const handleRatingChange = async (rate: number) => {
    if (!businessId || !user) return;

    setIsSubmittingRating(true);
    setRatingSuccess(false);
    try {
      await addOrUpdateBusinessRating(businessId, user.uid, rate);
      setUserRating(rate);
      setRatingSuccess(true);

      // Refresh business data to get updated average
      const updatedBusiness = await getBusiness(businessId);
      setBusiness(updatedBusiness);

      // Hide success message after 3 seconds
      setTimeout(() => {
        setRatingSuccess(false);
      }, 3000);
    } catch (error) {
      console.error('Error submitting rating:', error);
    } finally {
      setIsSubmittingRating(false);
    }
  };

  const getBusinessInitials = (businessName: string) => {
    return businessName
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .substring(0, 2);
  };

  const needsTooltip = (item: MarketplaceItem) => {
    return item.description && item.description.length > 100;
  };

  const getItemPrice = (item: MarketplaceItem) => {
    if (!item.price) {
      return currentLanguage === 'en' ? 'Contact for price' : 'ಬೆಲೆಗಾಗಿ ಸಂಪರ್ಕಿಸಿ';
    }

    if (typeof item.price === 'number') {
      return `₹${item.price.toLocaleString('en-IN')}`;
    }

    if (typeof item.price === 'object' && 'min' in item.price && item.price.min !== undefined) {
      // Always show range if both min and max exist
      if (item.price.max && item.price.max > item.price.min) {
        return `₹${item.price.min.toLocaleString('en-IN')} - ${item.price.max.toLocaleString('en-IN')}`;
      }
      // If only min or both are same, show single value
      return `₹${item.price.min.toLocaleString('en-IN')}`;
    }

    return currentLanguage === 'en' ? 'Contact for price' : 'ಬೆಲೆಗಾಗಿ ಸಂಪರ್ಕಿಸಿ';
  };

  if (loading) {
    return (
      <ContentLayout>
        <div className={styles.loadingState}>
          <div className={styles.businessLoadingAnimation}>
            <div className={styles.loadingInitials}>
              {businessId && getBusinessInitials(businessId.toUpperCase())}
            </div>
            <div className={styles.loadingText}>
              {currentLanguage === 'en' ? 'Loading business details...' : 'ವ್ಯಾಪಾರ ವಿವರಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...'}
            </div>
          </div>
        </div>
      </ContentLayout>
    );
  }

  if (!business) {
    return (
      <ContentLayout>
        <div className={styles.errorState}>
          <h2>{currentLanguage === 'en' ? 'Business not found' : 'ವ್ಯಾಪಾರ ಕಂಡುಬಂದಿಲ್ಲ'}</h2>
          <Link to="/marketplace?tab=business" className={styles.backLink}>
            <ArrowLeft size={16} />
            {currentLanguage === 'en' ? 'Back to Marketplace' : 'ಮಾರುಕಟ್ಟೆಗೆ ಹಿಂತಿರುಗಿ'}
          </Link>
        </div>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout>
      <div className={styles.container}>
        {/* Back Button */}
        <Link to="/marketplace?tab=business" className={styles.backButton}>
          <ArrowLeft size={18} />
          <span>{currentLanguage === 'en' ? 'Back to Marketplace' : 'ಮಾರುಕಟ್ಟೆಗೆ ಹಿಂತಿರುಗಿ'}</span>
        </Link>

        {/* Business Header */}
        <div className={styles.businessHeader}>
          <div className={styles.businessBanner}>
            {business.businessName ? (
              <div className={styles.businessInitials}>
                {getBusinessInitials(business.businessName)}
              </div>
            ) : (
              <div className={styles.noImage}>
                <Briefcase size={64} />
              </div>
            )}
          </div>

          <div className={styles.businessInfo}>
            <div className={styles.businessTitle}>
              <h1>
                {business.businessName}
                <svg className={styles.verifiedCheckmark} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </h1>
            </div>

            {/* Categories */}
            {business.approvedCategories && business.approvedCategories.length > 0 && (
              <div className={styles.categories}>
                {business.approvedCategories.map((category, index) => (
                  <span key={index} className={styles.categoryBadge}>
                    <Tag size={14} />
                    {category}
                  </span>
                ))}
              </div>
            )}

            {/* Address */}
            {business.address && (
              <div className={styles.address}>
                <MapPin size={16} />
                <span>
                  {[
                    business.address.street,
                    business.address.area,
                    business.address.town,
                    business.address.city,
                    business.address.state,
                    business.address.pincode
                  ].filter(Boolean).join(', ')}
                </span>
              </div>
            )}

            {/* Business Rating Section */}
            <div className={styles.businessRatingsContainer}>
              {/* Average Rating Display */}
              {business.customerRating?.average > 0 && (
                <div className={styles.compactRatingBadge}>
                  <Star size={16} fill="#f59e0b" color="#f59e0b" />
                  <span className={styles.ratingScore}>
                    {business.customerRating.average.toFixed(1)}/5
                  </span>
                  <span className={styles.ratingCount}>
                    ({business.customerRating.ratings?.length || 0})
                  </span>
                </div>
              )}

              {/* User Rating Section */}
              {user && (
                <div className={styles.compactUserRating}>
                  <span className={styles.compactRatingLabel}>
                    {userRating ? t('marketplace.yourRating') : t('marketplace.rateThisBusiness')}:
                  </span>
                  <StarRating
                    rating={userRating || 0}
                    onChange={handleRatingChange}
                    disabled={isSubmittingRating}
                    size={18}
                    showLabel={false}
                  />
                  {ratingSuccess && (
                    <motion.span
                      className={styles.inlineSuccessMessage}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <CheckCircle size={14} />
                    </motion.span>
                  )}
                </div>
              )}
            </div>

            {/* Contact CTA */}
            <button
              onClick={handleContactClick}
              className={`${styles.contactCta} ${showContactDetails ? styles.active : ''}`}
            >
              <User size={16} />
              <span>
                {currentLanguage === 'en' ? 'View Owner Details' : 'ಮಾಲೀಕರ ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಿ'}
              </span>
              {showContactDetails ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>

            {/* Contact Details Accordion */}
            <AnimatePresence initial={false}>
              {showContactDetails && (
                <motion.div
                  initial="collapsed"
                  animate="open"
                  exit="collapsed"
                  variants={{
                    open: { opacity: 1, height: 'auto', marginTop: '0.875rem' },
                    collapsed: { opacity: 0, height: 0, marginTop: 0 }
                  }}
                  transition={{
                    duration: 0.3,
                    ease: [0.04, 0.62, 0.23, 0.98]
                  }}
                  style={{ overflow: 'hidden' }}
                  className={styles.contactDetails}
                >
                  {/* Owner Name */}
                  <div className={styles.contactItem}>
                    <div className={styles.contactLabel}>
                      <User size={16} />
                      <span>{currentLanguage === 'en' ? 'Owner Name' : 'ಮಾಲೀಕರ ಹೆಸರು'}</span>
                    </div>
                    <div className={styles.contactValue}>{business.ownerName}</div>
                  </div>

                  {/* Phone Numbers */}
                  <div className={styles.contactItem}>
                    <div className={styles.contactLabel}>
                      <Phone size={16} />
                      <span>{currentLanguage === 'en' ? 'Phone' : 'ದೂರವಾಣಿ'}</span>
                    </div>
                    <div className={styles.contactValue}>
                      {(() => {
                        const phones = new Set<string>();
                        if (business.ownerPhone) phones.add(business.ownerPhone);
                        if (business.contact?.phone) phones.add(business.contact.phone);
                        if (business.contact?.whatsapp) phones.add(business.contact.whatsapp);
                        const phoneList = Array.from(phones);
                        return phoneList.map((phone, index) => (
                          <div key={phone}>
                            <a href={`tel:${phone}`}>{phone}</a>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>

                  {/* Email */}
                  {business.contact?.email && (
                    <div className={styles.contactItem}>
                      <div className={styles.contactLabel}>
                        <Mail size={16} />
                        <span>{currentLanguage === 'en' ? 'Email' : 'ಇಮೇಲ್'}</span>
                      </div>
                      <div className={styles.contactValue}>
                        <a href={`mailto:${business.contact.email}`}>{business.contact.email}</a>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Products & Services Tabs */}
        {(products.length > 0 || services.length > 0) && (
          <div className={styles.section}>
            <div className={styles.offeringsTabs}>
              <button
                onClick={() => setSelectedTab('products')}
                className={`${styles.offeringsTab} ${selectedTab === 'products' ? styles.active : ''}`}
                disabled={products.length === 0}
              >
                <Package size={18} />
                <span>
                  {currentLanguage === 'en' ? 'Products' : 'ಉತ್ಪನ್ನಗಳು'} ({products.length})
                </span>
              </button>
              <button
                onClick={() => setSelectedTab('services')}
                className={`${styles.offeringsTab} ${selectedTab === 'services' ? styles.active : ''}`}
                disabled={services.length === 0}
              >
                <Tag size={18} />
                <span>
                  {currentLanguage === 'en' ? 'Services' : 'ಸೇವೆಗಳು'} ({services.length})
                </span>
              </button>
            </div>

            {/* Products Tab Content */}
            {selectedTab === 'products' && (
              <AnimatePresence mode="wait">
                {products.length > 0 ? (
            <motion.div
              key="products"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className={marketplaceStyles.listingsGrid}
            >
              {products.map((item) => (
                <div key={item.id} className={marketplaceStyles.listingCard}>
                  {/* Image */}
                  <div className={marketplaceStyles.imageContainer}>
                    {item.images.length > 0 ? (
                      <img src={item.images[0]} alt={item.name} className={marketplaceStyles.image} />
                    ) : (
                      <div className={marketplaceStyles.noImage}>
                        <Package size={48} />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className={marketplaceStyles.content}>
                    <h3 className={marketplaceStyles.title}>{item.name || item.title}</h3>

                    <div className={marketplaceStyles.descriptionWrapper}>
                      <p className={marketplaceStyles.description}>
                        {item.description}
                      </p>
                      {needsTooltip(item) && (
                        <div
                          className={marketplaceStyles.infoIconWrapper}
                          onMouseEnter={() => setDescriptionTooltipId(item.id)}
                          onMouseLeave={() => setDescriptionTooltipId(null)}
                        >
                          <Info size={14} className={marketplaceStyles.infoIcon} />
                          {descriptionTooltipId === item.id && (
                            <div className={marketplaceStyles.descriptionTooltip}>
                              <div className={marketplaceStyles.tooltipTitle}>{item.name}</div>
                              <div className={marketplaceStyles.tooltipDescription}>{item.description}</div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className={marketplaceStyles.footer}>
                      <div className={marketplaceStyles.price}>{getItemPrice(item)}</div>
                      {(item.inquiryCount || item.views) && (
                        <div className={marketplaceStyles.views}>
                          <Eye size={13} />
                          <span>
                            {item.inquiryCount || item.views}{' '}
                            {currentLanguage === 'en' ? 'views' : 'ವೀಕ್ಷಣೆಗಳು'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
                ) : (
                  <motion.div
                    key="products-empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={styles.emptyState}
                  >
                    <Package size={48} />
                    <p>
                      {currentLanguage === 'en'
                        ? 'No products available yet'
                        : 'ಇನ್ನೂ ಯಾವುದೇ ಉತ್ಪನ್ನಗಳು ಲಭ್ಯವಿಲ್ಲ'}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            )}

            {/* Services Tab Content */}
            {selectedTab === 'services' && (
              <AnimatePresence mode="wait">
                {services.length > 0 ? (
            <motion.div
              key="services"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className={marketplaceStyles.listingsGrid}
            >
              {services.map((item) => (
                <div key={item.id} className={marketplaceStyles.listingCard}>
                  {/* Image */}
                  <div className={marketplaceStyles.imageContainer}>
                    {item.images.length > 0 ? (
                      <img src={item.images[0]} alt={item.name} className={marketplaceStyles.image} />
                    ) : (
                      <div className={marketplaceStyles.noImage}>
                        <Tag size={48} />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className={marketplaceStyles.content}>
                    <h3 className={marketplaceStyles.title}>{item.name || item.title}</h3>

                    <div className={marketplaceStyles.descriptionWrapper}>
                      <p className={marketplaceStyles.description}>
                        {item.description}
                      </p>
                      {needsTooltip(item) && (
                        <div
                          className={marketplaceStyles.infoIconWrapper}
                          onMouseEnter={() => setDescriptionTooltipId(item.id)}
                          onMouseLeave={() => setDescriptionTooltipId(null)}
                        >
                          <Info size={14} className={marketplaceStyles.infoIcon} />
                          {descriptionTooltipId === item.id && (
                            <div className={marketplaceStyles.descriptionTooltip}>
                              <div className={marketplaceStyles.tooltipTitle}>{item.name}</div>
                              <div className={marketplaceStyles.tooltipDescription}>{item.description}</div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className={marketplaceStyles.footer}>
                      <div className={marketplaceStyles.price}>{getItemPrice(item)}</div>
                      {(item.inquiryCount || item.views) && (
                        <div className={marketplaceStyles.views}>
                          <Eye size={13} />
                          <span>
                            {item.inquiryCount || item.views}{' '}
                            {currentLanguage === 'en' ? 'views' : 'ವೀಕ್ಷಣೆಗಳು'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
                ) : (
                  <motion.div
                    key="services-empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={styles.emptyState}
                  >
                    <Tag size={48} />
                    <p>
                      {currentLanguage === 'en'
                        ? 'No services available yet'
                        : 'ಇನ್ನೂ ಯಾವುದೇ ಸೇವೆಗಳು ಲಭ್ಯವಿಲ್ಲ'}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        )}

        {products.length === 0 && services.length === 0 && (
          <div className={styles.emptyState}>
            <Package size={48} />
            <p>
              {currentLanguage === 'en'
                ? 'No products or services available yet'
                : 'ಇನ್ನೂ ಯಾವುದೇ ಉತ್ಪನ್ನಗಳು ಅಥವಾ ಸೇವೆಗಳು ಲಭ್ಯವಿಲ್ಲ'}
            </p>
          </div>
        )}
      </div>
    </ContentLayout>
  );
};

export default BusinessProfile;
