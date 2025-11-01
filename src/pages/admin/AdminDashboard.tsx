import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Users,
  Clock,
  Briefcase,
  Store,
  Package,
  TrendingUp,
  Calendar,
  Megaphone,
  UserPlus,
  CheckCircle,
  Ban,
  Wrench,
} from 'lucide-react';
import { getAdminAnalytics, getRecentActivity } from '@services/firebase/firestore';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalEvents: 0,
    totalAnnouncements: 0,
    totalUsers: 0,
    totalBusinesses: 0,
    pendingBusinesses: 0,
    totalProducts: 0,
    activeProducts: 0,
    totalServices: 0,
    activeServices: 0,
  });
  const [recentActivity, setRecentActivity] = useState({
    posts: { total: 0, events: 0, announcements: 0, regular: 0 },
    businesses: { registered: 0, approved: 0, banned: 0 },
    products: 0,
    users: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getAdminAnalytics();
        setStats(data);
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    const fetchActivity = async () => {
      try {
        const data = await getRecentActivity();
        setRecentActivity(data);
      } catch (error) {
        console.error('Error fetching recent activity:', error);
      } finally {
        setActivityLoading(false);
      }
    };

    fetchStats();
    fetchActivity();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Dashboard Overview</h1>
          <p className="text-sm text-gray-600 mt-0.5">Welcome back! Here's what's happening today.</p>
        </div>
      </div>

      {/* Compact KPI Cards */}
      <div className="flex flex-wrap gap-3">
        {/* Total Posts with Events & Announcements */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all flex-1 min-w-[180px]">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <FileText className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.totalPosts}</p>
          </div>
          <p className="text-xs text-gray-600 mb-2">Total Posts</p>
          {/* Mini breakdown as flex */}
          <div className="flex items-center gap-1.5 text-xs">
            <div className="flex items-center gap-1 px-1.5 py-0.5 bg-purple-50 rounded flex-1 justify-center">
              <Calendar className="w-3 h-3 text-purple-600" />
              <span className="font-medium text-purple-700">{stats.totalEvents}</span>
            </div>
            <div className="flex items-center gap-1 px-1.5 py-0.5 bg-orange-50 rounded flex-1 justify-center">
              <Megaphone className="w-3 h-3 text-orange-600" />
              <span className="font-medium text-orange-700">{stats.totalAnnouncements}</span>
            </div>
          </div>
        </div>

        {/* Total Registered Businesses */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all flex-1 min-w-[140px]">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Store className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.totalBusinesses}</p>
          </div>
          <p className="text-xs text-gray-600">Businesses</p>
        </div>

        {/* Total Users */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all flex-1 min-w-[140px]">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Users className="w-4 h-4 text-green-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
          </div>
          <p className="text-xs text-gray-600">Total Users</p>
        </div>

        {/* Total Products */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all flex-1 min-w-[140px]">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Package className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.totalProducts}</p>
          </div>
          <p className="text-xs text-gray-600">Total Products</p>
        </div>

        {/* Active Products */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all flex-1 min-w-[140px]">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Package className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.activeProducts}</p>
          </div>
          <p className="text-xs text-gray-600">Active Products</p>
        </div>

        {/* Total Services */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all flex-1 min-w-[140px]">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Wrench className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.totalServices}</p>
          </div>
          <p className="text-xs text-gray-600">Total Services</p>
        </div>

        {/* Active Services */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all flex-1 min-w-[140px]">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Wrench className="w-4 h-4 text-teal-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.activeServices}</p>
          </div>
          <p className="text-xs text-gray-600">Active Services</p>
        </div>
      </div>

      {/* Action Required Section - Always visible */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Section Header */}
        <div className={`px-6 py-4 border-b border-gray-200 flex items-center justify-between ${
          stats.pendingBusinesses > 0
            ? 'bg-gradient-to-r from-orange-50 to-orange-100'
            : 'bg-gray-50'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              stats.pendingBusinesses > 0 ? 'bg-orange-500' : 'bg-gray-300'
            }`}>
              <Clock className="text-white text-xl" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Action Required</h2>
              <p className="text-sm text-gray-600">
                {stats.pendingBusinesses > 0
                  ? 'Business registrations awaiting approval'
                  : 'No pending actions'}
              </p>
            </div>
          </div>
          <span className={`text-sm font-medium px-3 py-1.5 rounded-full ${
            stats.pendingBusinesses > 0
              ? 'text-orange-600 bg-orange-200'
              : 'text-gray-600 bg-gray-200'
          }`}>
            {stats.pendingBusinesses} {stats.pendingBusinesses === 1 ? 'business' : 'businesses'}
          </span>
        </div>

        {/* Business Approval Content */}
        <div className="p-6 bg-gray-50 text-center">
          <div className="max-w-md mx-auto">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
              stats.pendingBusinesses > 0 ? 'bg-blue-100' : 'bg-gray-100'
            }`}>
              <Briefcase className={`text-2xl ${
                stats.pendingBusinesses > 0 ? 'text-blue-600' : 'text-gray-400'
              }`} />
            </div>
            {stats.pendingBusinesses > 0 ? (
              <>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {stats.pendingBusinesses} {stats.pendingBusinesses === 1 ? 'Business' : 'Businesses'} Pending Review
                </h3>
                <p className="text-gray-600 mb-6">
                  Review business registrations, verify documents, and approve categories
                </p>
                <Link
                  to="/operations/businesses"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Briefcase />
                  Review Businesses
                </Link>
              </>
            ) : (
              <>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  All Caught Up!
                </h3>
                <p className="text-gray-600 mb-6">
                  No pending business registrations at this time
                </p>
                <Link
                  to="/operations/businesses"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition-colors"
                >
                  <Briefcase />
                  View All Businesses
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity - Last 24 Hours - 2 Column Grid */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-semibold text-gray-900">Recent Activity</h2>
            <span className="text-xs text-gray-500">Last 24 Hours</span>
          </div>
        </div>

        {activityLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-500 text-xs">Loading...</p>
          </div>
        ) : (
          <div className="p-3">
            <div className="grid grid-cols-2 gap-3">
              {/* Posts Cell */}
              <div className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors border border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">Posts Created</p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-xs text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
                          <Calendar className="w-3 h-3" />
                          {recentActivity.posts.events} Events
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-100">
                          <Megaphone className="w-3 h-3" />
                          {recentActivity.posts.announcements} Announcements
                        </span>
                        <span className="text-xs text-gray-500">{recentActivity.posts.regular} Regular</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900 ml-3">{recentActivity.posts.total}</div>
                </div>
              </div>

              {/* Business Cell */}
              <div className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors border border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Store className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">Business Activity</p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded border border-green-100">
                          <CheckCircle className="w-3 h-3" />
                          {recentActivity.businesses.approved} Approved
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100">
                          <Ban className="w-3 h-3" />
                          {recentActivity.businesses.banned} Banned
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900 ml-3">{recentActivity.businesses.registered}</div>
                </div>
              </div>

              {/* Products Cell */}
              <div className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors border border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Package className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Products Added</p>
                      <p className="text-xs text-gray-500 mt-1">New marketplace listings</p>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900 ml-3">{recentActivity.products}</div>
                </div>
              </div>

              {/* Users Cell */}
              <div className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors border border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <UserPlus className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">New Users</p>
                      <p className="text-xs text-gray-500 mt-1">User registrations</p>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900 ml-3">{recentActivity.users}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
