import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Package, Tag, Eye, Phone, Mail, User, Building2, MapPin, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { MarketplaceItem } from '@services/firebase/marketplace';
import styles from './ItemDetailDrawer.module.scss';

interface ItemDetailDrawerProps {
  item: MarketplaceItem | null;
  isOpen: boolean;
  onClose: () => void;
  businessDetails: any;
  onViewContact: () => void;
  viewingContact: boolean;
  currentLanguage: 'en' | 'kn';
  getItemPrice: (item: MarketplaceItem) => string;
}

const ItemDetailDrawer = ({
  item,
  isOpen,
  onClose,
  businessDetails,
  onViewContact,
  viewingContact,
  currentLanguage,
  getItemPrice,
}: ItemDetailDrawerProps) => {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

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

          {/* Drawer */}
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
                {item.type === 'product' ? 'Product' : 'Service'}
              </h2>
              <button onClick={onClose} className={styles.closeButton} aria-label="Close">
                <X size={20} />
              </button>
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
                      {/* Category Badge on Image */}
                      {item.categories && item.categories.length > 0 && (
                        <div className={styles.categoryBadge}>
                          <Tag size={9} />
                          <span>{item.categories[0]}</span>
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
                    <p>{currentLanguage === 'en' ? 'No image' : 'ಚಿತ್ರವಿಲ್ಲ'}</p>
                  </div>
                )}
              </div>

              {/* Details */}
              <div className={styles.details}>
                {/* Title */}
                <h1 className={styles.title}>{item.name}</h1>

                {/* Price */}
                <div className={styles.priceSection}>
                  <span className={styles.price}>{getItemPrice(item)}</span>
                  {(item.inquiryCount || item.views) && (
                    <div className={styles.views}>
                      <Eye size={14} />
                      <span>{item.inquiryCount || item.views}</span>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div className={styles.section}>
                  <h3 className={styles.sectionTitle}>
                    {currentLanguage === 'en' ? 'Description' : 'ವಿವರಣೆ'}
                  </h3>
                  <p className={styles.description}>{item.description}</p>
                </div>

                {/* Specifications - for products only */}
                {item.type === 'product' && item.originalData?.specification && Array.isArray(item.originalData.specification) && item.originalData.specification.length > 0 && (
                  <div className={styles.section}>
                    <h3 className={styles.sectionTitle}>
                      {currentLanguage === 'en' ? 'Specifications' : 'ವಿಶೇಷಣಗಳು'}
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

                {/* View Contact Button */}
                <button
                  onClick={onViewContact}
                  className={styles.viewContactButton}
                >
                  <User size={16} />
                  <span>
                    {currentLanguage === 'en' ? 'View Owner Contact' : 'ಮಾಲೀಕರ ಸಂಪರ್ಕ'}
                  </span>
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
                      transition={{ duration: 0.2 }}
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
              </div>
            </div>
          </motion.div>

          {/* Mobile Bottom Drawer */}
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
                  {item.type === 'product' ? 'Product' : 'Service'}
                </h2>
                <button onClick={onClose} className={styles.closeButton} aria-label="Close">
                  <X size={20} />
                </button>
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
                        {/* Category Badge on Image */}
                        {item.categories && item.categories.length > 0 && (
                          <div className={styles.categoryBadge}>
                            <Tag size={9} />
                            <span>{item.categories[0]}</span>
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
                      <p>{currentLanguage === 'en' ? 'No image' : 'ಚಿತ್ರವಿಲ್ಲ'}</p>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className={styles.details}>
                  {/* Title */}
                  <h1 className={styles.title}>{item.name}</h1>

                  {/* Price */}
                  <div className={styles.priceSection}>
                    <span className={styles.price}>{getItemPrice(item)}</span>
                    {(item.inquiryCount || item.views) && (
                      <div className={styles.views}>
                        <Eye size={14} />
                        <span>{item.inquiryCount || item.views}</span>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div className={styles.section}>
                    <h3 className={styles.sectionTitle}>
                      {currentLanguage === 'en' ? 'Description' : 'ವಿವರಣೆ'}
                    </h3>
                    <p className={styles.description}>{item.description}</p>
                  </div>

                  {/* Specifications - for products only */}
                  {item.type === 'product' && item.originalData?.specification && Array.isArray(item.originalData.specification) && item.originalData.specification.length > 0 && (
                    <div className={styles.section}>
                      <h3 className={styles.sectionTitle}>
                        {currentLanguage === 'en' ? 'Specifications' : 'ವಿಶೇಷಣಗಳು'}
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

                  {/* View Contact Button */}
                  <button
                    onClick={onViewContact}
                    className={styles.viewContactButton}
                  >
                    <User size={16} />
                    <span>
                      {currentLanguage === 'en' ? 'View Owner Contact' : 'ಮಾಲೀಕರ ಸಂಪರ್ಕ'}
                    </span>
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
                        transition={{ duration: 0.2 }}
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
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ItemDetailDrawer;
