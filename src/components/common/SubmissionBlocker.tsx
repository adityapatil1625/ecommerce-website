import { useEffect } from 'react';

interface SubmissionBlockerProps {
  isSubmitting: boolean;
  message?: string;
}

const SubmissionBlocker = ({ isSubmitting, message = 'Please wait a second... the form is submitting, don\'t go back.' }: SubmissionBlockerProps) => {
  useEffect(() => {
    if (!isSubmitting) return;

    // Prevent back navigation during submission
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
      return message;
    };

    // Add event listener
    window.addEventListener('beforeunload', handleBeforeUnload);

    // Cleanup
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isSubmitting, message]);

  if (!isSubmitting) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md mx-4 text-center">
        <div className="mb-4 flex justify-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Submitting Your Post</h3>
        <p className="text-gray-600 text-sm">{message}</p>
      </div>
    </div>
  );
};

export default SubmissionBlocker;
