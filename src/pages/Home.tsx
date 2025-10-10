import { useState, useEffect } from 'react';
import FeedCard from '@components/feed/FeedCard';
import ContentLayout from '@components/common/ContentLayout';
import FilterChips from '@components/common/FilterChips';
import { mockFeeds } from '@data/mockFeeds';
import { getPosts } from '@services/firebase/firestore';
import { Post } from '@/types/post';
import { FeedPost, FeedType } from '@/types/feed';

type FeedFilter = 'all' | 'post' | 'event' | 'announcement';

const Home = () => {
  const [feeds, setFeeds] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('all');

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

  const filteredFeeds = feeds.filter((feed) => {
    if (activeFilter === 'all') return true;
    return feed.type === activeFilter;
  });

  return (
    <ContentLayout>
      {/* Filter Chips at the top */}
      <FilterChips activeFilter={activeFilter} onFilterChange={setActiveFilter} />

      {/* Feed Content */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center p-12 bg-white rounded-2xl text-center">
            <p className="text-gray-600">Loading posts...</p>
          </div>
        ) : filteredFeeds.length === 0 ? (
          <div className="flex items-center justify-center p-12 bg-white rounded-2xl text-center">
            <p className="text-gray-600">No posts found</p>
          </div>
        ) : (
          filteredFeeds.map((feed) => (
            <FeedCard key={feed.id} feed={feed} />
          ))
        )}
      </div>
    </ContentLayout>
  );
};

export default Home;
