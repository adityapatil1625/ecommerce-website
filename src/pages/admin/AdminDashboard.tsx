import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { HiDocumentText, HiShoppingBag, HiUsers, HiClock, HiCheckCircle, HiXCircle } from 'react-icons/hi2';
import StatCard from '@components/admin/common/StatCard';
import { getAdminAnalytics } from '@services/firebase/firestore';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalListings: 0,
    totalUsers: 0,
    pendingPosts: 0,
    pendingListings: 0,
  });
  const [loading, setLoading] = useState(true);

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

    fetchStats();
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-600 mt-1">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats Grid - Optimized 2-row layout */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          title="Pending Posts"
          value={stats.pendingPosts}
          icon={<HiClock className="text-xl" />}
          linkTo="/admin/posts?status=pending"
          color="orange"
        />
        <StatCard
          title="Pending Listings"
          value={stats.pendingListings}
          icon={<HiClock className="text-xl" />}
          linkTo="/admin/marketplace?status=pending"
          color="orange"
        />
        <StatCard
          title="Total Posts"
          value={stats.totalPosts}
          icon={<HiDocumentText className="text-xl" />}
          linkTo="/admin/posts"
          color="blue"
        />
        <StatCard
          title="Total Listings"
          value={stats.totalListings}
          icon={<HiShoppingBag className="text-xl" />}
          linkTo="/admin/marketplace"
          color="purple"
        />
        <StatCard
          title="Total Users"
          value={stats.totalUsers}
          icon={<HiUsers className="text-xl" />}
          linkTo="/admin/users"
          color="green"
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/admin/posts?status=pending"
            className="flex items-center gap-3 p-4 rounded-lg border-2 border-gray-200 hover:border-primary hover:bg-primary/5 transition-colors"
          >
            <HiDocumentText className="text-2xl text-primary" />
            <div>
              <p className="font-medium text-gray-900">Review Posts</p>
              <p className="text-sm text-gray-500">{stats.pendingPosts} pending</p>
            </div>
          </Link>

          <Link
            to="/admin/marketplace?status=pending"
            className="flex items-center gap-3 p-4 rounded-lg border-2 border-gray-200 hover:border-primary hover:bg-primary/5 transition-colors"
          >
            <HiShoppingBag className="text-2xl text-primary" />
            <div>
              <p className="font-medium text-gray-900">Review Listings</p>
              <p className="text-sm text-gray-500">{stats.pendingListings} pending</p>
            </div>
          </Link>

          <Link
            to="/admin/users"
            className="flex items-center gap-3 p-4 rounded-lg border-2 border-gray-200 hover:border-primary hover:bg-primary/5 transition-colors"
          >
            <HiUsers className="text-2xl text-primary" />
            <div>
              <p className="font-medium text-gray-900">Manage Users</p>
              <p className="text-sm text-gray-500">{stats.totalUsers} total</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Activity Placeholder */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
        <p className="text-gray-500 text-center py-8">Activity feed coming soon...</p>
      </div>
    </div>
  );
};

export default AdminDashboard;
