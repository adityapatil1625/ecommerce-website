import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Check,
  X,
  Eye,
  MoreVertical,
  FileText,
  Megaphone,
  Calendar,
} from "lucide-react";
import { Post, PostStatus } from "@/types/post";
import {
  getPostsByStatus,
  approvePost,
  rejectPost,
  getPostCountsByType,
} from "@services/firebase/firestore";
import { useAuth } from "@hooks/useAuth";
import toast from "react-hot-toast";
import ViewPostModal from "@/components/admin/ViewPostModal";
import RejectPostModal from "@/components/admin/RejectPostModal";
import Pagination from "@/components/common/Pagination";

const PostsReview = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<PostStatus>(
    (searchParams.get("status") as PostStatus) || PostStatus.APPROVED
  );
  const [stats, setStats] = useState({
    total: 0,
    posts: 0,
    events: 0,
    announcements: 0,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [openMenuPostId, setOpenMenuPostId] = useState<string | null>(null);
  const [viewPostModal, setViewPostModal] = useState<{
    isOpen: boolean;
    post: Post | null;
  }>({
    isOpen: false,
    post: null,
  });
  const [rejectPostModal, setRejectPostModal] = useState<{
    isOpen: boolean;
    post: Post | null;
  }>({
    isOpen: false,
    post: null,
  });

  const filters: { label: string; value: PostStatus }[] = [
    { label: "Pending", value: PostStatus.PENDING },
    { label: "Approved", value: PostStatus.APPROVED },
    { label: "Rejected", value: PostStatus.REJECTED },
  ];

  useEffect(() => {
    fetchPosts();
    fetchStats();
  }, [activeFilter]);

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = () => {
      if (openMenuPostId) {
        setOpenMenuPostId(null);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [openMenuPostId]);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const data = await getPostsByStatus(activeFilter);
      setPosts(data);
    } catch (error) {
      console.error("Error fetching posts:", error);
      toast.error("Failed to load posts");
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const counts = await getPostCountsByType();
      setStats(counts);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const handleFilterChange = (status: PostStatus) => {
    setActiveFilter(status);
    setSearchParams({ status });
    setCurrentPage(1);
  };

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, itemsPerPage]);

  // Calculate pagination
  const totalPages = Math.ceil(posts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedPosts = posts.slice(startIndex, endIndex);

  const handleApprove = async (postId: string) => {
    if (!user) return;

    try {
      await approvePost(postId, user.uid);
      toast.success("Post approved successfully");
      fetchPosts();
    } catch (error) {
      console.error("Error approving post:", error);
      toast.error("Failed to approve post");
    }
  };

  const handleReject = async (reason: string) => {
    if (!user || !rejectPostModal.post) return;

    await rejectPost(rejectPostModal.post.id, user.uid, reason);
    toast.success("Post rejected successfully");
    setRejectPostModal({ isOpen: false, post: null });
    fetchPosts();
  };

  const handleViewPost = (post: Post) => {
    setViewPostModal({ isOpen: true, post });
    setOpenMenuPostId(null);
  };

  const handleOpenRejectModal = (post: Post) => {
    setRejectPostModal({ isOpen: true, post });
    setOpenMenuPostId(null);
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "N/A";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getPostTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case "announcement":
        return "bg-red-100 text-red-800 border-red-200";
      case "event":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "general":
        return "bg-sky-100 text-sky-800 border-sky-200";
      case "news":
        return "bg-orange-100 text-orange-800 border-orange-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <div className="space-y-4">
      {/* Header with Status Tabs */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Posts</h1>
        </div>
        {/* Filter Tabs */}
        <div className="bg-white rounded-lg border border-gray-200 p-1 flex gap-1">
          {filters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => handleFilterChange(filter.value)}
              className={
                activeFilter === filter.value
                  ? "px-4 py-2 rounded-md text-sm font-medium transition-colors bg-blue-900 text-white hover:bg-blue-800"
                  : "px-4 py-2 rounded-md text-sm font-medium transition-colors text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              }
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="w-4 h-4 text-gray-600" />
            <p className="text-xs text-gray-600">Total</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="w-4 h-4 text-blue-600" />
            <p className="text-xs text-gray-600">Posts</p>
          </div>
          <p className="text-3xl font-bold text-blue-600">{stats.posts}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-4 h-4 text-amber-600" />
            <p className="text-xs text-gray-600">Events</p>
          </div>
          <p className="text-3xl font-bold text-amber-600">{stats.events}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Megaphone className="w-4 h-4 text-red-600" />
            <p className="text-xs text-gray-600">Announcements</p>
          </div>
          <p className="text-3xl font-bold text-red-600">{stats.announcements}</p>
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Post
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Author
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedPosts.map((post) => (
                  <tr key={post.id} className="hover:bg-gray-50">
                    <td
                      className="px-4 py-3 cursor-pointer"
                      onClick={() => handleViewPost(post)}
                    >
                      <div className="max-w-md">
                        {post.title && (
                          <p className="font-medium text-gray-900 mb-1">
                            {post.title}
                          </p>
                        )}
                        <p className="text-sm text-gray-600 line-clamp-2">
                          {post.content}
                        </p>
                        {post.media && post.media.length > 0 && (
                          <p className="text-xs text-gray-500 mt-1">
                            📷 {post.media.length} image(s)
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {post.authorName}
                        </p>
                        <p className="text-xs text-gray-500">{post.village}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${getPostTypeColor(
                          post.type
                        )}`}
                      >
                        {post.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(post.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className="flex items-center justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuPostId(
                                openMenuPostId === post.id ? null : post.id
                              );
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
                                  onClick={() => handleViewPost(post)}
                                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Eye className="w-4 h-4" />
                                  View Details
                                </button>

                                {/* Actions for PENDING posts */}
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
                                      onClick={() =>
                                        handleOpenRejectModal(post)
                                      }
                                      className="w-full px-4 py-2 text-left text-sm text-orange-600 hover:bg-orange-50 flex items-center gap-2"
                                    >
                                      <X className="w-4 h-4" />
                                      Reject Post
                                    </button>
                                  </>
                                )}

                                {/* Actions for APPROVED posts */}
                                {post.status === PostStatus.APPROVED && (
                                  <>
                                    <div className="border-t border-gray-100 my-1" />
                                    <button
                                      onClick={() =>
                                        handleOpenRejectModal(post)
                                      }
                                      className="w-full px-4 py-2 text-left text-sm text-orange-600 hover:bg-orange-50 flex items-center gap-2"
                                    >
                                      <X className="w-4 h-4" />
                                      Reject Post
                                    </button>
                                  </>
                                )}

                                {/* No additional actions for REJECTED posts */}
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

            {/* Pagination */}
            {posts.length > 10 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={posts.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
              />
            )}
          </div>
        )}
      </div>

      {/* View Post Modal */}
      {viewPostModal.post && (
        <ViewPostModal
          isOpen={viewPostModal.isOpen}
          onClose={() => setViewPostModal({ isOpen: false, post: null })}
          post={viewPostModal.post}
        />
      )}

      {/* Reject Post Modal */}
      {rejectPostModal.post && (
        <RejectPostModal
          isOpen={rejectPostModal.isOpen}
          onClose={() => setRejectPostModal({ isOpen: false, post: null })}
          onConfirm={handleReject}
          postTitle={rejectPostModal.post.title || undefined}
          postContent={rejectPostModal.post.content}
        />
      )}
    </div>
  );
};

export default PostsReview;
