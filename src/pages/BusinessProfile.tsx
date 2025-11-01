import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Tag, Briefcase, Package, ArrowLeft, User, Phone, Mail, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getBusiness } from '@services/firebase/business';
import { getUnifiedMarketplaceItems, MarketplaceItem } from '@services/firebase/marketplace';
import { Business } from '@/types/business';
import Loading from '@components/common/Loading';
import ContentLayout from '@components/common/ContentLayout';
import styles from './BusinessProfile.module.scss';

const BusinessProfile = () => {
  const { businessId } = useParams<{ businessId: string }>();
  const { t, i18n } = useTranslation();
  const [business, setBusiness] = useState<Business | null>(null);
  const [products, setProducts] = useState<MarketplaceItem[]>([]);
  const [services, setServices] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showContactDetails, setShowContactDetails] = useState(false);

  const currentLanguage = i18n.language as 'en' | 'kn';

  useEffect(() => {
    if (businessId) {
      fetchBusinessData();
    }
  }, [businessId]);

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

  const getBusinessInitials = (businessName: string) => {
    return businessName
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .substring(0, 2);
  };

  const getItemPrice = (item: MarketplaceItem) => {
    if (!item.price) {
      return currentLanguage === 'en' ? 'Contact for price' : 'ಬೆಲೆಗಾಗಿ ಸಂಪರ್ಕಿಸಿ';
    }

    if (typeof item.price === 'number') {
      return `₹${item.price.toLocaleString('en-IN')}`;
    }

    if (typeof item.price === 'object' && 'min' in item.price) {
      return `₹${item.price.min.toLocaleString('en-IN')} - ₹${item.price.max.toLocaleString('en-IN')}`;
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

            {/* Contact CTA */}
            <button
              onClick={handleContactClick}
              className={`${styles.contactCta} ${showContactDetails ? styles.active : ''}`}
            >
              <User size={18} />
              <span>
                {currentLanguage === 'en' ? 'Contact Owner' : 'ಮಾಲೀಕರನ್ನು ಸಂಪರ್ಕಿಸಿ'}
              </span>
              {showContactDetails ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>

            {/* Contact Details Overlay */}
            <AnimatePresence>
              {showContactDetails && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className={styles.contactDetails}
                >
                  {/* Owner Name */}
                  <div className={styles.contactItem}>
                    <User size={16} />
                    <span className={styles.contactValue}>{business.ownerName}</span>
                  </div>

                  {/* Phone Numbers */}
                  <div className={styles.contactItem}>
                    <Phone size={16} />
                    <span className={styles.contactValue}>
                      {(() => {
                        const phones = new Set<string>();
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

                  {/* Email */}
                  {business.contact?.email && (
                    <div className={styles.contactItem}>
                      <Mail size={16} />
                      <span className={styles.contactValue}>
                        <a href={`mailto:${business.contact.email}`}>{business.contact.email}</a>
                      </span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Products Section */}
        {products.length > 0 && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <Package size={24} />
              {currentLanguage === 'en' ? 'Products' : 'ಉತ್ಪನ್ನಗಳು'}
            </h2>
            <div className={styles.itemsGrid}>
              {products.map((item) => (
                <div key={item.id} className={styles.itemCard}>
                  <div className={styles.imageContainer}>
                    {item.images.length > 0 ? (
                      <img src={item.images[0]} alt={item.name} className={styles.image} />
                    ) : (
                      <div className={styles.noImage}>
                        <Package size={48} />
                      </div>
                    )}
                    {item.categories && item.categories.length > 0 && (
                      <div className={styles.categoryBadgeImage}>
                        {item.categories[0]}
                      </div>
                    )}
                  </div>
                  <div className={styles.content}>
                    <h3 className={styles.title}>{item.name}</h3>
                    <p className={styles.description}>
                      {item.description.length > 100
                        ? `${item.description.substring(0, 100)}...`
                        : item.description}
                    </p>
                    <div className={styles.price}>{getItemPrice(item)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Services Section */}
        {services.length > 0 && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <Tag size={24} />
              {currentLanguage === 'en' ? 'Services' : 'ಸೇವೆಗಳು'}
            </h2>
            <div className={styles.itemsGrid}>
              {services.map((item) => (
                <div key={item.id} className={styles.itemCard}>
                  <div className={styles.imageContainer}>
                    {item.images.length > 0 ? (
                      <img src={item.images[0]} alt={item.name} className={styles.image} />
                    ) : (
                      <div className={styles.noImage}>
                        <Tag size={48} />
                      </div>
                    )}
                    {item.categories && item.categories.length > 0 && (
                      <div className={styles.categoryBadgeImage}>
                        {item.categories[0]}
                      </div>
                    )}
                  </div>
                  <div className={styles.content}>
                    <h3 className={styles.title}>{item.name}</h3>
                    <p className={styles.description}>
                      {item.description.length > 100
                        ? `${item.description.substring(0, 100)}...`
                        : item.description}
                    </p>
                    <div className={styles.price}>{getItemPrice(item)}</div>
                  </div>
                </div>
              ))}
            </div>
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
