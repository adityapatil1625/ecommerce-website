import { useState } from 'react';
import { X, User, MapPin, Calendar, Image as ImageIcon, MessageSquare, Heart, Share2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Post } from '@/types/post';

interface ViewPostModalProps {
  isOpen: boolean;
  onClose: () => void;
  post: Post;
}

const ViewPostModal = ({ isOpen, onClose, post }: ViewPostModalProps) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  if (!isOpen) return null;

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const nextImage = () => {
    if (post.media && post.media.length > 0) {
      setCurrentImageIndex((prev) => (prev + 1) % post.media.length);
    }
  };

  const previousImage = () => {
    if (post.media && post.media.length > 0) {
      setCurrentImageIndex((prev) => (prev - 1 + post.media.length) % post.media.length);
    }
  };

  const getPostTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'announcement':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'event':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'general':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'news':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Post Details</h2>
              <p className="text-sm text-gray-500">View complete post information</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Type & Engagement Stats */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border capitalize ${getPostTypeColor(post.type)}`}>
                {post.type}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-red-600" />
                <span className="text-sm font-semibold text-gray-900">{post.likes || 0}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-green-600" />
                <span className="text-sm font-semibold text-gray-900">{post.shares || 0}</span>
              </div>
            </div>
          </div>

          {/* Author Information */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Author Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-500">Name</p>
                  <p className="text-sm font-medium text-gray-900">{post.authorName}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-500">Village</p>
                  <p className="text-sm font-medium text-gray-900">{post.village || 'N/A'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-500">Created At</p>
                  <p className="text-sm font-medium text-gray-900">{formatDate(post.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-500">Updated At</p>
                  <p className="text-sm font-medium text-gray-900">{formatDate(post.updatedAt)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Post Content */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Post Content</h3>
            {post.title && (
              <h4 className="text-lg font-semibold text-gray-900 mb-2">{post.title}</h4>
            )}
            <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
              {post.content}
            </p>
          </div>

          {/* Media Carousel */}
          {post.media && post.media.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Media ({post.media.length})
              </h3>
              <div className="relative">
                {/* Main Image */}
                <div className="relative group">
                  <a
                    href={post.media[currentImageIndex]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <img
                      src={post.media[currentImageIndex]}
                      alt={`Post media ${currentImageIndex + 1}`}
                      className="w-full h-64 object-contain bg-gray-100 rounded-lg border border-gray-200 cursor-pointer"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center rounded-lg pointer-events-none">
                      <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity text-sm font-medium">
                        Click to view full size
                      </span>
                    </div>
                  </a>

                  {/* Navigation Arrows - Only show if more than 1 image */}
                  {post.media.length > 1 && (
                    <>
                      <button
                        onClick={previousImage}
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center transition-colors"
                        aria-label="Previous image"
                      >
                        <ChevronLeft className="w-6 h-6" />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center transition-colors"
                        aria-label="Next image"
                      >
                        <ChevronRight className="w-6 h-6" />
                      </button>
                    </>
                  )}
                </div>

                {/* Image Counter */}
                {post.media.length > 1 && (
                  <div className="absolute bottom-3 right-3 bg-black/70 text-white px-3 py-1 rounded-full text-xs font-medium">
                    {currentImageIndex + 1} / {post.media.length}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewPostModal;
