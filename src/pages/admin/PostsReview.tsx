import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HiCheck, HiXMark, HiEye } from 'react-icons/hi2';
import { Post, PostStatus } from '@/types/post';
import { getPostsByStatus, approvePost, rejectPost } from '@services/firebase/firestore';
import { useAuth } from '@hooks/useAuth';
import StatusBadge from '@components/admin/common/StatusBadge';
import toast from 'react-hot-toast';

const PostsReview = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<PostStatus>(
    (searchParams.get('status') as PostStatus) || 'pending'
  );

  const filters: { label: string; value: PostStatus }[] = [
    { label: 'Pending', value: 'pending' },
    { label: 'Approved', value: 'approved' },
    { label: 'Rejected', value: 'rejected' },
  ];

  useEffect(() => {
    fetchPosts();
  }, [activeFilter]);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const data = await getPostsByStatus(activeFilter);
      setPosts(data);
    } catch (error) {
      console.error('Error fetching posts:', error);
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (status: PostStatus) => {
    setActiveFilter(status);
    setSearchParams({ status });
  };

  const handleApprove = async (postId: string) => {
    if (!user) return;

    try {
      await approvePost(postId, user.uid);
      toast.success('Post approved successfully');
      fetchPosts();
    } catch (error) {
      console.error('Error approving post:', error);
      toast.error('Failed to approve post');
    }
  };

  const handleReject = async (postId: string) => {
    if (!confirm('Are you sure you want to reject this post?')) return;

    try {
      await rejectPost(postId);
      toast.success('Post rejected');
      fetchPosts();
    } catch (error) {
      console.error('Error rejecting post:', error);
      toast.error('Failed to reject post');
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Posts Review</h1>
          <p className="text-gray-600 mt-1">Review and moderate community posts</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-lg border border-gray-200 p-1 inline-flex gap-1">
        {filters.map((filter) => (
          <button
            key={filter.value}
            onClick={() => handleFilterChange(filter.value)}
            className={
              activeFilter === filter.value
                ? 'px-4 py-2 rounded-md text-sm font-medium transition-colors bg-blue-900 text-white hover:bg-blue-800 hover:text-white'
                : 'px-4 py-2 rounded-md text-sm font-medium transition-colors text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Posts Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading posts...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No {activeFilter} posts found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Post
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Author
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="max-w-md">
                        {post.title && (
                          <p className="font-medium text-gray-900 mb-1">{post.title}</p>
                        )}
                        <p className="text-sm text-gray-600 line-clamp-2">{post.content}</p>
                        {post.media && post.media.length > 0 && (
                          <p className="text-xs text-gray-500 mt-1">📷 {post.media.length} image(s)</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{post.authorName}</p>
                        <p className="text-xs text-gray-500">{post.village}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                        {post.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(post.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={post.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-2">
                        {post.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(post.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                              title="Approve"
                            >
                              <HiCheck className="text-lg" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(post.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                              title="Reject"
                            >
                              <HiXMark className="text-lg" />
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
                          title="View Details"
                        >
                          <HiEye className="text-lg" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PostsReview;
