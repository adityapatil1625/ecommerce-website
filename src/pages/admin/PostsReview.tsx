import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Check,
  X,
  Eye,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Post, PostStatus } from "@/types/post";
import {
  getPostsByStatus,
  approvePost,
  rejectPost,
} from "@services/firebase/firestore";
import { useAuth } from "@hooks/useAuth";
import toast from "react-hot-toast";
import ViewPostModal from "@/components/admin/ViewPostModal";
import RejectPostModal from "@/components/admin/RejectPostModal";

const PostsReview = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<PostStatus>(
    (searchParams.get("status") as PostStatus) || PostStatus.APPROVED
  );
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
    <div className="space-y-6">
      {/* Header with Filter Tabs */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Posts Review</h1>
          <p className="text-gray-600 mt-1">
            Review and moderate community posts
          </p>
        </div>

        {/* Filter Tabs - Moved to Top Right */}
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
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center gap-2">
                  <select
                    value={itemsPerPage}
                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                    className="px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white cursor-pointer"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <span className="text-sm text-gray-600">
                    <span className="font-medium text-gray-900">
                      {startIndex + 1}-{Math.min(endIndex, posts.length)}
                    </span>{" "}
                    of{" "}
                    <span className="font-medium text-gray-900">
                      {posts.length}
                    </span>
                  </span>
                </div>
                {totalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={currentPage === 1}
                      className="inline-flex items-center px-2 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (page) => {
                          // Show first page, last page, current page, and pages around current
                          const showPage =
                            page === 1 ||
                            page === totalPages ||
                            Math.abs(page - currentPage) <= 1;
                          const showEllipsis =
                            (page === 2 && currentPage > 3) ||
                            (page === totalPages - 1 &&
                              currentPage < totalPages - 2);

                          if (showEllipsis) {
                            return (
                              <span key={page} className="px-2 text-gray-400">
                                ...
                              </span>
                            );
                          }

                          if (!showPage) return null;

                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                                currentPage === page
                                  ? "bg-blue-600 text-white font-medium"
                                  : "text-gray-700 bg-white border border-gray-300 hover:bg-gray-50"
                              }`}
                            >
                              {page}
                            </button>
                          );
                        }
                      )}
                    </div>
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="inline-flex items-center px-2 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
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
