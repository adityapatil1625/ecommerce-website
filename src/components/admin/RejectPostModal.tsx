import { useState } from 'react';
import { X, AlertTriangle, XCircle } from 'lucide-react';

interface RejectPostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
  postTitle?: string;
  postContent: string;
}

const RejectPostModal = ({
  isOpen,
  onClose,
  onConfirm,
  postTitle,
  postContent,
}: RejectPostModalProps) => {
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError('Please provide a reason for rejection');
      return;
    }

    if (reason.trim().length < 10) {
      setError('Reason must be at least 10 characters');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await onConfirm(reason.trim());
      // Modal will close from parent component after successful rejection
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject post');
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (isLoading) return;
    setReason('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
              <XCircle className="w-5 h-5 text-orange-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Reject Post</h2>
          </div>
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Warning Banner */}
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-orange-900 mb-2">
                  Post Rejection
                </h3>
                <p className="text-sm text-orange-800 mb-3">
                  You are about to reject this post. This action will:
                </p>
                <ul className="text-sm text-orange-800 space-y-1.5 list-disc list-inside">
                  <li>Mark the post as rejected</li>
                  <li>Hide the post from public view</li>
                  <li>Notify the author (if notifications are enabled)</li>
                  <li>Record the rejection reason for audit</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Post Preview */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Post Preview
            </h4>
            {postTitle && (
              <p className="text-sm font-semibold text-gray-900 mb-2">{postTitle}</p>
            )}
            <p className="text-sm text-gray-600 line-clamp-3">{postContent}</p>
          </div>

          {/* Reason Input */}
          <div>
            <label htmlFor="rejection-reason" className="block text-sm font-medium text-gray-900 mb-2">
              Reason for Rejection <span className="text-red-600">*</span>
            </label>
            <textarea
              id="rejection-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
              disabled={isLoading}
              placeholder="Provide a detailed reason for rejecting this post (minimum 10 characters)..."
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed text-sm resize-none"
            />
            <p className="mt-1.5 text-xs text-gray-500">
              Common reasons: Inappropriate content, spam, violation of community guidelines, false information, etc.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading || !reason.trim()}
            className="px-4 py-2.5 text-sm font-medium text-white bg-orange-600 rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Rejecting...
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4" />
                Reject Post
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RejectPostModal;
