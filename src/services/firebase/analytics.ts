import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';

export type DateRange = '7days' | '30days' | '90days' | 'custom';

export interface CustomDateRange {
  startDate: string; // ISO date string (YYYY-MM-DD)
  endDate: string;   // ISO date string (YYYY-MM-DD)
}

interface AnalyticsMetric {
  current: number;
  previous: number;
  percentageChange: number;
  trend: 'up' | 'down' | 'neutral';
}

export interface DailyBreakdown {
  date: string; // ISO date string (YYYY-MM-DD)
  posts: {
    total: number;
    events: number;
    announcements: number;
    regular: number;
  };
  businesses: {
    total: number;
    registered: number;
    approved: number;
    banned: number;
  };
  products: {
    total: number;
    active: number;
  };
  users: {
    total: number;
    active: number;
  };
}

export interface AnalyticsData {
  posts: {
    total: AnalyticsMetric;
    events: AnalyticsMetric;
    announcements: AnalyticsMetric;
    regular: AnalyticsMetric;
  };
  businesses: {
    total: AnalyticsMetric;
    registered: AnalyticsMetric;
    approved: AnalyticsMetric;
    banned: AnalyticsMetric;
  };
  products: {
    total: AnalyticsMetric;
    active: AnalyticsMetric;
  };
  users: {
    total: AnalyticsMetric;
    active: AnalyticsMetric;
  };
  dailyBreakdown: DailyBreakdown[];
  granularity: 'daily' | 'weekly';
}

/**
 * Calculate analytics metric with percentage change and trend
 */
const calculateMetric = (current: number, previous: number): AnalyticsMetric => {
  const percentageChange = previous === 0
    ? (current > 0 ? 100 : 0)
    : ((current - previous) / previous) * 100;

  let trend: 'up' | 'down' | 'neutral' = 'neutral';
  if (percentageChange > 0.1) trend = 'up';
  else if (percentageChange < -0.1) trend = 'down';

  return {
    current,
    previous,
    percentageChange: Math.round(percentageChange * 10) / 10, // Round to 1 decimal
    trend,
  };
};

/**
 * Get analytics data for a specific date range
 * @param dateRange The date range to analyze
 * @param customRange Optional custom date range (required if dateRange is 'custom')
 * @returns Analytics data with current vs previous period comparison
 *
 * Logic: Compare NEW items created in current period vs previous period
 * Example for Last 7 Days (today is Oct 30):
 *   - Current Period: Oct 23 (7 days ago) to Oct 29 (yesterday) - 7 complete days
 *   - Previous Period: Oct 16 (14 days ago) to Oct 22 (8 days ago) - 7 complete days
 *   - Percentage: ((current - previous) / previous) * 100
 */
