import { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Users,
  Store,
  Package,
  Calendar,
  Megaphone,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  Activity,
  ChevronDown,
  Wrench,
} from 'lucide-react';
import { getAnalyticsData } from '@services/firebase/analytics';
import StackedBarChart from '@/components/analytics/StackedBarChart';
import AreaChart from '@/components/analytics/AreaChart';

// Custom CSS for trend animations
const trendAnimationStyles = `
  @keyframes drawTrendIcon {
    0% {
      stroke-dashoffset: -100;
      opacity: 0;
    }
    5% {
      stroke-dashoffset: -90;
      opacity: 0.4;
    }
    50% {
      stroke-dashoffset: 0;
      opacity: 1;
    }
    65% {
      stroke-dashoffset: 0;
      opacity: 1;
    }
    85% {
      stroke-dashoffset: 0;
      opacity: 0.4;
    }
    95% {
      stroke-dashoffset: 0;
      opacity: 0;
    }
    100% {
      stroke-dashoffset: -100;
      opacity: 0;
    }
  }

  @keyframes shimmerEffect {
    0% {
      background-position: -100% 0;
    }
    50% {
      background-position: 100% 0;
    }
    100% {
      background-position: 100% 0;
    }
  }

  .animate-slide-up,
  .animate-slide-down {
    position: relative;
    display: inline-block;
  }

  .animate-slide-up polyline,
  .animate-slide-up path,
  .animate-slide-down polyline,
  .animate-slide-down path {
    stroke-dasharray: 100;
    stroke-dashoffset: -100;
    animation: drawTrendIcon 4s ease-in-out infinite;
    stroke-width: 2.5;
  }

  .animate-slide-up::before,
  .animate-slide-down::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(255, 255, 255, 0.8) 50%,
      transparent 100%
    );
    background-size: 200% 100%;
    animation: shimmerEffect 4s ease-in-out infinite;
    pointer-events: none;
    mix-blend-mode: overlay;
    opacity: 0.6;
  }
`;

type DateRange = '7days' | '30days' | '90days' | 'custom';

interface AnalyticsMetric {
  current: number;
  previous: number;
  percentageChange: number;
  trend: 'up' | 'down' | 'neutral';
}

interface DailyBreakdown {
  date: string;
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
  services: {
    total: number;
    active: number;
  };
  users: {
    total: number;
    active: number;
  };
}

interface AnalyticsData {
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
  services: {
    total: AnalyticsMetric;
    active: AnalyticsMetric;
  };
  users: {
    total: AnalyticsMetric;
    active: AnalyticsMetric;
    businessOwners: AnalyticsMetric;
    officials: AnalyticsMetric;
  };
  dailyBreakdown: DailyBreakdown[];
  granularity: 'daily' | 'weekly';
}

