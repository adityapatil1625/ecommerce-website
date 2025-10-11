import type { FeedPost } from '@/types/feed';

interface AnnouncementCardProps {
  feed: FeedPost;
}

const AnnouncementCard = ({ feed }: AnnouncementCardProps) => {
  const announcementDetails = feed.announcementDetails;

  if (!announcementDetails) return null;

  // Check if announcement is expired - don't render if expired
  if (announcementDetails.expiryDate) {
    const now = new Date();
    const expiryDate = announcementDetails.expiryDate.toDate();
    if (expiryDate.getTime() <= now.getTime()) {
      return null;
    }
  }

  // Announcement card is now just a wrapper - styling handled by FeedCard
  return null;
};

export default AnnouncementCard;
