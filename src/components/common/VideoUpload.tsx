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

const VideoUpload = ({ onVideoSelect, video, videoPreview, disabled = false }: VideoUploadProps) => {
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
        <div className="text-xs text-green-600 font-medium bg-green-50 px-3 py-2 rounded-lg">
          Only one video allowed per post
        </div>
      )}
      <label className={`flex flex-col items-center justify-center gap-2 py-5 md:py-6 px-4 bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 font-medium text-xs md:text-sm transition-all ${
        disabled || isValidating || video
          ? 'opacity-50 cursor-not-allowed'
          : 'cursor-pointer hover:border-primary hover:text-primary hover:bg-blue-50'
      }`}>
        <Video className="text-lg md:text-xl" />
        <span>{isValidating ? 'Validating video...' : video ? 'Video uploaded' : 'Click to upload video'}</span>
        <span className="text-[11px] md:text-xs text-gray-500 font-normal">
          Max size: 30MB | Max duration: 30s | Formats: MP4, WebM, MOV
        </span>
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
