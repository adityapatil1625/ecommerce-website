import type { FeedPost, FeedCategory, FeedType } from '@/types/feed';
import type { SortOption } from '@/components/feed/FeedControls';
import type { Post } from '@/types/post';

/**
 * Convert Post to FeedPost
 */
export const convertPostToFeed = (post: Post): FeedPost => {
  let feedType: FeedType = 'text';
  let feedCategory: FeedCategory = 'post';

  if (post.type === 'event') {
    feedType = 'event';
    feedCategory = 'event';
  } else if (post.type === 'announcement') {
    feedType = 'announcement';
    feedCategory = 'announcement';
  } else if (post.videoUrl) {
    feedType = 'video';
  } else if (post.media && post.media.length > 0) {
    feedType = 'image';
  }

  const mediaArray = [];

  if (post.media && post.media.length > 0) {
    mediaArray.push(...post.media.map((url) => ({
      type: 'image' as const,
      url,
    })));
  }

  if (post.videoUrl) {
    mediaArray.push({
      type: 'video' as const,
      url: post.videoUrl,
    });
  }

  const feedPost: FeedPost = {
    id: post.id,
    type: feedType,
    category: feedCategory,
    title: post.title || undefined,
    content: post.content,
    author: {
      id: post.authorId,
      name: post.authorName,
      avatar: post.authorPhoto || undefined,
      role: post.isOfficial ? 'Admin' : 'Community Member',
    },
    media: mediaArray.length > 0 ? mediaArray : undefined,
    tags: post.tags,
    location: post.location || undefined,
    createdAt: post.createdAt as any,
    updatedAt: post.updatedAt as any,
    likes: post.likes,
    comments: 0,
    shares: post.share?.totalCount || post.shares || 0,
    share: post.share,
    isVerified: post.isOfficial,
    isPinned: post.isPinned,
  };

  if (post.type === 'event' && post.eventStartDate && post.eventEndDate) {
    feedPost.eventDetails = {
      startDate: post.eventStartDate,
      endDate: post.eventEndDate,
      venue: post.eventVenue || undefined,
      rsvpGoing: post.rsvpGoing || 0,
      rsvpInterested: post.rsvpInterested || 0,
    };
  }

  return feedPost;
};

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
