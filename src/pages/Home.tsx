import { useState, useEffect } from 'react';
import FeedCard from '@components/feed/FeedCard';
import FeedControls, { SortOption } from '@components/feed/FeedControls';
import ContentLayout from '@components/common/ContentLayout';
import { getPosts } from '@services/firebase/firestore';
import { Post } from '@/types/post';
import { FeedPost, FeedType, FeedCategory } from '@/types/feed';
import { processFeeds } from '@utils/feedUtils';

const Home = () => {
  const [feeds, setFeeds] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'all' | FeedCategory>('all');
  const [selectedSort, setSelectedSort] = useState<SortOption>('newest');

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
    } else if (post.media && post.media.length > 0) {
      feedType = 'image';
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

    // Add event details if it's an event post
    if (post.type === 'event' && post.eventStartDate && post.eventEndDate) {
      feedPost.eventDetails = {
        startDate: post.eventStartDate,
        endDate: post.eventEndDate,
        venue: post.eventVenue || undefined,
        rsvpGoing: 0,
        rsvpInterested: 0,
      };
    }

    return feedPost;
  };

  // Fetch posts from Firestore on mount
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        const posts = await getPosts(20);
        const feedPosts = posts.map(convertPostToFeed);
        setFeeds(feedPosts);
      } catch (error) {
        console.error('Error fetching posts:', error);
        setFeeds([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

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
          <div className="flex items-center justify-center p-12 bg-white rounded-2xl text-center">
            <p className="text-gray-600">Loading posts...</p>
          </div>
        ) : processedFeeds.length === 0 ? (
          <div className="flex items-center justify-center p-12 bg-white rounded-2xl text-center">
            <p className="text-gray-600">
              {selectedCategory === 'all'
                ? 'No posts found'
                : `No ${selectedCategory}s found`}
            </p>
          </div>
        ) : (
          processedFeeds.map((feed) => (
            <FeedCard key={feed.id} feed={feed} />
          ))
        )}
      </div>
    </ContentLayout>
  );
};

export default Home;
