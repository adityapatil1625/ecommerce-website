import { Link } from 'lucide-react';
import { FaInstagram, FaFacebookF } from 'react-icons/fa';
import { RiWhatsappLine } from 'react-icons/ri';
import { SharePlatform } from '@/types/feed';

export const getPlatformLabel = (platform: SharePlatform | 'all'): string => {
  if (platform === 'all') return 'All';

  const labels: Record<SharePlatform, string> = {
    [SharePlatform.WHATSAPP]: 'WhatsApp',
    [SharePlatform.INSTAGRAM]: 'Instagram',
    [SharePlatform.FACEBOOK]: 'Facebook',
    [SharePlatform.COPY]: 'Copy Link',
  };

  return labels[platform];
};

export const getPlatformIcon = (platform: SharePlatform, className?: string) => {
  const iconClass = className || 'w-4 h-4';

  const icons: Record<SharePlatform, JSX.Element> = {
    [SharePlatform.WHATSAPP]: <RiWhatsappLine className={iconClass} />,
    [SharePlatform.INSTAGRAM]: <FaInstagram className={iconClass} />,
    [SharePlatform.FACEBOOK]: <FaFacebookF className={iconClass} />,
    [SharePlatform.COPY]: <Link className={iconClass} />,
  };

  return icons[platform];
};

export const getPlatformIconWithColor = (platform: SharePlatform) => {
  const icons: Record<SharePlatform, JSX.Element> = {
    [SharePlatform.WHATSAPP]: <RiWhatsappLine className="w-3.5 h-3.5 text-green-600" />,
    [SharePlatform.INSTAGRAM]: <FaInstagram className="w-3.5 h-3.5 text-pink-600" />,
    [SharePlatform.FACEBOOK]: <FaFacebookF className="w-3.5 h-3.5 text-blue-600" />,
    [SharePlatform.COPY]: <Link className="w-3.5 h-3.5 text-gray-600" />,
  };

  return icons[platform];
};
