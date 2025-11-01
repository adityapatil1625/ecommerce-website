import { Timestamp } from 'firebase/firestore';
import { PostType, PostStatus } from './enums';

// Re-export for backward compatibility
export { PostType, PostStatus };

export type Language = 'en' | 'kn';

export interface ShareData {
  totalCount: number;
  whatsappCount: number;
  instagramCount: number;
  facebookCount: number;
  copyCount: number;
}

export interface Post {
  id: string;
  type: PostType;
  authorId: string;
  authorName: string;
  authorPhoto: string | null;
  village: string; // author's village
  title: string | null; // for events
  content: string; // max 1000 chars
  media: string[]; // Firebase Storage URLs, max 4
  videoUrl?: string | null; // Firebase Storage URL for single video
  tags: string[];
  language: Language;
  isOfficial: boolean; // admin posts
  isPinned: boolean;
  status: PostStatus;
  eventDate: Timestamp | null; // events only (deprecated - use eventStartDate/eventEndDate)
  eventStartDate?: Timestamp | null; // event start date
  eventEndDate?: Timestamp | null; // event end date
  eventVenue?: string | null; // event venue
  location: string | null;
  likes: number;
  shares: number;
  share?: ShareData; // Share tracking with count and userIds
  reports: number;
  rsvpGoing: number; // count of users going to event
  rsvpInterested: number; // count of users interested in event
  createdAt: Timestamp;
  updatedAt: Timestamp;
  approvedAt: Timestamp | null;
  approvedBy: string | null; // admin uid
}

export interface PostData extends Omit<Post, 'id' | 'createdAt' | 'updatedAt' | 'approvedAt' | 'eventDate'> {
  createdAt: Date;
  updatedAt: Date;
  approvedAt: Date | null;
  eventDate: Date | null;
}

export interface CreatePostData {
  type: PostType;
  title?: string;
  content: string;
  media?: File[];
  video?: File | null;
  tags?: string[];
  eventDate?: Date;
  eventStartDate?: Date;
  eventEndDate?: Date;
  eventVenue?: string;
  location: string;
  language: Language;
}

export interface UpdatePostData {
  title?: string;
  content?: string;
  tags?: string[];
  location?: string;
  eventDate?: Date;
  eventStartDate?: Date;
  eventEndDate?: Date;
  eventVenue?: string;
}
