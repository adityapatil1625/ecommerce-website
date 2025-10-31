import { LucideIcon } from 'lucide-react';

interface UploadCardProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const UploadCard = ({ icon: Icon, title, subtitle, accept, multiple = false, disabled = false, onChange }: UploadCardProps) => {
  return (
    <label className={`flex flex-col items-center justify-center gap-3 py-6 md:py-8 px-4 bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-dashed border-gray-300 rounded-xl text-gray-700 font-medium text-sm cursor-pointer transition-all hover:border-blue-500 hover:text-blue-600 hover:bg-gradient-to-br hover:from-blue-50 hover:to-blue-100 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      <Icon className="text-2xl md:text-3xl" />
      <div className="text-center">
        <p className="font-semibold">{title}</p>
        <p className="text-xs text-gray-500 font-normal mt-1">{subtitle}</p>
      </div>
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={onChange}
        disabled={disabled}
        className="hidden"
      />
    </label>
  );
};

export default UploadCard;
