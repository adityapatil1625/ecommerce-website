import { Timestamp } from "firebase/firestore";

export type FollowingType = "user" | "village";
export type ReportReason = "spam" | "inappropriate" | "misleading" | "other";
export type ReportStatus = "pending" | "reviewed" | "actioned";
export type NotificationType =
  | "new_post"
  | "new_event"
  | "post_approved"
  | "post_rejected"
  | "new_follower";

export interface Like {
  id: string;
  userId: string;
  postId: string;
  createdAt: Timestamp;
}

export interface Follow {
  id: string;
  followerId: string; // who is following
  followingType: FollowingType;
  followingId: string; // user ID or village name
  createdAt: Timestamp;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  contentType: "post" | "listing";
  contentId: string;
  reason: ReportReason;
  description: string;
  status: ReportStatus;
  reviewedBy: string | null; // admin uid
  createdAt: Timestamp;
  reviewedAt: Timestamp | null;
}

export interface Notification {
  id: string;
  userId: string; // recipient
  type: NotificationType;
  title: string;
  message: string;
  link: string; // URL to content
  isRead: boolean;
  createdAt: Timestamp;
}

export interface NotificationData
  extends Omit<Notification, "id" | "createdAt"> {
  createdAt: Date;
}

export interface CreateReportData {
  contentType: "post" | "listing";
  contentId: string;
  reason: ReportReason;
  description: string;
}

export interface PriceRange {
  min: number;
  max?: number;
}

export interface specificationType {
  key: string;
  value: string;
}

export interface RatingType {
  userId: string;
  rate: number; // out of 5
  timestamp: Timestamp;
}

export interface InquiryType {
  userId: string;
  timestamp: Timestamp;
}

export interface ViewType {
  userId: string;
  timestamp: Timestamp;
}