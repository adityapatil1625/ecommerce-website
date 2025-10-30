import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { DocumentSnapshot } from 'firebase/firestore';
import FeedCard from '@components/feed/FeedCard';
import FeedCardSkeleton from '@components/feed/FeedCardSkeleton';
import FeedListSkeleton from '@components/feed/FeedListSkeleton';
import FeedControls, { SortOption } from '@components/feed/FeedControls';
import ContentLayout from '@components/common/ContentLayout';
import { getPostsPaginated } from '@services/firebase/firestore';
import { Post } from '@/types/post';
import { FeedPost, FeedType, FeedCategory } from '@/types/feed';
import { processFeeds } from '@utils/feedUtils';

const Home = () => {
  const { t } = useTranslation();
  const [feeds, setFeeds] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | FeedCategory>('all');
  const [selectedSort, setSelectedSort] = useState<SortOption>('newest');
  const [initialLoadCount, setInitialLoadCount] = useState(0);
  const observerTarget = useRef<HTMLDivElement>(null);

  // Convert Post to FeedPost
  const convertPostToFeed = (post: Post): FeedPost => {
    // Map PostType to FeedType and FeedCategory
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

    // Combine images and video into media array
    const mediaArray = [];

    // Add images first
    if (post.media && post.media.length > 0) {
      mediaArray.push(...post.media.map((url) => ({
        type: 'image' as const,
        url,
      })));
    }

    // Add video if present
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
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      likes: post.likes,
      comments: 0, // TODO: fetch actual comment count
      shares: post.shares,
      isVerified: post.isOfficial,
      isPinned: post.isPinned,
    };

    // Add event details if it's an event post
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

  // Fetch initial posts from Firestore on mount
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        const { posts, lastDoc: newLastDoc } = await getPostsPaginated(20);
        const feedPosts = posts.map(convertPostToFeed);
        setFeeds(feedPosts);
        setInitialLoadCount(feedPosts.length);
        setLastDoc(newLastDoc);
        setHasMore(posts.length === 20); // If we got less than 20, no more to load
      } catch (error) {
        console.error('Error fetching posts:', error);
        setFeeds([]);
        setHasMore(false);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  // Load more posts
  const loadMorePosts = useCallback(async () => {
    if (loadingMore || !hasMore || !lastDoc) return;

    try {
      setLoadingMore(true);

      const { posts, lastDoc: newLastDoc } = await getPostsPaginated(20, lastDoc);
      const feedPosts = posts.map(convertPostToFeed);

      setFeeds(prev => [...prev, ...feedPosts]);
      setLastDoc(newLastDoc);
      setHasMore(posts.length === 20 && newLastDoc !== null);

      // Keep skeleton visible for a bit longer to allow React to render new cards
      // This prevents empty space flash before cards appear
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.error('Error loading more posts:', error);
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, lastDoc]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMorePosts();
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loadingMore, loadMorePosts]);

  // Process feeds with filtering, sorting, and pinning
  const processedFeeds = processFeeds(feeds, selectedCategory, selectedSort);

  return (
    <ContentLayout>
      {/* Feed Controls */}
      <FeedControls
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedSort={selectedSort}
        onSortChange={setSelectedSort}
      />

      {/* Feed Content */}
      <div className="space-y-4">
        {loading ? (
          <FeedListSkeleton count={5} />
        ) : processedFeeds.length === 0 ? (
          <div className="flex items-center justify-center p-12 bg-white rounded-2xl text-center">
            <p className="text-gray-600">
              {selectedCategory === 'all'
                ? 'No posts found'
                : `No ${selectedCategory}s found`}
            </p>
          </div>
        ) : (
          <>
            {processedFeeds.map((feed, index) => (
              <FeedCard
                key={feed.id}
                feed={feed}
                index={index}
                disableAnimation={index >= initialLoadCount}
              />
            ))}

            {/* Infinite Scroll Loading */}
            {loadingMore && (
              <div className="space-y-4" data-testid="loading-more-skeleton">
                <FeedCardSkeleton />
                <FeedCardSkeleton />
              </div>
            )}

            {/* Infinite Scroll Trigger */}
            {hasMore && <div ref={observerTarget} style={{ height: '20px' }} />}

            {/* End of Posts Message */}
            {!hasMore && feeds.length > 0 && (
              <div className="flex items-center justify-center p-8">
                <p className="text-sm text-gray-500">
                  {t('feeds.endMessage')}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </ContentLayout>
  );
};

export default Home;
