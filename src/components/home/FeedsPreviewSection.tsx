import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Link } from 'react-router-dom';
import { HiOutlineNewspaper, HiOutlineArrowRight, HiOutlineClock } from 'react-icons/hi2';
import styles from './FeedsPreviewSection.module.scss';

const FeedsPreviewSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  // Mock feed items - will be replaced with real data
  const feeds = [
    {
      id: 1,
      title: 'Veerabhadreshwar Temple Annual Festival Dates Announced',
      excerpt: 'The famous 12-day Jatra Mahotsav will commence from January 26th this year...',
      date: '2 days ago',
      category: 'Events',
    },
    {
      id: 2,
      title: 'New Infrastructure Developments in NH 50 Corridor',
      excerpt: 'Several new commercial establishments and service centers being developed...',
      date: '1 week ago',
      category: 'Development',
    },
    {
      id: 3,
      title: 'Cultural Music Program by Renowned Artists',
      excerpt: 'Classical music performances scheduled at Manik Prabhu Devasthanam...',
      date: '2 weeks ago',
      category: 'Culture',
    },
  ];

  return (
    <section className={styles.feedsSection} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <div className={styles.titleWrapper}>
            <HiOutlineNewspaper className={styles.headerIcon} />
            <h2 className={styles.sectionTitle}>Latest News & Updates</h2>
          </div>
          <p className={styles.sectionSubtitle}>
            Stay updated with the latest happenings in Humnabad
          </p>
        </motion.div>

        {/* Timeline style feed preview */}
        <div className={styles.feedsTimeline}>
          {feeds.map((feed, index) => (
            <motion.div
              key={feed.id}
              className={styles.feedItem}
              initial={{ opacity: 0, x: -30 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6, delay: index * 0.15 }}
            >
              <div className={styles.feedDot} />
              <div className={styles.feedContent}>
                <div className={styles.feedMeta}>
                  <span className={styles.feedCategory}>{feed.category}</span>
                  <span className={styles.feedDate}>
                    <HiOutlineClock />
                    {feed.date}
                  </span>
                </div>
                <h3 className={styles.feedTitle}>{feed.title}</h3>
                <p className={styles.feedExcerpt}>{feed.excerpt}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          className={styles.ctaContainer}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <Link to="/feeds" className={styles.viewAllBtn}>
            View All Updates
            <HiOutlineArrowRight />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default FeedsPreviewSection;
