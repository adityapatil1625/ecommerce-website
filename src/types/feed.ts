import { Timestamp } from 'firebase/firestore';
import { SharePlatform } from './enums';
import { BaseType } from './core';

// Re-export for backward compatibility
export { SharePlatform };

export type FeedType = 'text' | 'image' | 'video' | 'event' | 'announcement';
export type FeedCategory = 'post' | 'event' | 'announcement';

export interface FeedAuthor {
  id: string;
  name: string;
  avatar?: string;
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
  venue?: string | null;
  rsvpGoing: number;
  rsvpInterested: number;
}

// Announcement-specific fields
export interface AnnouncementDetails {
  expiryDate?: Timestamp;
}

export interface FeedPost extends BaseType {
  type: FeedType;
  category: FeedCategory; // Main category for filtering
  title?: string;
  content: string;
  author: FeedAuthor;
  media?: FeedMedia[];
  tags?: string[];
  location?: string;
  likes: number;
  shares: number; // Total share count (like likes)

  // Category-specific details
  eventDetails?: EventDetails;
  announcementDetails?: AnnouncementDetails;
}
