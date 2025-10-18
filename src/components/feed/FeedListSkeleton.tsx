import FeedCardSkeleton from './FeedCardSkeleton';

interface FeedListSkeletonProps {
  count?: number;
}

const FeedListSkeleton = ({ count = 5 }: FeedListSkeletonProps) => {
  return (
    <div className="space-y-4" role="status" aria-label="Loading posts">
      {Array.from({ length: count }).map((_, index) => (
        <FeedCardSkeleton key={index} />
      ))}
    </div>
  );
};

export default FeedListSkeleton;
