import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { DocumentSnapshot } from 'firebase/firestore';
import FeedCard from '@components/feed/FeedCard';
import FeedCardSkeleton from '@components/feed/FeedCardSkeleton';
import FeedControls, { SortOption } from '@components/feed/FeedControls';
import ContentLayout from '@components/common/ContentLayout';
import { getPost, getPostsPaginated } from '@services/firebase/firestore';
import { FeedPost, FeedCategory } from '@/types/feed';
import { convertPostToFeed, processFeeds } from '@utils/feedUtils';

const PostDetail = () => {
  const { postId } = useParams<{ postId: string }>();
  const { t } = useTranslation();
  const [sharedPost, setSharedPost] = useState<FeedPost | null>(null);
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null);
  const [isHighlighted, setIsHighlighted] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'all' | FeedCategory>('all');
  const [selectedSort, setSelectedSort] = useState<SortOption>('newest');
  const observerTarget = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Fetch the shared post and initial feed
  useEffect(() => {
    const fetchData = async () => {
      if (!postId) {
        setError(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Fetch the shared post
        const post = await getPost(postId);
        if (post) {
          const feedPost = convertPostToFeed(post);
          setSharedPost(feedPost);
          setError(false);

          // Scroll to the post card and trigger highlight animation
          setTimeout(() => {
            if (cardRef.current) {
              cardRef.current.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
              });
            }
          }, 100);

          // Remove highlight after 2 seconds
          setTimeout(() => {
            setIsHighlighted(false);
          }, 2000);
        } else {
          setError(true);
        }

        // Fetch initial feed posts
        const { posts: initialPosts, lastDoc: newLastDoc } = await getPostsPaginated(20);
        const feedPostsList = initialPosts
          .map(convertPostToFeed)
          .filter(p => p.id !== postId); // Exclude the shared post from feed

        setFeedPosts(feedPostsList);
        setLastDoc(newLastDoc);
        setHasMore(initialPosts.length === 20);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [postId]);

  // Load more posts
  const loadMorePosts = useCallback(async () => {
    if (loadingMore || !hasMore || !lastDoc) return;

    try {
      setLoadingMore(true);

      const { posts, lastDoc: newLastDoc } = await getPostsPaginated(20, lastDoc);
      const newFeedPosts = posts
        .map(convertPostToFeed)
        .filter(p => p.id !== postId); // Exclude the shared post

      setFeedPosts(prev => [...prev, ...newFeedPosts]);
      setLastDoc(newLastDoc);
      setHasMore(posts.length === 20 && newLastDoc !== null);

      // Keep skeleton visible for a bit longer
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.error('Error loading more posts:', error);
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, lastDoc, postId]);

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

  if (loading) {
    return (
      <ContentLayout>
        <FeedCardSkeleton />
      </ContentLayout>
    );
  }

  if (error || !sharedPost) {
    return (
      <ContentLayout>
        <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl text-center space-y-4">
          <h2 className="text-2xl font-bold text-gray-800">
            {t('feeds.postNotFound', 'Post Not Found')}
          </h2>
          <p className="text-gray-600">
            {t('feeds.postNotFoundDesc', 'The post you are looking for does not exist or has been removed.')}
          </p>
        </div>
      </ContentLayout>
    );
  }

  // Process feeds with filtering, sorting, and pinning
  const processedFeeds = processFeeds(feedPosts, selectedCategory, selectedSort);

  // Get ring color based on post category
  const getRingColor = () => {
    if (!isHighlighted) return '';

    switch (sharedPost.category) {
      case 'event':
        return 'ring-2 ring-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.4)]';
      case 'announcement':
        return 'ring-2 ring-red-400 shadow-[0_0_10px_rgba(248,113,113,0.4)]';
      default:
        // Regular posts use blue
        return 'ring-2 ring-blue-300 shadow-[0_0_10px_rgba(147,197,253,0.4)]';
    }
  };

  return (
    <ContentLayout>
      {/* Feed Controls - Always show at top */}
      <FeedControls
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedSort={selectedSort}
        onSortChange={setSelectedSort}
      />

      {/* Shared Post - shown first with highlight */}
      <div
        ref={cardRef}
        className={`mt-4 mb-4 rounded-xl transition-all duration-300 ${getRingColor()}`}
      >
        <FeedCard feed={sharedPost} disableAnimation={true} />
      </div>

      {/* Divider */}
      <div className="my-6 border-t border-gray-200" />

      {/* Feed Posts - shown below the shared post */}
      <div className="space-y-4">
        {processedFeeds.map((feed, index) => (
          <FeedCard
            key={feed.id}
            feed={feed}
            index={index}
            disableAnimation={true}
          />
        ))}

        {/* Infinite Scroll Loading */}
        {loadingMore && (
          <div className="space-y-4">
            <FeedCardSkeleton />
            <FeedCardSkeleton />
          </div>
        )}

        {/* Infinite Scroll Trigger */}
        {hasMore && <div ref={observerTarget} style={{ height: '20px' }} />}

        {/* End of Posts Message */}
        {!hasMore && feedPosts.length > 0 && (
          <div className="flex items-center justify-center p-8">
            <p className="text-sm text-gray-500">
              {t('feeds.endMessage')}
            </p>
          </div>
        )}
      </div>
    </ContentLayout>
  );
};

export default PostDetail;
