import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, X, Eye, Edit2, Trash2, MoreVertical } from 'lucide-react';
import { Post, PostStatus } from '@/types/post';
import { getPostsByStatus, approvePost, rejectPost, deletePost } from '@services/firebase/firestore';
import { useAuth } from '@hooks/useAuth';
import StatusBadge from '@components/admin/common/StatusBadge';
import toast from 'react-hot-toast';

const PostsReview = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<PostStatus>(
    (searchParams.get('status') as PostStatus) || PostStatus.APPROVED
  );
  const [openMenuPostId, setOpenMenuPostId] = useState<string | null>(null);

  const filters: { label: string; value: PostStatus }[] = [
    { label: 'Pending', value: PostStatus.PENDING },
    { label: 'Approved', value: PostStatus.APPROVED },
    { label: 'Rejected', value: PostStatus.REJECTED },
  ];

  useEffect(() => {
    fetchPosts();
  }, [activeFilter]);

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = () => {
      if (openMenuPostId) {
        setOpenMenuPostId(null);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openMenuPostId]);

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

  const handleDelete = async (postId: string, authorId: string) => {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) return;

    try {
      await deletePost(postId, authorId);
      toast.success('Post deleted successfully');
      fetchPosts();
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error('Failed to delete post');
    }
  };

  const handleEdit = (postId: string) => {
    // TODO: Implement edit modal or navigation to edit page
    toast('Edit functionality coming soon', { icon: '⚠️' });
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
      {/* Header with Filter Tabs */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Posts Review</h1>
          <p className="text-gray-600 mt-1">Review and moderate community posts</p>
        </div>

        {/* Filter Tabs - Moved to Top Right */}
        <div className="bg-white rounded-lg border border-gray-200 p-1 flex gap-1">
          {filters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => handleFilterChange(filter.value)}
              className={
                activeFilter === filter.value
                  ? 'px-4 py-2 rounded-md text-sm font-medium transition-colors bg-blue-900 text-white hover:bg-blue-800'
                  : 'px-4 py-2 rounded-md text-sm font-medium transition-colors text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }
            >
              {filter.label}
            </button>
          ))}
        </div>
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
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuPostId(openMenuPostId === post.id ? null : post.id);
                            }}
                            className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
                            title="More actions"
                          >
                            <MoreVertical className="w-4 h-4 text-gray-600" />
                          </button>

                          {openMenuPostId === post.id && (
                            <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                              <div className="py-1">
                                <button
                                  onClick={() => {
                                    // View details action
                                    setOpenMenuPostId(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Eye className="w-4 h-4" />
                                  View Details
                                </button>
                                {post.status === PostStatus.PENDING && (
                                  <>
                                    <div className="border-t border-gray-100 my-1" />
                                    <button
                                      onClick={() => {
                                        handleApprove(post.id);
                                        setOpenMenuPostId(null);
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-green-600 hover:bg-green-50 flex items-center gap-2"
                                    >
                                      <Check className="w-4 h-4" />
                                      Approve Post
                                    </button>
                                    <button
                                      onClick={() => {
                                        handleReject(post.id);
                                        setOpenMenuPostId(null);
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-orange-600 hover:bg-orange-50 flex items-center gap-2"
                                    >
                                      <X className="w-4 h-4" />
                                      Reject Post
                                    </button>
                                  </>
                                )}
                                <div className="border-t border-gray-100 my-1" />
                                <button
                                  onClick={() => {
                                    handleEdit(post.id);
                                    setOpenMenuPostId(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2"
                                >
                                  <Edit2 className="w-4 h-4" />
                                  Edit Post
                                </button>
                                <button
                                  onClick={() => {
                                    handleDelete(post.id, post.authorId);
                                    setOpenMenuPostId(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Delete Post
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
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
