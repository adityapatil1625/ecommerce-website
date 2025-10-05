import { useState, useEffect } from 'react';
import FeedCard from '@components/feed/FeedCard';
import AdBanner from '@components/ads/AdBanner';
import { mockFeeds } from '@data/mockFeeds';
import { getPosts } from '@services/firebase/firestore';
import { Post } from '@/types/post';
import { FeedPost, FeedType } from '@/types/feed';
import styles from './Home.module.scss';

type FeedFilter = 'all' | 'post' | 'event' | 'announcement' | 'image';

const Home = () => {
  const [feeds, setFeeds] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('all');
  // Disabling the Ads banner for MVP, re-think this feature later and enable if needed
  const [adsSidebarDismissed, setAdsSidebarDismissed] = useState(true);

  // Convert Post to FeedPost
  const convertPostToFeed = (post: Post): FeedPost => {
    // Map PostType to FeedType
    let feedType: FeedType = 'text';
    if (post.type === 'event') feedType = 'event';
    else if (post.type === 'announcement') feedType = 'announcement';
    else if (post.media && post.media.length > 0) feedType = 'image';

    return {
      id: post.id,
      type: feedType,
      title: post.title || undefined,
      content: post.content,
      author: {
        id: post.authorId,
        name: post.authorName,
        avatar: post.authorPhoto || undefined,
        role: post.isOfficial ? 'Admin' : 'Community Member',
      },
      media: post.media?.map((url) => ({
        type: 'image' as const,
        url,
      })),
      tags: post.tags,
      location: post.location || undefined,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      likes: post.likes,
      comments: 0, // TODO: fetch actual comment count
      shares: post.shares,
      isVerified: post.isOfficial,
      isPinned: post.isPinned,
    };
  };

  // Fetch posts from Firestore on mount
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        const posts = await getPosts(20);
        const feedPosts = posts.map(convertPostToFeed);
        // Combine Firestore posts (first) with mock feeds (after) for testing
        setFeeds([...feedPosts, ...mockFeeds]);
      } catch (error) {
        console.error('Error fetching posts:', error);
        // On error, fallback to mock feeds only
        setFeeds(mockFeeds);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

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
            {loading ? (
              <div className={styles.loadingState}>
                <p>Loading posts...</p>
              </div>
            ) : filteredFeeds.length === 0 ? (
              <div className={styles.emptyState}>
                <p>No posts found</p>
              </div>
            ) : (
              filteredFeeds.map((feed) => (
                <FeedCard key={feed.id} feed={feed} />
              ))
            )}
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
