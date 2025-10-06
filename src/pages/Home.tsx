import { useState, useEffect } from 'react';
import FeedCard from '@components/feed/FeedCard';
import AdBanner from '@components/ads/AdBanner';
import { mockFeeds } from '@data/mockFeeds';
import { getPosts } from '@services/firebase/firestore';
import { Post } from '@/types/post';
import { FeedPost, FeedType } from '@/types/feed';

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
    <div className="min-h-screen bg-gray-50">
      <div className={`w-full ${adsSidebarDismissed ? 'max-w-3xl mx-auto' : 'max-w-7xl mx-auto'} px-4 md:px-6 transition-all duration-300`}>
        {/* Category Filter Chips */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-6 py-4">
          {filters.map((filter) => (
            <button
              key={filter.value}
              className={`flex items-center px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-all flex-shrink-0 ${
                activeFilter === filter.value
                  ? 'bg-blue-900 text-white border border-blue-900'
                  : 'bg-white text-gray-600 border border-gray-300 hover:border-blue-900 hover:text-blue-900'
              }`}
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Feed Timeline */}
        <div className={`grid gap-8 transition-all ${adsSidebarDismissed ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-[1fr_320px]'}`}>
          {/* Main Feed Column */}
          <div className="flex flex-col gap-4 w-full">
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

          {/* Sidebar - Desktop only, dismissible */}
          {!adsSidebarDismissed && (
            <aside className="hidden lg:flex flex-col gap-4 sticky top-8">
              <div className="flex justify-between items-center p-4 bg-white border border-gray-200 rounded-t-2xl">
                <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Sponsored</h3>
                <button
                  className="flex items-center gap-2 px-3 py-1 bg-transparent border border-gray-300 rounded-md text-xs font-medium text-gray-600 hover:bg-gray-50 hover:border-blue-900 hover:text-blue-900 transition-all active:scale-95"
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

              <div className="p-3 bg-gradient-to-br from-blue-50 to-green-50 border border-blue-100 rounded-md mt-4">
                <p className="m-0 text-xs text-gray-600 leading-normal">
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
