import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Home as HomeIcon, Calendar, Megaphone, ShoppingBag, Info } from 'lucide-react';
import FeedCard from '@components/feed/FeedCard';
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

  const menuItems: { label: string; value: FeedFilter; icon: typeof HomeIcon }[] = [
    { label: 'All', value: 'all', icon: HomeIcon },
    { label: 'Posts', value: 'post', icon: HomeIcon },
    { label: 'Events', value: 'event', icon: Calendar },
    { label: 'Announcements', value: 'announcement', icon: Megaphone },
  ];

  const filteredFeeds = feeds.filter((feed) => {
    if (activeFilter === 'all') return true;
    return feed.type === activeFilter;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Container matching header width */}
      <div className="max-w-[1400px] mx-auto px-6 py-6">
        {/* Layout: Left menu stays left, feed cards centered */}
        <div className="flex items-start gap-3">
          {/* Left Sidebar - Vertical Menu (Sticky, left-aligned) */}
          <aside className="hidden md:block w-40 flex-shrink-0">
            <div className="sticky top-24 space-y-1">
              {/* Filter Menu Items */}
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.value}
                    onClick={() => setActiveFilter(item.value)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all ${
                      activeFilter === item.value
                        ? 'bg-blue-900 text-white'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="text-lg flex-shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {/* Divider */}
              <div className="border-t border-gray-200 my-2"></div>

              {/* Marketplace Link */}
              <Link
                to="/marketplace"
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm text-gray-700 hover:bg-gray-100 transition-all"
              >
                <ShoppingBag className="text-lg flex-shrink-0" />
                <span>Marketplace</span>
              </Link>

              {/* About Link */}
              <Link
                to="/about"
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm text-gray-700 hover:bg-gray-100 transition-all"
              >
                <Info className="text-lg flex-shrink-0" />
                <span>About</span>
              </Link>
            </div>
          </aside>

          {/* Main Feed Column - Centered with negative margin */}
          <div className="flex-1 flex justify-center -ml-48">
            <div className="w-full max-w-3xl">
            {/* Mobile Filter Tabs (Horizontal) */}
            <div className="md:hidden flex gap-2 overflow-x-auto scrollbar-hide mb-6 pb-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.value}
                    onClick={() => setActiveFilter(item.value)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-all flex-shrink-0 ${
                      activeFilter === item.value
                        ? 'bg-blue-900 text-white'
                        : 'bg-white text-gray-600 border border-gray-300'
                    }`}
                  >
                    <Icon className="text-base" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
