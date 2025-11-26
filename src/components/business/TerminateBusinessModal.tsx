import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface TerminateBusinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
  businessName: string;
  productsCount: number;
  servicesCount: number;
}

export const TerminateBusinessModal: React.FC<TerminateBusinessModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  businessName,
  productsCount,
  servicesCount,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [reason, setReason] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);

  const CONFIRM_PHRASE = 'DELETE MY BUSINESS';
  const isConfirmTextValid = confirmText === CONFIRM_PHRASE;

  const handleFirstConfirm = () => {
    if (!reason.trim()) {
      return;
    }
    setStep(2);
  };

  const handleFinalConfirm = async () => {
    if (!isConfirmTextValid || loading) return;

    setLoading(true);
    try {
      await onConfirm(reason);
      handleClose();
    } catch (error) {
      console.error('Error terminating business:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setReason('');
    setConfirmText('');
    setLoading(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-200">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Terminate Business
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Step {step} of 2
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={loading}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {step === 1 ? (
            <>
              <div className="mb-4">
                <p className="text-sm text-gray-700 mb-3">
                  You are about to permanently terminate{' '}
                  <span className="font-semibold">{businessName}</span>.
                </p>

                {/* Warning Box */}
                <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 space-y-2">
                  <p className="text-sm font-semibold text-red-900">
                    ⚠️ This action will:
                  </p>
                  <ul className="text-sm text-red-800 space-y-1 ml-4">
                    <li className="list-disc">
                      Delete {productsCount} product{productsCount !== 1 ? 's' : ''}
                    </li>
                    <li className="list-disc">
                      Delete {servicesCount} service{servicesCount !== 1 ? 's' : ''}
                    </li>
                    <li className="list-disc">
                      Remove your BUSINESS_OWNER role
                    </li>
                    <li className="list-disc">
                      Hide your business from all public views
                    </li>
                    <li className="list-disc">
                      Mark your business as inactive in the system
                    </li>
                  </ul>
                  <p className="text-sm font-semibold text-red-900 mt-3">
                    This action cannot be undone!
                  </p>
                </div>
              </div>

              {/* Reason Input */}
              <div className="mb-6">
                <label
                  htmlFor="reason"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Reason for termination <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Please provide a reason for terminating your business..."
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none text-sm"
                  disabled={loading}
                />
                <p className="text-xs text-gray-500 mt-1">
                  This helps us improve our platform
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={handleClose}
                  disabled={loading}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFirstConfirm}
                  disabled={!reason.trim() || loading}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continue
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="mb-4">
                <p className="text-sm text-gray-700 mb-3">
                  This is your final confirmation. Once you proceed, your
                  business and all associated data will be permanently deleted.
                </p>

                {/* Final Warning */}
                <div className="bg-red-100 border-2 border-red-300 rounded-lg p-4 mb-4">
                  <p className="text-sm font-bold text-red-900 mb-2">
                    🚨 FINAL WARNING
                  </p>
                  <p className="text-sm text-red-800">
                    Are you absolutely sure? This will permanently delete:
                  </p>
                  <ul className="text-sm text-red-800 mt-2 space-y-1 ml-4">
                    <li className="list-disc font-semibold">{businessName}</li>
                    <li className="list-disc">
                      {productsCount} product{productsCount !== 1 ? 's' : ''}
                    </li>
                    <li className="list-disc">
                      {servicesCount} service{servicesCount !== 1 ? 's' : ''}
                    </li>
                  </ul>
                </div>
              </div>

              {/* Confirmation Input */}
              <div className="mb-6">
                <label
                  htmlFor="confirmText"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Type{' '}
                  <span className="font-mono font-bold text-red-600">
                    {CONFIRM_PHRASE}
                  </span>{' '}
                  to confirm
                </label>
                <input
                  id="confirmText"
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder={CONFIRM_PHRASE}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm font-mono"
                  disabled={loading}
                  autoComplete="off"
                />
                {confirmText && !isConfirmTextValid && (
                  <p className="text-xs text-red-600 mt-1">
                    Text doesn't match. Please type exactly: {CONFIRM_PHRASE}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  disabled={loading}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium disabled:opacity-50"
                >
                  Back
                </button>
                <button
                  onClick={handleFinalConfirm}
                  disabled={!isConfirmTextValid || loading}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Terminating...
                    </>
                  ) : (
                    'Delete Forever'
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
