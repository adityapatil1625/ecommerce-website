import type { FeedPost, FeedCategory } from '@/types/feed';
import type { SortOption } from '@/components/feed/FeedControls';

/**
 * Filter feeds by category
 */
export const filterFeedsByCategory = (
  feeds: FeedPost[],
  category: 'all' | FeedCategory
): FeedPost[] => {
  if (category === 'all') {
    return feeds;
  }
  return feeds.filter((feed) => feed.category === category);
};

/**
 * Check if announcement is expired
 */
export const isAnnouncementExpired = (feed: FeedPost): boolean => {
  if (feed.category !== 'announcement' || !feed.announcementDetails?.expiryDate) {
    return false;
  }

  const now = new Date();
  const expiryDate = feed.announcementDetails.expiryDate.toDate();
  return expiryDate.getTime() <= now.getTime();
};

/**
 * Filter out expired announcements
 */
export const filterExpiredAnnouncements = (feeds: FeedPost[]): FeedPost[] => {
  return feeds.filter((feed) => !isAnnouncementExpired(feed));
};

/**
 * Sort feeds based on selected option
 */
export const sortFeeds = (feeds: FeedPost[], sortOption: SortOption): FeedPost[] => {
  const sortedFeeds = [...feeds];

  switch (sortOption) {
    case 'newest':
      return sortedFeeds.sort((a, b) => {
        const timeA = a.createdAt.toMillis();
        const timeB = b.createdAt.toMillis();
        return timeB - timeA; // Newest first
      });

    case 'mostLiked':
      return sortedFeeds.sort((a, b) => {
        return b.likes - a.likes; // Most liked first
      });

    case 'eventsByDate':
      return sortedFeeds.sort((a, b) => {
        // Events first, sorted by start date
        if (a.category === 'event' && b.category === 'event') {
          const startA = a.eventDetails?.startDate.toMillis() || 0;
          const startB = b.eventDetails?.startDate.toMillis() || 0;
          return startA - startB; // Earliest event first
        }

        if (a.category === 'event' && b.category !== 'event') {
          return -1; // Events come first
        }

        if (a.category !== 'event' && b.category === 'event') {
          return 1; // Events come first
        }

        // For non-events, sort by creation date
        const timeA = a.createdAt.toMillis();
        const timeB = b.createdAt.toMillis();
        return timeB - timeA;
      });

    case 'endingSoon':
      return sortedFeeds.sort((a, b) => {
        // Events first, sorted by end date (ending soonest first)
        if (a.category === 'event' && b.category === 'event') {
          const now = Date.now();
          const endA = a.eventDetails?.endDate.toMillis() || Infinity;
          const endB = b.eventDetails?.endDate.toMillis() || Infinity;

          // Filter out past events
          const isAPast = endA < now;
          const isBPast = endB < now;

          if (isAPast && !isBPast) return 1;
          if (!isAPast && isBPast) return -1;
          if (isAPast && isBPast) return endB - endA; // Past events, newest last

          return endA - endB; // Upcoming events, ending soonest first
        }

        if (a.category === 'event' && b.category !== 'event') {
          return -1; // Events come first
        }

        if (a.category !== 'event' && b.category === 'event') {
          return 1; // Events come first
        }

        // For non-events, sort by creation date
        const timeA = a.createdAt.toMillis();
        const timeB = b.createdAt.toMillis();
        return timeB - timeA;
      });

    default:
      return sortedFeeds;
  }
};

/**
 * Apply pinned posts to top
 */
export const applyPinnedPosts = (feeds: FeedPost[]): FeedPost[] => {
  const pinned = feeds.filter((feed) => feed.isPinned);
  const unpinned = feeds.filter((feed) => !feed.isPinned);
  return [...pinned, ...unpinned];
};

/**
 * Main function to process feeds with filtering, sorting, and pinning
 */
export const processFeeds = (
  feeds: FeedPost[],
  category: 'all' | FeedCategory,
  sortOption: SortOption
): FeedPost[] => {
  // Step 1: Filter expired announcements
  let processedFeeds = filterExpiredAnnouncements(feeds);

  // Step 2: Filter by category
  processedFeeds = filterFeedsByCategory(processedFeeds, category);

  // Step 3: Sort feeds
  processedFeeds = sortFeeds(processedFeeds, sortOption);

  // Step 4: Apply pinned posts to top
  processedFeeds = applyPinnedPosts(processedFeeds);

  return processedFeeds;
};
