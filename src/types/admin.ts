import { Timestamp } from 'firebase/firestore';
import { Post, PostStatus } from './post';
import { Listing, ListingStatus } from './marketplace';
import { User } from './user';

// Analytics & Dashboard Stats
export interface AdminAnalytics {
  totalPosts: number;
  totalListings: number;
  totalUsers: number;
  pendingPosts: number;
  pendingListings: number;
  approvedPosts: number;
  approvedListings: number;
  rejectedPosts: number;
  rejectedListings: number;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
  activeUsers24h: number;
  activeUsers7d: number;
  postsByType: {
    post: number;
    event: number;
    announcement: number;
  };
  listingsByCategory: {
    products: number;
    services: number;
    'local-goods': number;
    other: number;
  };
}

// Admin action log
export interface AdminLog {
  id: string;
  adminId: string;
  adminName: string;
  action: 'approve_post' | 'reject_post' | 'approve_listing' | 'reject_listing' | 'ban_user' | 'unban_user' | 'make_admin' | 'remove_admin' | 'verify_user';
  targetType: 'post' | 'listing' | 'user';
  targetId: string;
  targetTitle?: string;
  reason?: string;
  createdAt: Timestamp;
}

// Table filter types
export type PostFilter = 'all' | PostStatus;
export type ListingFilter = 'all' | ListingStatus;
export type UserFilter = 'all' | 'admins' | 'verified' | 'banned' | 'new';

// Table sort
export interface SortConfig {
  field: string;
  direction: 'asc' | 'desc';
}

// Pagination
export interface PaginationConfig {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

// Enhanced types with admin metadata
export interface PostWithActions extends Post {
  canApprove: boolean;
  canReject: boolean;
  canDelete: boolean;
}

export interface ListingWithActions extends Listing {
  canApprove: boolean;
  canReject: boolean;
  canDelete: boolean;
}

export interface UserWithActions extends User {
  canMakeAdmin: boolean;
  canBan: boolean;
  canVerify: boolean;
}

// Search and filter state
export interface FilterState {
  status?: string;
  type?: string;
  category?: string;
  village?: string;
  dateFrom?: Date;
  dateTo?: Date;
  searchQuery?: string;
}
