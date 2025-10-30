import { X } from 'lucide-react';

interface MediaPreviewProps {
  imagePreviews: string[];
  videoPreview: string | null;
  onRemoveImage: (index: number) => void;
  onRemoveVideo: () => void;
}

const MediaPreview = ({ imagePreviews, videoPreview, onRemoveImage, onRemoveVideo }: MediaPreviewProps) => {
  const hasMedia = imagePreviews.length > 0 || videoPreview;

  if (!hasMedia) return null;

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3 mt-3">
      {/* Image Previews */}
      {imagePreviews.map((preview, index) => (
        <div key={`image-${index}`} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
          <img
            src={preview}
            alt={`Preview ${index + 1}`}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={() => onRemoveImage(index)}
            className="absolute top-1.5 right-1.5 w-7 h-7 bg-black/70 text-white border-0 rounded-full cursor-pointer flex items-center justify-center transition-colors hover:bg-red-500"
          >
            <X className="text-base" />
          </button>
        </div>
      ))}

      {/* Video Preview */}
      {videoPreview && (
        <div className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
          <video
            src={videoPreview}
            className="w-full h-full object-cover"
            autoPlay
            muted
            loop
            playsInline
          />
          <button
            type="button"
            onClick={onRemoveVideo}
            className="absolute top-1.5 right-1.5 w-7 h-7 bg-black/70 text-white border-0 rounded-full cursor-pointer flex items-center justify-center transition-colors hover:bg-red-500"
          >
            <X className="text-base" />
          </button>
        </div>
      )}
    </div>
  );
};

export default MediaPreview;