const Analytics = () => {
  const [dateRange, setDateRange] = useState<DateRange>('7days');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const skipNextFetch = useRef(false);

  const dateRangeOptions = [
    { value: '7days' as DateRange, label: 'Last 7 Days', days: 7 },
    { value: '30days' as DateRange, label: 'Last 30 Days', days: 30 },
    { value: '90days' as DateRange, label: 'Last 90 Days', days: 90 },
    { value: 'custom' as DateRange, label: 'Custom Range', days: null },
  ];

  // Calculate default date range based on selected preset
  const getDefaultDateRange = (days: number) => {
    const today = new Date();
    const endDate = new Date(today);
    endDate.setDate(today.getDate() - 1); // Yesterday

    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - days + 1);

    return {
      start: startDate.toISOString().split('T')[0],
      end: endDate.toISOString().split('T')[0],
    };
  };

  useEffect(() => {
    // Skip fetch if flag is set (when switching to custom with same dates)
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }

    // Only fetch if not custom or if custom has valid dates
    if (dateRange !== 'custom' || (customStartDate && customEndDate)) {
      fetchAnalytics();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange, customStartDate, customEndDate]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const data = dateRange === 'custom' && customStartDate && customEndDate
        ? await getAnalyticsData(dateRange, { startDate: customStartDate, endDate: customEndDate })
        : await getAnalyticsData(dateRange);
      setAnalyticsData(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectedOption = dateRangeOptions.find((opt) => opt.value === dateRange);

  // Show error if data failed to load on initial load
  if (!loading && !analyticsData) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-gray-600">Failed to load analytics data</p>
      </div>
    );
  }

  return (
    <>
      <style>{trendAnimationStyles}</style>
      <div className="space-y-6">
      {/* Header with Date Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <BarChart3 className="text-white w-5 h-5" />
            </div>
            Analytics Dashboard
          </h1>
          <p className="text-sm text-gray-600 mt-1">Track platform growth and user engagement metrics</p>
        </div>

        {/* Date Range Selector */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:border-gray-400 transition-colors shadow-sm"
            >
              <Calendar className="w-4 h-4 text-gray-600" />
              <span className="font-medium text-gray-900">{selectedOption?.label || 'Select Range'}</span>
              <ChevronDown className={`w-4 h-4 text-gray-600 transition-transform ${showDatePicker ? 'rotate-180' : ''}`} />
            </button>

            {showDatePicker && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-xl z-10">
                <div className="py-1">
                  {dateRangeOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => {
                        const previousRange = dateRange;
                        setDateRange(option.value);
                        setShowDatePicker(false);

                        if (option.value === 'custom') {
                          // When switching to custom, populate with previous range dates
                          const previousOption = dateRangeOptions.find(opt => opt.value === previousRange);
                          if (previousOption?.days) {
                            const defaultRange = getDefaultDateRange(previousOption.days);
                            // Set skip flag to prevent re-fetch since dates represent same range
                            skipNextFetch.current = true;
                            setCustomStartDate(defaultRange.start);
                            setCustomEndDate(defaultRange.end);
                          }
                        } else {
                          setCustomStartDate('');
                          setCustomEndDate('');
                        }
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
                        dateRange === option.value ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-gray-700'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Custom Date Range Inputs - Show when custom is selected */}
          {dateRange === 'custom' && (
            <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-lg px-3 py-2 shadow-sm">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                max={customEndDate || new Date().toISOString().split('T')[0]}
                className="text-sm focus:outline-none w-32"
                placeholder="Start date"
              />
              <span className="text-gray-400 text-sm font-medium">to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                min={customStartDate}
                max={new Date().toISOString().split('T')[0]}
                className="text-sm focus:outline-none w-32"
                placeholder="End date"
              />
            </div>
          )}
        </div>
      </div>

      {/* Analytics Content with Loading Overlay */}
      {analyticsData && (
        <div className="relative space-y-8">
          {/* Loading Overlay */}
          {loading && (
            <div className="absolute inset-0 bg-white bg-opacity-90 z-10 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading analytics...</p>
              </div>
            </div>
          )}

          {/* Key Insights Summary - Moved to top */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Content Growth */}
            <div className="bg-white rounded-lg shadow border-l-4 border-l-blue-500 px-6 py-4 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <FileText className="w-6 h-6 text-blue-500 flex-shrink-0" />
                  <div className="text-sm font-medium text-gray-600 whitespace-nowrap">Content Growth</div>
                </div>
                <div className={`flex items-center gap-1 flex-shrink-0 ${
                  analyticsData.posts.total.trend === 'up' ? 'text-green-600' :
                  analyticsData.posts.total.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {analyticsData.posts.total.trend === 'up' && <TrendingUp className="w-4 h-4" />}
                  {analyticsData.posts.total.trend === 'down' && <TrendingDown className="w-4 h-4" />}
                  {analyticsData.posts.total.trend === 'neutral' && <Minus className="w-4 h-4" />}
                  <span className="text-sm font-bold">{Math.abs(analyticsData.posts.total.percentageChange).toFixed(1)}%</span>
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {analyticsData.posts.total.current.toLocaleString()}
              </div>
              <div className="text-xs text-gray-500 mt-1">Total posts created</div>
            </div>

            {/* Business */}
            <div className="bg-white rounded-lg shadow border-l-4 border-l-indigo-500 px-6 py-4 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Store className="w-6 h-6 text-indigo-500 flex-shrink-0" />
                  <div className="text-sm font-medium text-gray-600 whitespace-nowrap">Business</div>
                </div>
                <div className={`flex items-center gap-1 flex-shrink-0 ${
                  analyticsData.businesses.registered.trend === 'up' ? 'text-green-600' :
                  analyticsData.businesses.registered.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {analyticsData.businesses.registered.trend === 'up' && <TrendingUp className="w-4 h-4" />}
                  {analyticsData.businesses.registered.trend === 'down' && <TrendingDown className="w-4 h-4" />}
                  {analyticsData.businesses.registered.trend === 'neutral' && <Minus className="w-4 h-4" />}
                  <span className="text-sm font-bold">{Math.abs(analyticsData.businesses.registered.percentageChange).toFixed(1)}%</span>
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {analyticsData.businesses.registered.current.toLocaleString()}
              </div>
              <div className="text-xs text-gray-500 mt-1">Business registered</div>
            </div>

            {/* Products */}
            <div className="bg-white rounded-lg shadow border-l-4 border-l-purple-500 px-6 py-4 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Package className="w-6 h-6 text-purple-500 flex-shrink-0" />
                  <div className="text-sm font-medium text-gray-600 whitespace-nowrap">Products</div>
                </div>
                <div className={`flex items-center gap-1 flex-shrink-0 ${
                  analyticsData.products.total.trend === 'up' ? 'text-green-600' :
                  analyticsData.products.total.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {analyticsData.products.total.trend === 'up' && <TrendingUp className="w-4 h-4" />}
                  {analyticsData.products.total.trend === 'down' && <TrendingDown className="w-4 h-4" />}
                  {analyticsData.products.total.trend === 'neutral' && <Minus className="w-4 h-4" />}
                  <span className="text-sm font-bold">{Math.abs(analyticsData.products.total.percentageChange).toFixed(1)}%</span>
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {analyticsData.products.total.current.toLocaleString()}
              </div>
              <div className="text-xs text-gray-500 mt-1">Products listed</div>
            </div>

            {/* Services */}
            <div className="bg-white rounded-lg shadow border-l-4 border-l-amber-500 px-6 py-4 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Wrench className="w-6 h-6 text-amber-500 flex-shrink-0" />
                  <div className="text-sm font-medium text-gray-600 whitespace-nowrap">Services</div>
                </div>
                <div className={`flex items-center gap-1 flex-shrink-0 ${
                  analyticsData.services.total.trend === 'up' ? 'text-green-600' :
                  analyticsData.services.total.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {analyticsData.services.total.trend === 'up' && <TrendingUp className="w-4 h-4" />}
                  {analyticsData.services.total.trend === 'down' && <TrendingDown className="w-4 h-4" />}
                  {analyticsData.services.total.trend === 'neutral' && <Minus className="w-4 h-4" />}
                  <span className="text-sm font-bold">{Math.abs(analyticsData.services.total.percentageChange).toFixed(1)}%</span>
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {analyticsData.services.total.current.toLocaleString()}
              </div>
              <div className="text-xs text-gray-500 mt-1">Services listed</div>
            </div>
          </div>

          {/* Posts Analytics */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-blue-600 rounded-xl flex items-center justify-center shadow-md">
                <FileText className="text-white w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Posts Performance</h2>
                <p className="text-sm text-gray-600">Content creation and engagement metrics</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`text-xs font-semibold ${
                analyticsData.posts.total.trend === 'up' ? 'text-green-600' :
                analyticsData.posts.total.trend === 'down' ? 'text-red-600' : 'text-gray-600'
              }`}>
                {analyticsData.posts.total.percentageChange > 0 ? '+' : ''}{analyticsData.posts.total.percentageChange.toFixed(1)}%
              </span>
              {analyticsData.posts.total.trend === 'up' && (
                <TrendingUp className="w-4 h-4 text-green-600 animate-slide-up" />
              )}
              {analyticsData.posts.total.trend === 'down' && (
                <TrendingDown className="w-4 h-4 text-red-600 animate-slide-down" />
              )}
              {analyticsData.posts.total.trend === 'neutral' && (
                <Minus className="w-4 h-4 text-gray-600" />
              )}
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Posts"
              icon={<FileText className="w-5 h-5 text-blue-600" />}
              metric={analyticsData.posts.total}
              color="blue"
            />

            <MetricCard
              title="Events"
              icon={<Calendar className="w-5 h-5 text-purple-600" />}
              metric={analyticsData.posts.events}
              color="purple"
            />

            <MetricCard
              title="Announcements"
              icon={<Megaphone className="w-5 h-5 text-orange-600" />}
              metric={analyticsData.posts.announcements}
              color="orange"
            />

            <MetricCard
              title="Regular Posts"
              icon={<FileText className="w-5 h-5 text-blue-600" />}
              metric={analyticsData.posts.regular}
              color="blue"
            />
          </div>
        </div>
      </div>

      {/* Business Analytics */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-50 to-indigo-100 border-b border-indigo-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md">
                <Store className="text-white w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Business Growth</h2>
                <p className="text-sm text-gray-600">Merchant registration and verification trends</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`text-xs font-semibold ${
                analyticsData.businesses.registered.trend === 'up' ? 'text-green-600' :
                analyticsData.businesses.registered.trend === 'down' ? 'text-red-600' : 'text-gray-600'
              }`}>
                {analyticsData.businesses.registered.percentageChange > 0 ? '+' : ''}{analyticsData.businesses.registered.percentageChange.toFixed(1)}%
              </span>
              {analyticsData.businesses.registered.trend === 'up' && (
                <TrendingUp className="w-4 h-4 text-green-600 animate-slide-up" />
              )}
              {analyticsData.businesses.registered.trend === 'down' && (
                <TrendingDown className="w-4 h-4 text-red-600 animate-slide-down" />
              )}
              {analyticsData.businesses.registered.trend === 'neutral' && (
                <Minus className="w-4 h-4 text-gray-600" />
              )}
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Businesses"
              icon={<Store className="w-5 h-5 text-indigo-600" />}
              metric={analyticsData.businesses.total}
              color="indigo"
            />

            <MetricCard
              title="New Registrations"
              icon={<Activity className="w-5 h-5 text-indigo-600" />}
              metric={analyticsData.businesses.registered}
              color="indigo"
            />

            <MetricCard
              title="Approved"
              icon={<TrendingUp className="w-5 h-5 text-green-600" />}
              metric={analyticsData.businesses.approved}
              color="green"
            />

            <MetricCard
              title="Banned"
              icon={<TrendingDown className="w-5 h-5 text-red-600" />}
              metric={analyticsData.businesses.banned}
              color="red"
            />
          </div>
        </div>
      </div>

      {/* Products & Services */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Products */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-6 py-4 bg-gradient-to-r from-purple-50 to-purple-100 border-b border-purple-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 bg-purple-600 rounded-xl flex items-center justify-center shadow-md">
                  <Package className="text-white w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Product Listings</h2>
                  <p className="text-sm text-gray-600">Marketplace inventory growth</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`text-xs font-semibold ${
                  analyticsData.products.total.trend === 'up' ? 'text-green-600' :
                  analyticsData.products.total.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {analyticsData.products.total.percentageChange > 0 ? '+' : ''}{analyticsData.products.total.percentageChange.toFixed(1)}%
                </span>
                {analyticsData.products.total.trend === 'up' && (
                  <TrendingUp className="w-4 h-4 text-green-600 animate-slide-up" />
                )}
                {analyticsData.products.total.trend === 'down' && (
                  <TrendingDown className="w-4 h-4 text-red-600 animate-slide-down" />
                )}
                {analyticsData.products.total.trend === 'neutral' && (
                  <Minus className="w-4 h-4 text-gray-600" />
                )}
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <MetricCard
                title="Total Products"
                icon={<Package className="w-5 h-5 text-purple-600" />}
                metric={analyticsData.products.total}
                color="purple"
              />
              <MetricCard
                title="Active Products"
                icon={<Activity className="w-5 h-5 text-purple-600" />}
                metric={analyticsData.products.active}
                color="purple"
              />
            </div>
          </div>
        </div>

        {/* Services */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-6 py-4 bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 bg-amber-600 rounded-xl flex items-center justify-center shadow-md">
                  <Wrench className="text-white w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Service Listings</h2>
                  <p className="text-sm text-gray-600">Marketplace services growth</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`text-xs font-semibold ${
                  analyticsData.services.total.trend === 'up' ? 'text-green-600' :
                  analyticsData.services.total.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {analyticsData.services.total.percentageChange > 0 ? '+' : ''}{analyticsData.services.total.percentageChange.toFixed(1)}%
                </span>
                {analyticsData.services.total.trend === 'up' && (
                  <TrendingUp className="w-4 h-4 text-green-600 animate-slide-up" />
                )}
                {analyticsData.services.total.trend === 'down' && (
                  <TrendingDown className="w-4 h-4 text-red-600 animate-slide-down" />
                )}
                {analyticsData.services.total.trend === 'neutral' && (
                  <Minus className="w-4 h-4 text-gray-600" />
                )}
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <MetricCard
                title="Total Services"
                icon={<Wrench className="w-5 h-5 text-amber-600" />}
                metric={analyticsData.services.total}
                color="amber"
              />
              <MetricCard
                title="Active Services"
                icon={<Activity className="w-5 h-5 text-amber-600" />}
                metric={analyticsData.services.active}
                color="amber"
              />
            </div>
          </div>
        </div>
      </div>

      {/* User Growth - Community expansion metrics */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 bg-gradient-to-r from-green-50 to-green-100 border-b border-green-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-green-600 rounded-xl flex items-center justify-center shadow-md">
                <Users className="text-white w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">User Growth</h2>
                <p className="text-sm text-gray-600">Community expansion metrics</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`text-xs font-semibold ${
                analyticsData.users.total.trend === 'up' ? 'text-green-600' :
                analyticsData.users.total.trend === 'down' ? 'text-red-600' : 'text-gray-600'
              }`}>
                {analyticsData.users.total.percentageChange > 0 ? '+' : ''}{analyticsData.users.total.percentageChange.toFixed(1)}%
              </span>
              {analyticsData.users.total.trend === 'up' && (
                <TrendingUp className="w-4 h-4 text-green-600 animate-slide-up" />
              )}
              {analyticsData.users.total.trend === 'down' && (
                <TrendingDown className="w-4 h-4 text-red-600 animate-slide-down" />
              )}
              {analyticsData.users.total.trend === 'neutral' && (
                <Minus className="w-4 h-4 text-gray-600" />
              )}
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Users"
              icon={<Users className="w-5 h-5 text-green-600" />}
              metric={analyticsData.users.total}
              color="green"
            />
            <MetricCard
              title="Active Users"
              icon={<Activity className="w-5 h-5 text-green-600" />}
              metric={analyticsData.users.active}
              color="green"
            />
            <MetricCard
              title="Business Owners"
              icon={<Store className="w-5 h-5 text-indigo-600" />}
              metric={analyticsData.users.businessOwners}
              color="indigo"
            />
            <MetricCard
              title="Officials"
              icon={<Users className="w-5 h-5 text-blue-600" />}
              metric={analyticsData.users.officials}
              color="blue"
            />
          </div>
        </div>
      </div>

      {/* Visual Analytics - Charts Section */}
      <div className="space-y-8 mt-8">
        <div className="flex items-center gap-3 border-b border-gray-200 pb-4">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Visual Analytics</h2>
            <p className="text-sm text-gray-600">Detailed chart visualizations</p>
          </div>
        </div>

        {/* Daily Posts Breakdown - Stacked Bar Chart */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <StackedBarChart
            title="Content Performance"
            labels={analyticsData.dailyBreakdown.map(d => {
              const date = new Date(d.date);
              const month = date.toLocaleDateString('en-US', { month: 'short' });
              const day = date.getDate();
              return analyticsData.granularity === 'daily'
                ? `${month} ${day}`
                : `${month} ${day}`;
            })}
            datasets={[
              {
                label: 'Events',
                data: analyticsData.dailyBreakdown.map(d => d.posts.events),
                color: '#8b5cf6',
              },
              {
                label: 'Announcements',
                data: analyticsData.dailyBreakdown.map(d => d.posts.announcements),
                color: '#f97316',
              },
              {
                label: 'Regular',
                data: analyticsData.dailyBreakdown.map(d => d.posts.regular),
                color: '#3b82f6',
              },
            ]}
            height={350}
          />
        </div>

        {/* Marketplace Growth - Unified Area Chart */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <AreaChart
            title="Marketplace Growth"
            labels={analyticsData.dailyBreakdown.map(d => {
              const date = new Date(d.date);
              const month = date.toLocaleDateString('en-US', { month: 'short' });
              const day = date.getDate();
              return `${month} ${day}`;
            })}
            datasets={[
              {
                label: 'Business Registrations',
                data: analyticsData.dailyBreakdown.map(d => d.businesses.total),
                color: '#6366f1',
              },
              {
                label: 'Products Listed',
                data: analyticsData.dailyBreakdown.map(d => d.products.total),
                color: '#8b5cf6',
              },
              {
                label: 'Services Listed',
                data: analyticsData.dailyBreakdown.map(d => d.services.total),
                color: '#f59e0b',
              },
            ]}
            height={350}
          />
        </div>
      </div>
        </div>
      )}
      </div>
    </>
  );
};

// Metric Card Component
interface MetricCardProps {
  title: string;
  icon: React.ReactNode;
  metric: AnalyticsMetric;
  color: 'blue' | 'indigo' | 'purple' | 'orange' | 'green' | 'red' | 'amber';
  large?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, icon, metric, color, large = false }) => {
  const getTrendColor = (trend: 'up' | 'down' | 'neutral') => {
    if (trend === 'up') return 'text-green-600 bg-green-50 border-green-200';
    if (trend === 'down') return 'text-red-600 bg-red-50 border-red-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'neutral') => {
    if (trend === 'up') return <TrendingUp className="w-3.5 h-3.5" />;
    if (trend === 'down') return <TrendingDown className="w-3.5 h-3.5" />;
    return <Minus className="w-3.5 h-3.5" />;
  };

  const colorClasses = {
    blue: 'bg-blue-50/30 border-blue-100/50',
    indigo: 'bg-indigo-50/30 border-indigo-100/50',
    purple: 'bg-purple-50/30 border-purple-100/50',
    orange: 'bg-orange-50/30 border-orange-100/50',
    green: 'bg-green-50/30 border-green-100/50',
    red: 'bg-red-50/30 border-red-100/50',
    amber: 'bg-amber-50/30 border-amber-100/50',
  };

  return (
    <div className={`${colorClasses[color]} rounded-lg p-4 border shadow-sm`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-sm font-semibold text-gray-700">{title}</span>
        </div>
      </div>

      <div className={`${large ? 'text-4xl' : 'text-3xl'} font-bold text-gray-900 mb-2`}>
        {metric.current.toLocaleString()}
      </div>

      <div className="flex items-center gap-2">
        <div className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border ${getTrendColor(metric.trend)}`}>
          {getTrendIcon(metric.trend)}
          <span>{Math.abs(metric.percentageChange).toFixed(1)}%</span>
        </div>
        <span className="text-xs text-gray-600">vs previous period</span>
      </div>

      <div className="mt-2 text-xs text-gray-500">
        Previous: <span className="font-semibold">{metric.previous.toLocaleString()}</span>
      </div>
    </div>
  );
};

export default Analytics;
