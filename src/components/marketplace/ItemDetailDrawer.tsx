import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Package, Phone, Mail, User, Building2, MapPin, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, CheckCircle, Edit2, Star } from 'lucide-react';
import { MarketplaceItem, addRating, getUserRating } from '@services/firebase/marketplace';
import { recordProductView } from '@services/firebase/products';
import { recordServiceView } from '@services/firebase/services';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@hooks/useAuth';
import StarRating from '@components/common/StarRating';
import ShareButton from '@components/common/ShareButton';
import styles from './ItemDetailDrawer.module.scss';

interface ItemDetailDrawerProps {
  item: MarketplaceItem | null;
  isOpen: boolean;
  onClose: () => void;
  businessDetails: any;
  onViewContact: () => void;
  viewingContact: boolean;
  getItemPrice: (item: MarketplaceItem) => string;
}

const ItemDetailDrawer = ({
  item,
  isOpen,
  onClose,
  businessDetails,
  onViewContact,
  viewingContact,
  getItemPrice,
}: ItemDetailDrawerProps) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingSuccess, setRatingSuccess] = useState(false);
  const [showRatingPopover, setShowRatingPopover] = useState(false);
  const ratingButtonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  // Fetch user's existing rating when item changes
  useEffect(() => {
    const fetchUserRating = async () => {
      if (item && user) {
        const rating = await getUserRating(item.id, item.type, user.uid);
        setUserRating(rating);
      } else {
        setUserRating(null);
      }
    };

    if (isOpen) {
      fetchUserRating();
    }
  }, [item, user, isOpen]);

  // Record view when drawer opens
  useEffect(() => {
    const recordView = async () => {
      if (item && user && isOpen) {
        try {
          if (item.type === 'product') {
            await recordProductView(item.id, user.uid);
          } else if (item.type === 'service') {
            await recordServiceView(item.id, user.uid);
          }
        } catch (error) {
          console.error('Error recording view:', error);
        }
      }
    };

    recordView();
  }, [item, user, isOpen]);

  // Handle outside click to close popover
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        showRatingPopover &&
        ratingButtonRef.current &&
        popoverRef.current &&
        !ratingButtonRef.current.contains(event.target as Node) &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setShowRatingPopover(false);
      }
    };

    if (showRatingPopover) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showRatingPopover]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleRatingChange = async (rate: number) => {
    if (!item || !user) return;

    setIsSubmittingRating(true);
    setRatingSuccess(false);
    try {
      await addRating(item.id, item.type, user.uid, rate);
      setUserRating(rate);
      setShowRatingPopover(false); // Close popover
      setRatingSuccess(true);

      // Reset success state after 3 seconds
      setTimeout(() => {
        setRatingSuccess(false);
      }, 3000);
    } catch (error) {
      console.error('Error submitting rating:', error);
    } finally {
      setIsSubmittingRating(false);
    }
  };

  if (!item) return null;

  const hasMultipleImages = item.images && item.images.length > 1;

  const handlePrevImage = () => {
    if (item.images && item.images.length > 0) {
      setSelectedImageIndex((prev) => (prev === 0 ? item.images.length - 1 : prev - 1));
    }
  };

  const handleNextImage = () => {
    if (item.images && item.images.length > 0) {
      setSelectedImageIndex((prev) => (prev === item.images.length - 1 ? 0 : prev + 1));
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className={styles.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          {/* Desktop Side Drawer */}
          {!isMobile && (
            <motion.div
              className={styles.drawer}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 30,
              }}
            >
            {/* Header */}
            <div className={styles.header}>
              <h2 className={styles.headerTitle}>
                {item.type === 'product' ? t('marketplace.type.product') : t('marketplace.type.service')}
              </h2>
              <div className="flex items-center gap-2">
                <button onClick={onClose} className={styles.closeButton} aria-label="Close">
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className={styles.content}>
              {/* Image Gallery */}
              <div className={styles.imageSection}>
                {item.images && item.images.length > 0 ? (
                  <div className={styles.carousel}>
                    <div className={styles.mainImage}>
                      <img
                        src={item.images[selectedImageIndex]}
                        alt={item.name}
                        className={styles.image}
                      />
                      {/* Share Button - Top Right Corner */}
                      <div className={styles.shareButtonOverlay}>
                        <ShareButton
                          shareUrl={`${window.location.origin}/marketplace?tab=${item.type}&itemId=${item.id}&itemType=${item.type}`}
                          title={item.name}
                          iconSize={18}
                        />
                      </div>
                      {hasMultipleImages && (
                        <>
                          <button
                            onClick={handlePrevImage}
                            className={`${styles.carouselButton} ${styles.prevButton}`}
                            aria-label="Previous image"
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <button
                            onClick={handleNextImage}
                            className={`${styles.carouselButton} ${styles.nextButton}`}
                            aria-label="Next image"
                          >
                            <ChevronRight size={20} />
                          </button>
                          <div className={styles.imageIndicator}>
                            {selectedImageIndex + 1} / {item.images.length}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={styles.noImage}>
                    <Package size={48} />
                    <p>{t('marketplace.noImage')}</p>
                  </div>
                )}
              </div>

              {/* Details */}
              <div className={styles.details}>
                {/* Title */}
                <h1 className={styles.title}>{item.name}</h1>

                {/* Price and Rating Row */}
                <div className={styles.priceRatingRow}>
                  <div className={styles.drawerPrice}>{getItemPrice(item)}</div>

                  {/* Rating */}
                  {item.originalData?.customerRating?.average > 0 && (
                    <div className={styles.drawerRatingRow}>
                      <div className={styles.drawerRatingBadge}>
                        {item.originalData.customerRating.average.toFixed(1)}
                        <Star size={10} fill="white" strokeWidth={0} />
                      </div>
                      <span className={styles.drawerRatingCount}>
                        ({item.originalData.customerRating.ratings?.length || 0})
                      </span>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div className={styles.section}>
                  <h3 className={styles.sectionTitle}>
                    {t('marketplace.description')}
                  </h3>
                  <p className={styles.description}>{item.description}</p>
                </div>

                {/* Specifications */}
                {item.originalData?.specification && Array.isArray(item.originalData.specification) && item.originalData.specification.length > 0 && (
                  <div className={styles.section}>
                    <h3 className={styles.sectionTitle}>
                      {t('marketplace.specifications')}
                    </h3>
                    <div className={styles.specifications}>
                      {item.originalData.specification.map((spec: any, index: number) => (
                        <div key={index} className={styles.specItem}>
                          <span className={styles.specKey}>{spec.key}</span>
                          <span className={styles.specValue}>{spec.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Location */}
                {item.originalData?.location && (
                  <div className={styles.locationInfo}>
                    <MapPin size={14} />
                    <span>{item.originalData.location}</span>
                  </div>
                )}

                {/* Contact Owner Button */}
                <button
                  onClick={onViewContact}
                  className={styles.viewContactButton}
                >
                  <Phone size={16} />
                  <span>{t('marketplace.contactOwner')}</span>
                  {viewingContact ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {/* Contact Details (conditionally shown) */}
                <AnimatePresence>
                  {viewingContact && businessDetails && (
                    <motion.div
                      className={styles.contactSection}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                    >
                      <div className={styles.contactInfo}>
                        {/* Business Name */}
                        {businessDetails.businessName && (
                          <div className={styles.contactItem}>
                            <Building2 size={14} />
                            <span className={styles.contactValue}>
                              {businessDetails.businessName}
                            </span>
                          </div>
                        )}

                        {/* Owner Name */}
                        <div className={styles.contactItem}>
                          <User size={14} />
                          <span className={styles.contactValue}>
                            {businessDetails.ownerName}
                          </span>
                        </div>

                        {/* Phone Numbers */}
                        <div className={styles.contactItem}>
                          <Phone size={14} />
                          <span className={styles.contactValue}>
                            {(() => {
                              const phones = new Set<string>();
                              if (businessDetails.ownerPhone) phones.add(businessDetails.ownerPhone);
                              if (businessDetails.contact?.phone) phones.add(businessDetails.contact.phone);
                              if (businessDetails.contact?.whatsapp) phones.add(businessDetails.contact.whatsapp);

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
                        {businessDetails.contact?.email && (
                          <div className={styles.contactItem}>
                            <Mail size={14} />
                            <span className={styles.contactValue}>
                              <a href={`mailto:${businessDetails.contact.email}`}>
                                {businessDetails.contact.email}
                              </a>
                            </span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Collapsible Rating Button */}
                {user && (
                  <div className={styles.ratingButtonContainer}>
                    <button
                      ref={ratingButtonRef}
                      className={`${styles.ratingButton} ${ratingSuccess ? styles.success : ''}`}
                      onClick={() => !ratingSuccess && setShowRatingPopover(!showRatingPopover)}
                      aria-label={t('marketplace.rateThisItem')}
                    >
                      {ratingSuccess ? (
                        <CheckCircle size={22} color="#10b981" fill="#10b981" strokeWidth={2.5} />
                      ) : (
                        <>
                          <Star size={24} fill={userRating ? "#f59e0b" : "none"} color="#f59e0b" strokeWidth={2.5} />
                          <Edit2 size={16} className={styles.editIcon} />
                        </>
                      )}
                    </button>

                    {/* Rating Popover - Horizontal to the left */}
                    <AnimatePresence>
                      {showRatingPopover && !ratingSuccess && (
                        <motion.div
                          ref={popoverRef}
                          className={styles.ratingPopover}
                          initial={{ opacity: 0, scale: 0.8, x: 10 }}
                          animate={{ opacity: 1, scale: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.8, x: 10 }}
                          transition={{ duration: 0.2 }}
                        >
                          <div className={styles.popoverHeader}>
                            {userRating ? t('marketplace.yourRating') : t('marketplace.rateThisItem')}
                          </div>
                          <StarRating
                            rating={userRating || 0}
                            onChange={handleRatingChange}
                            disabled={isSubmittingRating}
                            size={24}
                            showLabel={false}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
          )}

          {/* Mobile Bottom Drawer */}
          {isMobile && (
            <motion.div
              className={styles.mobileDrawer}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 30,
              }}
            >
            {/* Drag Handle */}
            <div className={styles.dragHandle}>
              <div className={styles.handleBar} />
            </div>

            {/* Mobile Content - Same as desktop but scrollable */}
            <div className={styles.mobileContent}>
              {/* Header */}
              <div className={styles.mobileHeader}>
                <h2 className={styles.headerTitle}>
                  {item.type === 'product' ? t('marketplace.type.product') : t('marketplace.type.service')}
                </h2>
                <div className="flex items-center gap-2">
                  <button onClick={onClose} className={styles.closeButton} aria-label="Close">
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* Reuse same content structure */}
              <div className={styles.content}>
                {/* Image Gallery */}
                <div className={styles.imageSection}>
                  {item.images && item.images.length > 0 ? (
                    <div className={styles.carousel}>
                      <div className={styles.mainImage}>
                        <img
                          src={item.images[selectedImageIndex]}
                          alt={item.name}
                          className={styles.image}
                        />
                        {/* Share Button - Top Right Corner */}
                        <div className={styles.shareButtonOverlay}>
                          <ShareButton
                            shareUrl={`${window.location.origin}/marketplace?tab=${item.type}&itemId=${item.id}&itemType=${item.type}`}
                            title={item.name}
                            iconSize={18}
                          />
                        </div>
                        {/* Rating on Image - Bottom Left */}
                        {item.originalData?.customerRating?.average > 0 && (
                          <div className={styles.imageRatingBadge}>
                            ⭐ {item.originalData.customerRating.average.toFixed(1)} ({item.originalData.customerRating.ratings?.length || 0})
                          </div>
                        )}
                        {hasMultipleImages && (
                          <>
                            <button
                              onClick={handlePrevImage}
                              className={`${styles.carouselButton} ${styles.prevButton}`}
                              aria-label="Previous image"
                            >
                              <ChevronLeft size={20} />
                            </button>
                            <button
                              onClick={handleNextImage}
                              className={`${styles.carouselButton} ${styles.nextButton}`}
                              aria-label="Next image"
                            >
                              <ChevronRight size={20} />
                            </button>
                            <div className={styles.imageIndicator}>
                              {selectedImageIndex + 1} / {item.images.length}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className={styles.noImage}>
                      <Package size={48} />
                      <p>{t('marketplace.noImage')}</p>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className={styles.details}>
                  {/* Title */}
                  <h1 className={styles.title}>{item.name}</h1>

                  {/* Price and Rating Row */}
                  <div className={styles.priceRatingRow}>
                    <div className={styles.drawerPrice}>{getItemPrice(item)}</div>

                    {/* Rating */}
                    {item.originalData?.customerRating?.average > 0 && (
                      <div className={styles.drawerRatingRow}>
                        <div className={styles.drawerRatingBadge}>
                          {item.originalData.customerRating.average.toFixed(1)}
                          <Star size={10} fill="white" strokeWidth={0} />
                        </div>
                        <span className={styles.drawerRatingCount}>
                          ({item.originalData.customerRating.ratings?.length || 0})
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div className={styles.section}>
                    <h3 className={styles.sectionTitle}>
                      {t('marketplace.description')}
                    </h3>
                    <p className={styles.description}>{item.description}</p>
                  </div>

                  {/* Specifications */}
                  {item.originalData?.specification && Array.isArray(item.originalData.specification) && item.originalData.specification.length > 0 && (
                    <div className={styles.section}>
                      <h3 className={styles.sectionTitle}>
                        {t('marketplace.specifications')}
                      </h3>
                      <div className={styles.specifications}>
                        {item.originalData.specification.map((spec: any, index: number) => (
                          <div key={index} className={styles.specItem}>
                            <span className={styles.specKey}>{spec.key}</span>
                            <span className={styles.specValue}>{spec.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Location */}
                  {item.originalData?.location && (
                    <div className={styles.locationInfo}>
                      <MapPin size={14} />
                      <span>{item.originalData.location}</span>
                    </div>
                  )}

                  {/* Contact Owner Button */}
                  <button
                    onClick={onViewContact}
                    className={styles.viewContactButton}
                  >
                    <Phone size={14} />
                    <span>{t('marketplace.contactOwner')}</span>
                    {viewingContact ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {/* Contact Details (conditionally shown) */}
                  <AnimatePresence>
                    {viewingContact && businessDetails && (
                      <motion.div
                        className={styles.contactSection}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                      >
                        <div className={styles.contactInfo}>
                          {/* Business Name */}
                          {businessDetails.businessName && (
                            <div className={styles.contactItem}>
                              <Building2 size={14} />
                              <span className={styles.contactValue}>
                                {businessDetails.businessName}
                              </span>
                            </div>
                          )}

                          {/* Owner Name */}
                          <div className={styles.contactItem}>
                            <User size={14} />
                            <span className={styles.contactValue}>
                              {businessDetails.ownerName}
                            </span>
                          </div>

                          {/* Phone Numbers */}
                          <div className={styles.contactItem}>
                            <Phone size={14} />
                            <span className={styles.contactValue}>
                              {(() => {
                                const phones = new Set<string>();
                                if (businessDetails.ownerPhone) phones.add(businessDetails.ownerPhone);
                                if (businessDetails.contact?.phone) phones.add(businessDetails.contact.phone);
                                if (businessDetails.contact?.whatsapp) phones.add(businessDetails.contact.whatsapp);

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
                          {businessDetails.contact?.email && (
                            <div className={styles.contactItem}>
                              <Mail size={14} />
                              <span className={styles.contactValue}>
                                <a href={`mailto:${businessDetails.contact.email}`}>
                                  {businessDetails.contact.email}
                                </a>
                              </span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Collapsible Rating Button */}
                  {user && (
                    <div className={styles.ratingButtonContainer}>
                      <button
                        className={`${styles.ratingButton} ${ratingSuccess ? styles.success : ''}`}
                        onClick={() => !ratingSuccess && setShowRatingPopover(!showRatingPopover)}
                        aria-label={t('marketplace.rateThisItem')}
                      >
                        {ratingSuccess ? (
                          <CheckCircle size={22} color="#10b981" fill="#10b981" strokeWidth={2.5} />
                        ) : (
                          <>
                            <Star size={24} fill={userRating ? "#f59e0b" : "none"} color="#f59e0b" strokeWidth={2.5} />
                            <Edit2 size={16} className={styles.editIcon} />
                          </>
                        )}
                      </button>

                      {/* Rating Popover - Horizontal to the left */}
                      <AnimatePresence>
                        {showRatingPopover && !ratingSuccess && (
                          <motion.div
                            ref={popoverRef}
                            className={styles.ratingPopover}
                            initial={{ opacity: 0, scale: 0.8, x: 10 }}
                            animate={{ opacity: 1, scale: 1, x: 0 }}
                            exit={{ opacity: 0, scale: 0.8, x: 10 }}
                            transition={{ duration: 0.2 }}
                          >
                            <div className={styles.popoverHeader}>
                              {userRating ? t('marketplace.yourRating') : t('marketplace.rateThisItem')}
                            </div>
                            <StarRating
                              rating={userRating || 0}
                              onChange={handleRatingChange}
                              disabled={isSubmittingRating}
                              size={24}
                              showLabel={false}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
          )}
        </>
      )}
    </AnimatePresence>
  );
};

export default ItemDetailDrawer;
