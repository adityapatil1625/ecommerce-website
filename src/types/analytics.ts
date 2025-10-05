import { Timestamp } from 'firebase/firestore';

export interface DailyAnalytics {
  date: string; // YYYY-MM-DD
  totalUsers: number;
  activeUsers: number; // logged in that day
  newUsers: number;
  totalPosts: number;
  postsByCategory: {
    post: number;
    event: number;
    announcement: number;
  };
  totalListings: number;
  listingsByCategory: {
    products: number;
    services: number;
    'local-goods': number;
    other: number;
  };
  totalLikes: number;
  totalShares: number;
  updatedAt: Timestamp;
}

export interface AnalyticsData extends Omit<DailyAnalytics, 'updatedAt'> {
  updatedAt: Date;
}

export interface AnalyticsSummary {
  totalUsers: number;
  dailyActiveUsers: number;
  postsToday: number;
  listingsToday: number;
  topCategories: { category: string; count: number }[];
  growthRate: number; // percentage
}
