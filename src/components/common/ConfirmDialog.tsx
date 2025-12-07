import { X, AlertCircle, CheckCircle, AlertTriangle, Info } from "lucide-react";

export enum ConfirmDialogVariant {
  DANGER = "danger",
  WARNING = "warning",
  INFO = "info",
  SUCCESS = "success",
}

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmDialogVariant;
  isLoading?: boolean;
}

const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  variant = ConfirmDialogVariant.INFO,
  isLoading = false,
}: ConfirmDialogProps) => {
  if (!isOpen) return null;

  // Default content based on variant
  const variantDefaults: Record<
    ConfirmDialogVariant,
    Pick<
      ConfirmDialogProps,
      "title" | "message" | "confirmText" | "cancelText"
    > & {
      title: string;
      message: string;
      confirmText: string;
      cancelText: string;
    }
  > = {
    [ConfirmDialogVariant.DANGER]: {
      title: "Are you sure?",
      message: "This action cannot be undone. Please confirm to proceed.",
      confirmText: "Confirm",
      cancelText: "Cancel",
    },
    [ConfirmDialogVariant.WARNING]: {
      title: "Warning",
      message: "Please review your action before proceeding.",
      confirmText: "Continue",
      cancelText: "Go Back",
    },
    [ConfirmDialogVariant.INFO]: {
      title: "Confirmation",
      message: "Please confirm to continue with this action.",
      confirmText: "Confirm",
      cancelText: "Cancel",
    },
    [ConfirmDialogVariant.SUCCESS]: {
      title: "Confirm Action",
      message: "Are you ready to proceed?",
      confirmText: "Proceed",
      cancelText: "Cancel",
    },
  };

  // Use provided values or fall back to variant defaults
  const defaults = variantDefaults[variant];
  const displayTitle = title ?? defaults.title;
  const displayMessage = message ?? defaults.message;
  const displayConfirmText = confirmText ?? defaults.confirmText;
  const displayCancelText = cancelText ?? defaults.cancelText;

  const variantStyles = {
    [ConfirmDialogVariant.DANGER]: {
      icon: AlertCircle,
      iconColor: "text-red-600",
      iconBg: "bg-red-100",
      button: "bg-red-600 hover:bg-red-700 focus:ring-red-500",
    },
    [ConfirmDialogVariant.WARNING]: {
      icon: AlertTriangle,
      iconColor: "text-amber-600",
      iconBg: "bg-amber-100",
      button: "bg-amber-600 hover:bg-amber-700 focus:ring-amber-500",
    },
    [ConfirmDialogVariant.INFO]: {
      icon: Info,
      iconColor: "text-blue-600",
      iconBg: "bg-blue-100",
      button: "bg-blue-600 hover:bg-blue-700 focus:ring-blue-500",
    },
    [ConfirmDialogVariant.SUCCESS]: {
      icon: CheckCircle,
      iconColor: "text-green-600",
      iconBg: "bg-green-100",
      button: "bg-green-600 hover:bg-green-700 focus:ring-green-500",
    },
  };

  const style = variantStyles[variant];
  const Icon = style.icon;

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl w-full max-w-md shadow-2xl transform transition-all duration-300 overflow-hidden"
      >
        {/* Header with Icon */}
        <div className="relative p-6 pb-4">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200 transition-colors duration-200"
            disabled={isLoading}
          >
            <X className="w-4 h-4" />
          </button>

          {/* Title with Icon */}
          <div className="flex items-center gap-3 mb-3">
            <div
              className={`flex-shrink-0 w-8 h-8 rounded-full ${style.iconBg} flex items-center justify-center`}
            >
              <Icon className={`w-[1.2rem] h-[1.2rem] ${style.iconColor}`} />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-gray-900">
              {displayTitle}
            </h3>
          </div>

          {/* Message - Full Width */}
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            {displayMessage}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-row gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 px-3 py-2 sm:px-3.5 sm:py-2.5 border-2 border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-100 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
          >
            {displayCancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 px-3 py-2 sm:px-3.5 sm:py-2.5 ${style.button} text-white rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base`}
          >
            {isLoading ? (
              <>
                <svg
                  className="animate-spin h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span>Processing...</span>
              </>
            ) : (
              displayConfirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
