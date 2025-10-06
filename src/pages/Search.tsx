import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, Users, FileText } from 'lucide-react';
import { getPosts } from '@services/firebase/firestore';
import { getUsers } from '@services/firebase/users';
import { Post } from '@/types/post';
import { User as UserType } from '@/types/user';
import FeedCard from '@components/feed/FeedCard';
import { FeedPost, FeedType } from '@/types/feed';

type SearchFilter = 'all' | 'posts' | 'people';

const Search = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const [activeFilter, setActiveFilter] = useState<SearchFilter>('all');
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [people, setPeople] = useState<UserType[]>([]);

  // Convert Post to FeedPost
  const convertPostToFeed = (post: Post): FeedPost => {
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

        // Search posts
        const allPosts = await getPosts(100);
        const filteredPosts = allPosts.filter((post) => {
          const titleMatch = post.title?.toLowerCase().includes(lowerQuery);
          const contentMatch = post.content.toLowerCase().includes(lowerQuery);
          const tagsMatch = post.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery));
          return titleMatch || contentMatch || tagsMatch;
        });
        setPosts(filteredPosts.map(convertPostToFeed));

        // Search people
        const allUsers = await getUsers();
        const filteredPeople = allUsers.filter((user) => {
          const nameMatch = user.name?.toLowerCase().includes(lowerQuery);
          const emailMatch = user.email?.toLowerCase().includes(lowerQuery);
          const locationMatch = user.location?.toLowerCase().includes(lowerQuery);
          return nameMatch || emailMatch || locationMatch;
        });
        setPeople(filteredPeople);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setLoading(false);
      }
    };

    searchData();
  }, [query]);

  const filters: { label: string; value: SearchFilter; icon: typeof SearchIcon }[] = [
    { label: 'All', value: 'all', icon: SearchIcon },
    { label: 'Posts', value: 'posts', icon: FileText },
    { label: 'People', value: 'people', icon: Users },
  ];

  const showPosts = activeFilter === 'all' || activeFilter === 'posts';
  const showPeople = activeFilter === 'all' || activeFilter === 'people';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-6">
        {/* Search Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Search Results
          </h1>
          {query && (
            <p className="text-gray-600">
              Showing results for "<span className="font-semibold text-gray-900">{query}</span>"
            </p>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto scrollbar-hide pb-2">
          {filters.map((filter) => {
            const Icon = filter.icon;
            return (
              <button
                key={filter.value}
                className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-all flex-shrink-0 ${
                  activeFilter === filter.value
                    ? 'bg-blue-900 text-white'
                    : 'bg-white text-gray-600 border border-gray-300 hover:border-blue-900 hover:text-blue-900'
                }`}
                onClick={() => setActiveFilter(filter.value)}
              >
                <Icon className="text-lg" />
                {filter.label}
                {filter.value === 'posts' && posts.length > 0 && (
                  <span className="bg-blue-900/10 text-blue-900 px-2 py-0.5 rounded-full text-xs font-semibold">
                    {posts.length}
                  </span>
                )}
                {filter.value === 'people' && people.length > 0 && (
                  <span className="bg-blue-900/10 text-blue-900 px-2 py-0.5 rounded-full text-xs font-semibold">
                    {people.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center p-12 bg-white rounded-2xl">
            <p className="text-gray-600">Searching...</p>
          </div>
        )}

        {/* No Query */}
        {!loading && !query && (
          <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl text-center">
            <SearchIcon className="text-5xl text-gray-300 mb-4" />
            <p className="text-gray-600">Enter a search term to find posts and people</p>
          </div>
        )}

        {/* No Results */}
        {!loading && query && posts.length === 0 && people.length === 0 && (
          <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl text-center">
            <SearchIcon className="text-5xl text-gray-300 mb-4" />
            <p className="text-gray-600">No results found for "{query}"</p>
            <p className="text-sm text-gray-500 mt-2">Try different keywords or search terms</p>
          </div>
        )}

        {/* Results */}
        {!loading && query && (
          <div className="space-y-6">
            {/* People Results */}
            {showPeople && people.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Users className="text-xl" />
                  People ({people.length})
                </h2>
                <div className="bg-white rounded-2xl overflow-hidden divide-y divide-gray-100">
                  {people.map((person) => (
                    <div
                      key={person.uid}
                      className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0 overflow-hidden">
                        {person.photoURL ? (
                          <img src={person.photoURL} alt={person.name} className="w-full h-full object-cover" />
                        ) : (
                          person.name?.charAt(0)?.toUpperCase() || 'U'
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {person.name || 'Unknown User'}
                        </h3>
                        {person.location && (
                          <p className="text-sm text-gray-500 truncate">{person.location}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Posts Results */}
            {showPosts && posts.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FileText className="text-xl" />
                  Posts ({posts.length})
                </h2>
                <div className="space-y-4">
                  {posts.map((post) => (
                    <FeedCard key={post.id} feed={post} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;
