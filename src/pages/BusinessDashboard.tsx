import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  Package,
  Eye,
  Phone,
  Edit,
  Trash2,
  CheckCircle,
  Clock,
  XCircle,
  MoreVertical,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { UserRole } from '@/types/enums';
import { getUserListings, deleteListing, markListingAsSold } from '@services/firebase/marketplace';
import { Listing } from '@/types/marketplace';
import RequireAuth from '@components/common/RequireAuth';
import Loading from '@components/common/Loading';
import styles from './BusinessDashboard.module.scss';

const BusinessDashboard = () => {
  const { user, userProfile, loading: authLoading } = useAuth();
  const { i18n } = useTranslation();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const currentLanguage = i18n.language as 'en' | 'kn';

  useEffect(() => {
    if (user && userProfile?.role === UserRole.BUSINESS_OWNER) {
      fetchListings();
    }
  }, [user, userProfile]);

  const fetchListings = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const data = await getUserListings(user.uid);
      setListings(data);
    } catch (error) {
      console.error('Error fetching listings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (listingId: string) => {
    if (!user) return;

    if (!confirm(currentLanguage === 'en' ? 'Are you sure you want to delete this listing?' : 'ಈ ಪಟ್ಟಿಯನ್ನು ಅಳಿಸಲು ನೀವು ಖಚಿತವಾಗಿ ಬಯಸುವಿರಾ?')) {
      return;
    }

    try {
      await deleteListing(listingId, user.uid);
      setListings(listings.filter((l) => l.id !== listingId));
    } catch (error) {
      console.error('Error deleting listing:', error);
      alert(currentLanguage === 'en' ? 'Failed to delete listing' : 'ಪಟ್ಟಿಯನ್ನು ಅಳಿಸಲು ವಿಫಲವಾಗಿದೆ');
    }
  };

  const handleMarkAsSold = async (listingId: string) => {
    if (!user) return;

    try {
      await markListingAsSold(listingId, user.uid);
      setListings(
        listings.map((l) =>
          l.id === listingId ? { ...l, status: 'sold', isAvailable: false } : l
        )
      );
    } catch (error) {
      console.error('Error marking as sold:', error);
      alert(currentLanguage === 'en' ? 'Failed to mark as sold' : 'ಮಾರಾಟವಾಗಿದೆ ಎಂದು ಗುರುತಿಸಲು ವಿಫಲವಾಗಿದೆ');
    }
  };

  if (authLoading) {
    return <Loading />;
  }

  if (!user) {
    return <RequireAuth type="login" />;
  }

  if (userProfile?.role !== UserRole.BUSINESS_OWNER) {
    return <RequireAuth type="business_owner" />;
  }

  const stats = {
    total: listings.length,
    pending: listings.filter((l) => l.status === 'pending').length,
    approved: listings.filter((l) => l.status === 'approved' && l.isAvailable).length,
    sold: listings.filter((l) => l.status === 'sold').length,
    totalViews: listings.reduce((sum, l) => sum + l.views, 0),
    totalContacts: listings.reduce((sum, l) => sum + l.contacts, 0),
  };

  const getStatusBadge = (status: string, isAvailable: boolean) => {
    if (status === 'sold' || !isAvailable) {
      return (
        <span className={`${styles.badge} ${styles.sold}`}>
          <CheckCircle size={14} />
          {currentLanguage === 'en' ? 'Sold' : 'ಮಾರಾಟವಾಗಿದೆ'}
        </span>
      );
    }

    switch (status) {
      case 'approved':
        return (
          <span className={`${styles.badge} ${styles.approved}`}>
            <CheckCircle size={14} />
            {currentLanguage === 'en' ? 'Active' : 'ಸಕ್ರಿಯ'}
          </span>
        );
      case 'pending':
        return (
          <span className={`${styles.badge} ${styles.pending}`}>
            <Clock size={14} />
            {currentLanguage === 'en' ? 'Pending' : 'ಬಾಕಿ ಉಳಿದಿದೆ'}
          </span>
        );
      case 'rejected':
        return (
          <span className={`${styles.badge} ${styles.rejected}`}>
            <XCircle size={14} />
            {currentLanguage === 'en' ? 'Rejected' : 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ'}
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1>{currentLanguage === 'en' ? 'Business Dashboard' : 'ವ್ಯಾಪಾರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್'}</h1>
          <p>{currentLanguage === 'en' ? 'Manage your marketplace listings' : 'ನಿಮ್ಮ ಮಾರುಕಟ್ಟೆ ಪಟ್ಟಿಗಳನ್ನು ನಿರ್ವಹಿಸಿ'}</p>
        </div>
        <Link to="/marketplace/create" className={styles.createButton}>
          <Plus />
          <span>{currentLanguage === 'en' ? 'New Listing' : 'ಹೊಸ ಪಟ್ಟಿ'}</span>
        </Link>
      </div>

      {/* Stats */}
      <div className={styles.stats}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <Package />
          </div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats.total}</div>
            <div className={styles.statLabel}>{currentLanguage === 'en' ? 'Total Listings' : 'ಒಟ್ಟು ಪಟ್ಟಿಗಳು'}</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <CheckCircle />
          </div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats.approved}</div>
            <div className={styles.statLabel}>{currentLanguage === 'en' ? 'Active' : 'ಸಕ್ರಿಯ'}</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <Eye />
          </div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats.totalViews}</div>
            <div className={styles.statLabel}>{currentLanguage === 'en' ? 'Total Views' : 'ಒಟ್ಟು ವೀಕ್ಷಣೆಗಳು'}</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <Phone />
          </div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats.totalContacts}</div>
            <div className={styles.statLabel}>{currentLanguage === 'en' ? 'Contacts' : 'ಸಂಪರ್ಕಗಳು'}</div>
          </div>
        </div>
      </div>

      {/* Listings */}
      {loading ? (
        <Loading />
      ) : listings.length === 0 ? (
        <div className={styles.emptyState}>
          <Package size={64} />
          <h3>{currentLanguage === 'en' ? 'No listings yet' : 'ಇನ್ನೂ ಯಾವುದೇ ಪಟ್ಟಿಗಳಿಲ್ಲ'}</h3>
          <p>
            {currentLanguage === 'en'
              ? 'Create your first marketplace listing to start selling'
              : 'ಮಾರಾಟ ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಮೊದಲ ಮಾರುಕಟ್ಟೆ ಪಟ್ಟಿಯನ್ನು ರಚಿಸಿ'}
          </p>
          <Link to="/marketplace/create" className={styles.emptyButton}>
            {currentLanguage === 'en' ? 'Create First Listing' : 'ಮೊದಲ ಪಟ್ಟಿಯನ್ನು ರಚಿಸಿ'}
          </Link>
        </div>
      ) : (
        <div className={styles.listingsSection}>
          <h2>{currentLanguage === 'en' ? 'Your Listings' : 'ನಿಮ್ಮ ಪಟ್ಟಿಗಳು'}</h2>
          <div className={styles.listingsGrid}>
            {listings.map((listing) => (
              <div key={listing.id} className={styles.listingCard}>
                <div className={styles.listingImage}>
                  {listing.images.length > 0 ? (
                    <img src={listing.images[0]} alt={listing.title} />
                  ) : (
                    <div className={styles.noImage}>
                      <Package size={32} />
                    </div>
                  )}
                </div>

                <div className={styles.listingContent}>
                  <div className={styles.listingHeader}>
                    <h3>{listing.title}</h3>
                    {getStatusBadge(listing.status, listing.isAvailable)}
                  </div>

                  <p className={styles.listingDescription}>
                    {listing.description.length > 80
                      ? `${listing.description.substring(0, 80)}...`
                      : listing.description}
                  </p>

                  <div className={styles.listingStats}>
                    <div className={styles.stat}>
                      <Eye size={16} />
                      <span>{listing.views}</span>
                    </div>
                    <div className={styles.stat}>
                      <Phone size={16} />
                      <span>{listing.contacts}</span>
                    </div>
                    <div className={styles.stat}>
                      <TrendingUp size={16} />
                      <span>
                        {listing.price
                          ? `₹${listing.price.toLocaleString('en-IN')}`
                          : currentLanguage === 'en'
                          ? 'Contact'
                          : 'ಸಂಪರ್ಕಿಸಿ'}
                      </span>
                    </div>
                  </div>

                  <div className={styles.listingActions}>
                    <Link to={`/marketplace/${listing.id}`} className={styles.actionButton}>
                      <Eye size={16} />
                      {currentLanguage === 'en' ? 'View' : 'ವೀಕ್ಷಿಸಿ'}
                    </Link>

                    {listing.status === 'approved' && listing.isAvailable && (
                      <button
                        onClick={() => handleMarkAsSold(listing.id)}
                        className={`${styles.actionButton} ${styles.soldButton}`}
                      >
                        <CheckCircle size={16} />
                        {currentLanguage === 'en' ? 'Mark Sold' : 'ಮಾರಾಟವಾಗಿದೆ'}
                      </button>
                    )}

                    <button
                      onClick={() => handleDelete(listing.id)}
                      className={`${styles.actionButton} ${styles.deleteButton}`}
                    >
                      <Trash2 size={16} />
                      {currentLanguage === 'en' ? 'Delete' : 'ಅಳಿಸಿ'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BusinessDashboard;
