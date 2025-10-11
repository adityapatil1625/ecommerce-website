import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, XCircle } from 'lucide-react';
import { Image } from 'lucide-react';
import { Post } from '@/types/post';
import { updatePost, getPost } from '@services/firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@config/firebase';
import toast from 'react-hot-toast';

interface EditPostModalProps {
  postId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const EditPostModal = ({ postId, isOpen, onClose, onSuccess }: EditPostModalProps) => {
  const [loading, setLoading] = useState(false);
  const [loadingPost, setLoadingPost] = useState(false);
  const [post, setPost] = useState<Post | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    tags: [] as string[],
    eventStartDateTime: '',
    eventEndDateTime: '',
    eventVenue: '',
  });
  const [tagInput, setTagInput] = useState('');
  const [newImages, setNewImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen && postId) {
      loadPost();
    } else if (!isOpen) {
      // Reset state when modal closes
      setPost(null);
      setFormData({ title: '', content: '', tags: [], eventStartDateTime: '', eventEndDateTime: '', eventVenue: '' });
      setTagInput('');
      setNewImages([]);
      setExistingImages([]);
      setLoading(false);
    }
  }, [isOpen, postId]);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, loading, onClose]);

  const loadPost = async () => {
    setLoadingPost(true);
    try {
      const postData = await getPost(postId);
      if (postData) {
        setPost(postData);

        // Format event dates for datetime-local input
        let eventStartDateTime = '';
        let eventEndDateTime = '';
        if (postData.eventStartDate) {
          const startDate = postData.eventStartDate.toDate();
          eventStartDateTime = startDate.toISOString().slice(0, 16);
        }
        if (postData.eventEndDate) {
          const endDate = postData.eventEndDate.toDate();
          eventEndDateTime = endDate.toISOString().slice(0, 16);
        }

        setFormData({
          title: postData.title || '',
          content: postData.content,
          tags: postData.tags || [],
          eventStartDateTime,
          eventEndDateTime,
          eventVenue: postData.eventVenue || '',
        });
        setExistingImages(postData.media || []);
      } else {
        toast.error('Post not found');
        onClose();
      }
    } catch (error) {
      console.error('Error loading post:', error);
      toast.error('Failed to load post');
      onClose();
    } finally {
      setLoadingPost(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    const files = Array.from(e.target.files);
    const totalImages = existingImages.length + newImages.length + files.length;

    if (totalImages > 4) {
      toast.error('Maximum 4 images allowed');
      return;
    }

    setNewImages([...newImages, ...files]);
  };

  const removeNewImage = (index: number) => {
    setNewImages(newImages.filter((_, i) => i !== index));
  };

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag) && formData.tags.length < 5) {
      setFormData({ ...formData, tags: [...formData.tags, tag] });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter(tag => tag !== tagToRemove),
    });
  };

  const uploadImages = async (): Promise<string[]> => {
    const uploadPromises = newImages.map(async (file) => {
      const timestamp = Date.now();
      const filename = `posts/${postId}/${timestamp}_${file.name}`;
      const storageRef = ref(storage, filename);

      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      return downloadURL;
    });

    return await Promise.all(uploadPromises);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.content.trim()) {
      toast.error('Content is required');
      return;
    }

    if (formData.content.length > 1000) {
      toast.error('Content must be less than 1000 characters');
      return;
    }

    setLoading(true);
    const loadingToast = toast.loading('Updating post...');

    try {
      // Upload new images first if any
      let newImageUrls: string[] = [];
      if (newImages.length > 0) {
        toast.loading('Uploading images...', { id: loadingToast });
        newImageUrls = await uploadImages();
      }

      // Combine existing and new images
      const allMedia = [...existingImages, ...newImageUrls];

      // Prepare update data
      const updateData: any = {
        title: formData.title.trim() || undefined,
        content: formData.content.trim(),
        tags: formData.tags,
      };

      // Add event-specific fields if it's an event
      if (post?.type === 'event') {
        if (formData.eventStartDateTime) {
          updateData.eventStartDate = new Date(formData.eventStartDateTime);
        }
        if (formData.eventEndDateTime) {
          updateData.eventEndDate = new Date(formData.eventEndDateTime);
        }
        if (formData.eventVenue) {
          updateData.eventVenue = formData.eventVenue.trim();
        }
      }

      // Add media only if there are new images
      if (newImages.length > 0) {
        updateData.media = allMedia;
      }

      // Update the post
      toast.loading('Saving changes...', { id: loadingToast });
      await updatePost(postId, updateData);

      toast.success('Post updated successfully!', { id: loadingToast });

      // Wait a bit before closing to show success message
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 500);
    } catch (error) {
      console.error('Error updating post:', error);
      toast.error(`Failed to update post: ${error instanceof Error ? error.message : 'Unknown error'}`, { id: loadingToast });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
              <h2 className="text-xl font-bold text-gray-900">Edit Post</h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                disabled={loading}
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            {loadingPost ? (
              <div className="p-12 flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                <p className="text-gray-600 font-medium">Loading post...</p>
              </div>
            ) : !post ? (
              <div className="p-12 flex flex-col items-center justify-center">
                <p className="text-gray-600 font-medium">Post not found</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> You can edit {post.type === 'event' ? 'title, event details, description' : 'title, description'}, tags, and add more images.
                  Location and post type cannot be changed.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Post Type (Cannot be changed)
                </label>
                <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-600 capitalize">
                  {post.type}
                </div>
              </div>

              {post.location && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Location (Cannot be changed)
                  </label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-600">
                    {post.location}
                  </div>
                </div>
              )}

              {post.type === 'event' && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Title
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Event title"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Event Start Date & Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={formData.eventStartDateTime}
                      onChange={(e) => setFormData({ ...formData, eventStartDateTime: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Event End Date & Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={formData.eventEndDateTime}
                      onChange={(e) => setFormData({ ...formData, eventEndDateTime: e.target.value })}
                      min={formData.eventStartDateTime}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Event Venue
                    </label>
                    <input
                      type="text"
                      value={formData.eventVenue}
                      onChange={(e) => setFormData({ ...formData, eventVenue: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter venue location"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={6}
                  placeholder="What's on your mind?"
                  maxLength={1000}
                  required
                />
                <div className="mt-1 text-right text-sm text-gray-500">
                  {formData.content.length}/1000
                </div>
              </div>

              {existingImages.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Existing Images (Cannot be removed)
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    {existingImages.map((url, index) => (
                      <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200">
                        <img src={url} alt={`Existing ${index + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {existingImages.length < 4 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Add More Images (Max {4 - existingImages.length} more)
                  </label>

                  {newImages.length > 0 && (
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      {newImages.map((file, index) => (
                        <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200">
                          <img
                            src={URL.createObjectURL(file)}
                            alt={`New ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeNewImage(index)}
                            className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <label className="flex items-center justify-center gap-2 px-6 py-4 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors">
                    <Image className="w-6 h-6 text-gray-400" />
                    <span className="text-sm font-medium text-gray-600">
                      {newImages.length > 0 ? 'Add More Images' : 'Add Images'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageSelect}
                      className="hidden"
                      disabled={existingImages.length + newImages.length >= 4}
                    />
                  </label>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Tags (Max 5)
                </label>
                <div className="flex gap-2 mb-3 flex-wrap">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="hover:text-blue-900"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </span>
                  ))}
                </div>
                {formData.tags.length < 5 && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Add a tag"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-semibold transition-colors"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading}
                >
                  {loading ? 'Updating...' : 'Update Post'}
                </button>
              </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default EditPostModal;
