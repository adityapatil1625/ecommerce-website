import { useState } from 'react';
import FeedCard from '@components/feed/FeedCard';
import AdBanner from '@components/ads/AdBanner';
import { mockFeeds } from '@data/mockFeeds';
import styles from './Home.module.scss';

type FeedFilter = 'all' | 'post' | 'event' | 'announcement' | 'image';

const Home = () => {
  const [feeds] = useState(mockFeeds);
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('all');
  const [adsSidebarDismissed, setAdsSidebarDismissed] = useState(false);

  const filters: { label: string; value: FeedFilter }[] = [
    { label: 'All', value: 'all' },
    { label: 'Posts', value: 'post' },
    { label: 'Events', value: 'event' },
    { label: 'Announcements', value: 'announcement' },
    { label: 'Media', value: 'image' },
  ];

  const filteredFeeds = feeds.filter((feed) => {
    if (activeFilter === 'all') return true;
    return feed.type === activeFilter;
  });

  const handleDismissAllAds = () => {
    setAdsSidebarDismissed(true);
    // Store preference in localStorage
    localStorage.setItem('humnabad-ads-dismissed', 'true');
  };

  return (
    <div className={styles.homePage}>
      <div className={`${styles.container} ${adsSidebarDismissed ? styles.fullWidth : ''}`}>
        {/* Category Filter Chips */}
        <div className={styles.filterChips}>
          {filters.map((filter) => (
            <button
              key={filter.value}
              className={`${styles.chip} ${activeFilter === filter.value ? styles.active : ''}`}
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Feed Timeline */}
        <div className={styles.feedTimeline}>
          {/* Main Feed Column */}
          <div className={styles.feedColumn}>
            {filteredFeeds.map((feed) => (
              <FeedCard key={feed.id} feed={feed} />
            ))}
          </div>

          {/* Sidebar - Desktop only, dismissible */}
          {!adsSidebarDismissed && (
            <aside className={styles.sidebar}>
              <div className={styles.sidebarHeader}>
                <h3 className={styles.sidebarTitle}>Sponsored</h3>
                <button
                  className={styles.dismissAllBtn}
                  onClick={handleDismissAllAds}
                  aria-label="Hide all ads"
                  title="Hide all advertisements"
                >
                  Hide Ads ✕
                </button>
              </div>

              <AdBanner
                size="card"
                position="sidebar"
                imageUrl="/ad-slot-available.svg"
                title="Ad Slot #1 Available"
                description="Reach 1000+ Humnabad residents daily. Premium sidebar placement."
                ctaText="Book This Slot"
                ctaUrl="mailto:advertise@humnabad.com?subject=Ad Slot 1 Inquiry"
                dismissible={false}
              />

              <AdBanner
                size="card"
                position="sidebar"
                imageUrl="/ad-slot-available.svg"
                title="Ad Slot #2 Available"
                description="High visibility desktop placement for your local business."
                ctaText="Book This Slot"
                ctaUrl="mailto:advertise@humnabad.com?subject=Ad Slot 2 Inquiry"
                dismissible={false}
              />

              <div className={styles.adInfo}>
                <p className={styles.adInfoText}>
                  💡 Tip: Post your business in our Marketplace for free! Ads are for premium visibility.
                </p>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};

export default Home;
