import { Timestamp } from 'firebase/firestore';

export type FeedType = 'text' | 'image' | 'video' | 'event' | 'announcement';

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

export interface FeedPost {
  id: string;
  type: FeedType;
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
  isVerified?: boolean; // For official announcements
  isPinned?: boolean;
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
