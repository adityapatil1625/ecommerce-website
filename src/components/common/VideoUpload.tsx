import { useState, useRef } from 'react';
import { Video } from 'lucide-react';
import { validateVideo } from '@utils/videoValidation';
import toast from 'react-hot-toast';

interface VideoUploadProps {
  onVideoSelect: (file: File | null) => void;
  video: File | null;
  videoPreview?: string | null;
  disabled?: boolean;
}

const VideoUpload = ({ onVideoSelect, video, disabled = false }: VideoUploadProps) => {
  const [isValidating, setIsValidating] = useState(false);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleVideoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setIsValidating(true);

    try {
      const validation = await validateVideo(file);

      if (!validation.isValid) {
        toast.error(validation.error || 'Invalid video file');
        if (videoInputRef.current) {
          videoInputRef.current.value = '';
        }
        return;
      }

      // Pass the file to parent component
      onVideoSelect(file);

      toast.success(`Video validated successfully! Duration: ${validation.duration?.toFixed(1)}s`);
    } catch (error) {
      console.error('Video validation error:', error);
      toast.error('Failed to validate video');
      if (videoInputRef.current) {
        videoInputRef.current.value = '';
      }
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <>
      {video && (
        <div className="text-xs md:text-sm text-green-700 font-semibold bg-green-50 px-4 py-2.5 rounded-lg border border-green-200">
          ✓ Only one video allowed per post
        </div>
      )}
      {disabled && !video && (
        <div className="text-xs md:text-sm text-amber-700 font-semibold bg-amber-50 px-4 py-2.5 rounded-lg border border-amber-200">
          ⓘ Remove photos to upload a video
        </div>
      )}
      <label className={`flex flex-col items-center justify-center gap-3 py-6 md:py-8 px-4 bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-dashed border-gray-300 rounded-xl text-gray-700 font-medium text-sm md:text-base transition-all ${
        disabled || isValidating || video
          ? 'opacity-50 cursor-not-allowed'
          : 'cursor-pointer hover:border-blue-500 hover:text-blue-600 hover:bg-gradient-to-br hover:from-blue-50 hover:to-blue-100'
      }`}>
        <Video className="text-2xl md:text-3xl" />
        <div className="text-center">
          <p className="font-semibold">{isValidating ? 'Validating video...' : video ? 'Video uploaded' : 'Click to upload video'}</p>
          <p className="text-xs md:text-sm text-gray-500 font-normal mt-1">
            Max size: 30MB | Max duration: 30s | Formats: MP4, WebM, MOV
          </p>
        </div>
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          onChange={handleVideoSelect}
          disabled={disabled || isValidating || !!video}
          className="hidden"
        />
      </label>
    </>
  );
};

export default VideoUpload;
