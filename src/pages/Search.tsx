import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, FileText } from 'lucide-react';
import { getPosts } from '@services/firebase/firestore';
import { Post } from '@/types/post';
import FeedCard from '@components/feed/FeedCard';
import { FeedPost, FeedType } from '@/types/feed';

const Search = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<FeedPost[]>([]);

  // Convert Post to FeedPost
  const convertPostToFeed = (post: Post): FeedPost => {
    let feedType: FeedType = 'text';
    let feedCategory: 'post' | 'event' | 'announcement' = 'post';

    if (post.type === 'event') {
      feedType = 'event';
      feedCategory = 'event';
    } else if (post.type === 'announcement') {
      feedType = 'announcement';
      feedCategory = 'announcement';
    } else if (post.media && post.media.length > 0) {
      feedType = 'image';
    }

    return {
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
      comments: 0,
      shares: post.shares,
      isVerified: post.isOfficial,
      isPinned: post.isPinned,
    };
  };

  useEffect(() => {
    const searchData = async () => {
      if (!query.trim()) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const lowerQuery = query.toLowerCase();

        // Search posts only
        const allPosts = await getPosts(100);
        const filteredPosts = allPosts.filter((post) => {
          const titleMatch = post.title?.toLowerCase().includes(lowerQuery);
          const contentMatch = post.content.toLowerCase().includes(lowerQuery);
          const tagsMatch = post.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery));
          return titleMatch || contentMatch || tagsMatch;
        });
        setPosts(filteredPosts.map(convertPostToFeed));
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setLoading(false);
      }
    };

    searchData();
  }, [query]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-4 md:py-6">
        {/* Search Header */}
        <div className="mb-4 md:mb-6">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
            <FileText className="text-blue-900 w-5 h-5 md:w-6 md:h-6" />
            Search Posts
          </h1>
          {query && (
            <p className="text-sm md:text-base text-gray-600">
              Showing {posts.length} result{posts.length !== 1 ? 's' : ''} for "<span className="font-semibold text-gray-900">{query}</span>"
            </p>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center p-8 md:p-12 bg-white rounded-2xl">
            <p className="text-sm md:text-base text-gray-600">Searching posts...</p>
          </div>
        )}

        {/* No Query */}
        {!loading && !query && (
          <div className="flex flex-col items-center justify-center p-8 md:p-12 bg-white rounded-2xl text-center">
            <SearchIcon className="text-4xl md:text-5xl text-gray-300 mb-3 md:mb-4" />
            <p className="text-sm md:text-base text-gray-600">Enter a search term to find posts</p>
            <p className="text-xs md:text-sm text-gray-500 mt-2">Search by title, content, or tags</p>
          </div>
        )}

        {/* No Results */}
        {!loading && query && posts.length === 0 && (
          <div className="flex flex-col items-center justify-center p-8 md:p-12 bg-white rounded-2xl text-center">
            <SearchIcon className="text-4xl md:text-5xl text-gray-300 mb-3 md:mb-4" />
            <p className="text-sm md:text-base text-gray-600">No posts found for "{query}"</p>
            <p className="text-xs md:text-sm text-gray-500 mt-2">Try different keywords or search terms</p>
          </div>
        )}

        {/* Posts Results */}
        {!loading && query && posts.length > 0 && (
          <div className="space-y-3 md:space-y-4">
            {posts.map((post) => (
              <FeedCard key={post.id} feed={post} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;
