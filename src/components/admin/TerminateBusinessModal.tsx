import { useState } from 'react';
import { X, AlertTriangle, Ban } from 'lucide-react';

interface TerminateBusinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
  businessName: string;
  businessId: string;
}

const TerminateBusinessModal = ({
  isOpen,
  onClose,
  onConfirm,
  businessName,
  businessId,
}: TerminateBusinessModalProps) => {
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError('Please provide a reason for termination');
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
      // Modal will close from parent component after successful termination
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to terminate business');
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
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <Ban className="w-5 h-5 text-red-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Terminate Business</h2>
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
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-red-900 mb-2">
                  Critical Action - This Cannot Be Undone
                </h3>
                <p className="text-sm text-red-800 mb-3">
                  You are about to permanently terminate <span className="font-semibold">{businessName}</span>. This action will:
                </p>
                <ul className="text-sm text-red-800 space-y-1.5 list-disc list-inside">
                  <li>Deactivate the business account immediately</li>
                  <li>Deactivate all associated products</li>
                  <li>Deactivate all associated services</li>
                  <li>Remove BUSINESS_OWNER role from the owner</li>
                  <li>Make all content invisible to public users</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Business Info */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Business Details
            </h4>
            <div className="space-y-1">
              <p className="text-sm text-gray-900">
                <span className="font-medium">Name:</span> {businessName}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">ID:</span> {businessId}
              </p>
            </div>
          </div>

          {/* Reason Input */}
          <div>
            <label htmlFor="termination-reason" className="block text-sm font-medium text-gray-900 mb-2">
              Reason for Termination <span className="text-red-600">*</span>
            </label>
            <textarea
              id="termination-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
              disabled={isLoading}
              placeholder="Provide a detailed reason for terminating this business (minimum 10 characters)..."
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed text-sm resize-none"
            />
            <p className="mt-1.5 text-xs text-gray-500">
              This reason will be recorded in the system for audit purposes.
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
            className="px-4 py-2.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Terminating...
              </>
            ) : (
              <>
                <Ban className="w-4 h-4" />
                Terminate Business
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TerminateBusinessModal;
