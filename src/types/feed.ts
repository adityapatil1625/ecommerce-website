import { Timestamp } from 'firebase/firestore';
import { SharePlatform } from './enums';

// Re-export for backward compatibility
export { SharePlatform };

export type FeedType = 'text' | 'image' | 'video' | 'event' | 'announcement';
export type FeedCategory = 'post' | 'event' | 'announcement';

export interface FeedAuthor {
  id: string;
  name: string;
  avatar?: string;
  role?: string; // e.g., 'Community Member', 'Admin', 'Verified'
}

export interface FeedMedia {
  type: 'image' | 'video';
  url: string;
  thumbnail?: string;
  alt?: string;
}

// Event-specific fields
export interface EventDetails {
  startDate: Timestamp;
  endDate: Timestamp;
  organizer?: FeedAuthor; // Optional, defaults to post author
  venue?: string;
  rsvpGoing: number;
  rsvpInterested: number;
  // Future scalability
  capacity?: number;
  isRecurring?: boolean;
  recurringPattern?: string;
  ticketUrl?: string;
  registrationRequired?: boolean;
}

// Announcement-specific fields
export interface AnnouncementDetails {
  expiryDate?: Timestamp;
  // Future scalability
  priority?: 'normal' | 'important' | 'urgent';
  targetAudience?: string[];
  isRead?: boolean;
}

export interface ShareData {
  totalCount: number;
  whatsappCount: number;
  instagramCount: number;
  facebookCount: number;
  copyCount: number;
}

export interface FeedPost {
  id: string;
  type: FeedType;
  category: FeedCategory; // Main category for filtering
  title?: string;
  content: string;
  author: FeedAuthor;
  media?: FeedMedia[];
  tags?: string[];
  location?: string;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
  likes: number;
  comments: number;
  shares: number;
  share?: ShareData; // Share tracking with count and userIds
  isVerified?: boolean; // For official announcements
  isPinned?: boolean;

  // Category-specific details
  eventDetails?: EventDetails;
  announcementDetails?: AnnouncementDetails;
}

export interface FeedComment {
  id: string;
  feedId: string;
  author: FeedAuthor;
  content: string;
  createdAt: Timestamp;
  likes: number;
}

export interface FeedLike {
  id: string;
  feedId: string;
  userId: string;
  createdAt: Timestamp;
}

// RSVP tracking for events
export interface EventRSVP {
  id: string;
  feedId: string;
  userId: string;
  userName: string;
  status: 'going' | 'interested';
  createdAt: Timestamp;
}

// Share tracking
export interface ShareRecord {
  id: string;
  feedId: string;
  userId: string;
  userName: string;
  platform: SharePlatform;
  createdAt: Timestamp;
}
