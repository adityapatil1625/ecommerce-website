import { useState } from 'react';
import { HiOutlineAdjustmentsHorizontal } from 'react-icons/hi2';
import FeedCard from '@components/feed/FeedCard';
import { mockFeeds } from '@data/mockFeeds';
import styles from './Home.module.scss';

type FeedFilter = 'all' | 'post' | 'event' | 'announcement' | 'image';

const Home = () => {
  const [feeds] = useState(mockFeeds);
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('all');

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

  return (
    <div className={styles.homePage}>
      <div className={styles.container}>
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
          <div className={styles.feedColumn}>
            {filteredFeeds.map((feed) => (
              <FeedCard key={feed.id} feed={feed} />
            ))}
          </div>

          {/* Sidebar - for larger screens */}
          <aside className={styles.sidebar}>
            <div className={styles.sidebarCard}>
              <h3 className={styles.sidebarTitle}>Trending Topics</h3>
              <div className={styles.topicList}>
                <a href="/feeds?tag=festival" className={styles.topicItem}>
                  <span className={styles.topicTag}>#festival</span>
                  <span className={styles.topicCount}>234 posts</span>
                </a>
                <a href="/feeds?tag=community" className={styles.topicItem}>
                  <span className={styles.topicTag}>#community</span>
                  <span className={styles.topicCount}>189 posts</span>
                </a>
                <a href="/feeds?tag=food" className={styles.topicItem}>
                  <span className={styles.topicTag}>#food</span>
                  <span className={styles.topicCount}>156 posts</span>
                </a>
                <a href="/feeds?tag=heritage" className={styles.topicItem}>
                  <span className={styles.topicTag}>#heritage</span>
                  <span className={styles.topicCount}>143 posts</span>
                </a>
              </div>
            </div>

            <div className={styles.sidebarCard}>
              <h3 className={styles.sidebarTitle}>Quick Links</h3>
              <div className={styles.linkList}>
                <a href="/about" className={styles.linkItem}>About Humnabad</a>
                <a href="/villages" className={styles.linkItem}>Villages</a>
                <a href="/places" className={styles.linkItem}>Places to Visit</a>
                <a href="/contact" className={styles.linkItem}>Contact Us</a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Home;