export const getAnalyticsData = async (
  dateRange: DateRange,
  customRange?: CustomDateRange
): Promise<AnalyticsData> => {
  const now = new Date();

  // Start of today (exclude today, only use complete days)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  // Calculate date boundaries
  let currentPeriodStart: Date;
  let currentPeriodEnd: Date;
  let previousPeriodStart: Date;
  let previousPeriodEnd: Date;

  if (dateRange === 'custom' && customRange) {
    // Custom date range
    currentPeriodStart = new Date(customRange.startDate + 'T00:00:00');
    currentPeriodEnd = new Date(customRange.endDate + 'T23:59:59');

    // Calculate days in custom range
    const days = Math.ceil((currentPeriodEnd.getTime() - currentPeriodStart.getTime()) / (1000 * 60 * 60 * 24));

    // Previous period: same duration, immediately before current period
    previousPeriodEnd = currentPeriodStart;
    previousPeriodStart = new Date(currentPeriodStart.getTime() - days * 24 * 60 * 60 * 1000);
  } else {
    const days = dateRange === '7days' ? 7 : dateRange === '30days' ? 30 : 90;

    // Current period: from (yesterday - days + 1) to yesterday
    // Example for 7 days: Oct 23 00:00:00 to Oct 30 00:00:00 (excludes Oct 30)
    currentPeriodEnd = today;
    currentPeriodStart = new Date(today.getTime() - days * 24 * 60 * 60 * 1000);

    // Previous period: same duration, immediately before current period
    // Example for 7 days: Oct 16 00:00:00 to Oct 23 00:00:00 (excludes Oct 23)
    previousPeriodEnd = currentPeriodStart;
    previousPeriodStart = new Date(currentPeriodStart.getTime() - days * 24 * 60 * 60 * 1000);
  }

  const currentPeriodStartTimestamp = Timestamp.fromDate(currentPeriodStart);
  const currentPeriodEndTimestamp = Timestamp.fromDate(currentPeriodEnd);
  const previousPeriodStartTimestamp = Timestamp.fromDate(previousPeriodStart);
  const previousPeriodEndTimestamp = Timestamp.fromDate(previousPeriodEnd);

  // Fetch data within each period range
  const [
    currentPosts,
    previousPosts,
    currentBusinesses,
    previousBusinesses,
    currentUsers,
    previousUsers,
  ] = await Promise.all([
    // Current period posts
    getDocs(query(
      collection(db, 'posts'),
      where('createdAt', '>=', currentPeriodStartTimestamp),
      where('createdAt', '<', currentPeriodEndTimestamp)
    )),
    // Previous period posts
    getDocs(query(
      collection(db, 'posts'),
      where('createdAt', '>=', previousPeriodStartTimestamp),
      where('createdAt', '<', previousPeriodEndTimestamp)
    )),
    // Current period businesses
    getDocs(query(
      collection(db, 'businesses'),
      where('createdAt', '>=', currentPeriodStartTimestamp),
      where('createdAt', '<', currentPeriodEndTimestamp)
    )),
    // Previous period businesses
    getDocs(query(
      collection(db, 'businesses'),
      where('createdAt', '>=', previousPeriodStartTimestamp),
      where('createdAt', '<', previousPeriodEndTimestamp)
    )),
    // Current period users
    getDocs(query(
      collection(db, 'users'),
      where('createdAt', '>=', currentPeriodStartTimestamp),
      where('createdAt', '<', currentPeriodEndTimestamp)
    )),
    // Previous period users
    getDocs(query(
      collection(db, 'users'),
      where('createdAt', '>=', previousPeriodStartTimestamp),
      where('createdAt', '<', previousPeriodEndTimestamp)
    )),
  ]);

  // ==================== CURRENT PERIOD DATA ====================

  // Process posts - current period
  let currentPostsTotal = 0;
  let currentPostsEvents = 0;
  let currentPostsAnnouncements = 0;
  let currentPostsRegular = 0;

  currentPosts.forEach((doc) => {
    const data = doc.data();
    if (data.status === 'approved') {
      currentPostsTotal++;
      if (data.type === 'event') currentPostsEvents++;
      else if (data.type === 'announcement') currentPostsAnnouncements++;
      else currentPostsRegular++;
    }
  });

  // Process businesses - current period
  let currentBusinessesTotal = 0;
  let currentBusinessesRegistered = 0;
  let currentBusinessesApproved = 0;
  let currentBusinessesBanned = 0;
  let currentProductsTotal = 0;
  let currentProductsActive = 0;

  currentBusinesses.forEach((doc) => {
    const data = doc.data();
    currentBusinessesTotal++;
    currentBusinessesRegistered++;

    if (data.status === 'verified') currentBusinessesApproved++;
    else if (data.status === 'banned') currentBusinessesBanned++;

    // Aggregate products from business analytics
    if (data.analytics) {
      currentProductsTotal += data.analytics.totalProducts || 0;
      currentProductsActive += data.analytics.activeProducts || 0;
    }
  });

  // Process users - current period
  const currentUsersTotal = currentUsers.size;

  // Count active users in current period (were active within the period)
  let currentUsersActive = 0;
  currentUsers.forEach((doc) => {
    const data = doc.data();
    // For newly registered users, also check if they were active during the period
    if (data.lastActive &&
        data.lastActive >= currentPeriodStartTimestamp &&
        data.lastActive < currentPeriodEndTimestamp) {
      currentUsersActive++;
    }
  });

  // ==================== PREVIOUS PERIOD DATA ====================

  // Process posts - previous period
  let previousPostsTotal = 0;
  let previousPostsEvents = 0;
  let previousPostsAnnouncements = 0;
  let previousPostsRegular = 0;

  previousPosts.forEach((doc) => {
    const data = doc.data();
    if (data.status === 'approved') {
      previousPostsTotal++;
      if (data.type === 'event') previousPostsEvents++;
      else if (data.type === 'announcement') previousPostsAnnouncements++;
      else previousPostsRegular++;
    }
  });

  // Process businesses - previous period
  let previousBusinessesTotal = 0;
  let previousBusinessesRegistered = 0;
  let previousBusinessesApproved = 0;
  let previousBusinessesBanned = 0;
  let previousProductsTotal = 0;
  let previousProductsActive = 0;

  previousBusinesses.forEach((doc) => {
    const data = doc.data();
    previousBusinessesTotal++;
    previousBusinessesRegistered++;

    if (data.status === 'verified') previousBusinessesApproved++;
    else if (data.status === 'banned') previousBusinessesBanned++;

    if (data.analytics) {
      previousProductsTotal += data.analytics.totalProducts || 0;
      previousProductsActive += data.analytics.activeProducts || 0;
    }
  });

  // Process users - previous period
  const previousUsersTotal = previousUsers.size;

  // Count active users in previous period
  let previousUsersActive = 0;
  previousUsers.forEach((doc) => {
    const data = doc.data();
    if (data.lastActive &&
        data.lastActive >= previousPeriodStartTimestamp &&
        data.lastActive < previousPeriodEndTimestamp) {
      previousUsersActive++;
    }
  });

  // ==================== DAILY BREAKDOWN CALCULATION ====================

  // Determine granularity based on date range
  const daysInRange = Math.ceil((currentPeriodEnd.getTime() - currentPeriodStart.getTime()) / (1000 * 60 * 60 * 24));
  const granularity: 'daily' | 'weekly' = daysInRange > 30 ? 'weekly' : 'daily';
  const intervalDays = granularity === 'weekly' ? 7 : 1;

  // Create date buckets
  const dailyBreakdown: DailyBreakdown[] = [];
  let currentDate = new Date(currentPeriodStart);

  while (currentDate < currentPeriodEnd) {
    const bucketStart = new Date(currentDate);
    const bucketEnd = new Date(currentDate);
    bucketEnd.setDate(bucketEnd.getDate() + intervalDays);

    if (bucketEnd > currentPeriodEnd) {
      bucketEnd.setTime(currentPeriodEnd.getTime());
    }

    const bucketStartTimestamp = Timestamp.fromDate(bucketStart);
    const bucketEndTimestamp = Timestamp.fromDate(bucketEnd);

    // Initialize counters for this bucket
    let bucketPostsTotal = 0;
    let bucketPostsEvents = 0;
    let bucketPostsAnnouncements = 0;
    let bucketPostsRegular = 0;
    let bucketBusinessesTotal = 0;
    let bucketBusinessesRegistered = 0;
    let bucketBusinessesApproved = 0;
    let bucketBusinessesBanned = 0;
    let bucketProductsTotal = 0;
    let bucketProductsActive = 0;
    let bucketUsersTotal = 0;
    let bucketUsersActive = 0;

    // Count posts in this bucket
    currentPosts.forEach((doc) => {
      const data = doc.data();
      if (data.createdAt >= bucketStartTimestamp && data.createdAt < bucketEndTimestamp && data.status === 'approved') {
        bucketPostsTotal++;
        if (data.type === 'event') bucketPostsEvents++;
        else if (data.type === 'announcement') bucketPostsAnnouncements++;
        else bucketPostsRegular++;
      }
    });

    // Count businesses in this bucket
    currentBusinesses.forEach((doc) => {
      const data = doc.data();
      if (data.createdAt >= bucketStartTimestamp && data.createdAt < bucketEndTimestamp) {
        bucketBusinessesTotal++;
        bucketBusinessesRegistered++;
        if (data.status === 'verified') bucketBusinessesApproved++;
        else if (data.status === 'banned') bucketBusinessesBanned++;

        if (data.analytics) {
          bucketProductsTotal += data.analytics.totalProducts || 0;
          bucketProductsActive += data.analytics.activeProducts || 0;
        }
      }
    });

    // Count users in this bucket
    currentUsers.forEach((doc) => {
      const data = doc.data();
      if (data.createdAt >= bucketStartTimestamp && data.createdAt < bucketEndTimestamp) {
        bucketUsersTotal++;
        if (data.lastActive && data.lastActive >= bucketStartTimestamp && data.lastActive < bucketEndTimestamp) {
          bucketUsersActive++;
        }
      }
    });

    dailyBreakdown.push({
      date: bucketStart.toISOString().split('T')[0],
      posts: {
        total: bucketPostsTotal,
        events: bucketPostsEvents,
        announcements: bucketPostsAnnouncements,
        regular: bucketPostsRegular,
      },
      businesses: {
        total: bucketBusinessesTotal,
        registered: bucketBusinessesRegistered,
        approved: bucketBusinessesApproved,
        banned: bucketBusinessesBanned,
      },
      products: {
        total: bucketProductsTotal,
        active: bucketProductsActive,
      },
      users: {
        total: bucketUsersTotal,
        active: bucketUsersActive,
      },
    });

    currentDate.setDate(currentDate.getDate() + intervalDays);
  }

  // ==================== RETURN CALCULATED METRICS ====================

  return {
    posts: {
      total: calculateMetric(currentPostsTotal, previousPostsTotal),
      events: calculateMetric(currentPostsEvents, previousPostsEvents),
      announcements: calculateMetric(currentPostsAnnouncements, previousPostsAnnouncements),
      regular: calculateMetric(currentPostsRegular, previousPostsRegular),
    },
    businesses: {
      total: calculateMetric(currentBusinessesTotal, previousBusinessesTotal),
      registered: calculateMetric(currentBusinessesRegistered, previousBusinessesRegistered),
      approved: calculateMetric(currentBusinessesApproved, previousBusinessesApproved),
      banned: calculateMetric(currentBusinessesBanned, previousBusinessesBanned),
    },
    products: {
      total: calculateMetric(currentProductsTotal, previousProductsTotal),
      active: calculateMetric(currentProductsActive, previousProductsActive),
    },
    users: {
      total: calculateMetric(currentUsersTotal, previousUsersTotal),
      active: calculateMetric(currentUsersActive, previousUsersActive),
    },
    dailyBreakdown,
    granularity,
  };
};
