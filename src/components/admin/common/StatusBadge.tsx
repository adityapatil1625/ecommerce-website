import { PostStatus } from '@/types/post';
import { ListingStatus } from '@/types/marketplace';

interface StatusBadgeProps {
  status: PostStatus | ListingStatus;
}

const StatusBadge = ({ status }: StatusBadgeProps) => {
  const config: Record<string, { label: string; className: string }> = {
    pending: {
      label: 'Pending',
      className: 'bg-status-pending/10 text-status-pending border-status-pending/20',
    },
    approved: {
      label: 'Approved',
      className: 'bg-status-approved/10 text-status-approved border-status-approved/20',
    },
    rejected: {
      label: 'Rejected',
      className: 'bg-status-rejected/10 text-status-rejected border-status-rejected/20',
    },
    sold: {
      label: 'Sold',
      className: 'bg-gray-100 text-gray-600 border-gray-200',
    },
    draft: {
      label: 'Draft',
      className: 'bg-gray-100 text-gray-600 border-gray-200',
    },
  };

  const { label, className } = config[status] || config.pending;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${className}`}>
      {label}
    </span>
  );
};

export default StatusBadge;
