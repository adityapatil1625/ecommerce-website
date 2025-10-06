import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  ShoppingBag,
  Users,
  Clock,
  ChevronDown,
  ChevronRight,
  Eye,
  Briefcase,
  Store,
} from 'lucide-react';
import { getAdminAnalytics } from '@services/firebase/firestore';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalListings: 0,
    totalUsers: 0,
    totalBusinesses: 0,
    pendingPosts: 0,
    pendingListings: 0,
    pendingBusinesses: 0,
  });
  const [loading, setLoading] = useState(true);
  const [expandedAction, setExpandedAction] = useState<string | null>(null);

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

  const toggleAction = (action: string) => {
    setExpandedAction(expandedAction === action ? null : action);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Loading dashboard...</p>
      </div>
    );
  }

  // Mock data for pending items (replace with real data from Firebase)
  const pendingPosts = [
    { id: '1', title: 'Village Festival Announcement', author: 'John Doe', time: '2 hours ago' },
    { id: '2', title: 'Community Cleanup Drive', author: 'Jane Smith', time: '5 hours ago' },
    { id: '3', title: 'New Temple Construction Update', author: 'Ram Kumar', time: '1 day ago' },
  ];

  const pendingListings = [
    { id: '1', title: 'Tractor for Sale - Good Condition', seller: 'Farmer Singh', time: '1 hour ago' },
    { id: '2', title: 'Fresh Vegetables - Bulk Order', seller: 'Organic Farm', time: '3 hours ago' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Dashboard Overview</h1>
          <p className="text-sm text-gray-600 mt-0.5">Welcome back! Here's what's happening today.</p>
        </div>
      </div>

      {/* Compact KPI Cards - Top Row */}
      <div className="grid grid-cols-5 gap-4">
        {/* Pending Posts - Highlighted */}
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg border border-orange-200 p-4 hover:shadow-sm transition-all">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-orange-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <Clock className="text-lg text-white" />
            </div>
            <span className="text-xs font-medium text-orange-700 bg-orange-200 px-2 py-0.5 rounded">
              Urgent
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-900 mb-1">{stats.pendingPosts}</p>
          <p className="text-sm text-gray-600">Pending Posts</p>
        </div>

        {/* Pending Listings - Highlighted */}
        <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg border border-amber-200 p-4 hover:shadow-sm transition-all">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <Clock className="text-lg text-white" />
            </div>
            <span className="text-xs font-medium text-amber-700 bg-amber-200 px-2 py-0.5 rounded">
              Urgent
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-900 mb-1">{stats.pendingListings}</p>
          <p className="text-sm text-gray-600">Pending Listings</p>
        </div>

        {/* Pending Business Approvals - Highlighted */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200 p-4 hover:shadow-sm transition-all">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <Briefcase className="text-lg text-white" />
            </div>
            {stats.pendingBusinesses > 0 && (
              <span className="text-xs font-medium text-blue-700 bg-blue-200 px-2 py-0.5 rounded">
                Action Needed
              </span>
            )}
          </div>
          <p className="text-3xl font-bold text-gray-900 mb-1">{stats.pendingBusinesses}</p>
          <p className="text-sm text-gray-600">Pending Businesses</p>
        </div>

        {/* Total Registered Businesses */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-all">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Store className="text-lg text-indigo-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-gray-900 mb-1">{stats.totalBusinesses}</p>
          <p className="text-sm text-gray-600">Registered Businesses</p>
        </div>

        {/* Total Users */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-all">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Users className="text-lg text-green-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-gray-900 mb-1">{stats.totalUsers}</p>
          <p className="text-sm text-gray-600">Total Users</p>
        </div>
      </div>

      {/* Action Required Section - Horizontal Submenu */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Section Header */}
        <div className="px-6 py-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
              <Clock className="text-white text-lg" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Action Required</h2>
          </div>
          <span className="text-sm font-medium text-red-600 bg-red-100 px-3 py-1 rounded-full">
            {stats.pendingPosts + stats.pendingListings + stats.pendingBusinesses} items
          </span>
        </div>

        {/* Horizontal Menu Items */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => toggleAction('posts')}
            className={`flex-1 px-6 py-4 flex items-center justify-center gap-3 border-r border-gray-200 transition-colors ${
              expandedAction === 'posts' ? 'bg-orange-50 border-b-2 border-b-orange-500' : 'hover:bg-gray-50'
            }`}
          >
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <FileText className="text-orange-600 text-xl" />
            </div>
            <div className="text-left">
              <p className="font-medium text-gray-900">Approve Posts</p>
              <p className="text-sm text-gray-600">{stats.pendingPosts} pending</p>
            </div>
            {stats.pendingPosts > 0 && (
              <span className="text-sm font-semibold text-orange-600 bg-orange-100 px-2.5 py-1 rounded-full">
                {stats.pendingPosts}
              </span>
            )}
          </button>

          <button
            onClick={() => toggleAction('listings')}
            className={`flex-1 px-6 py-4 flex items-center justify-center gap-3 border-r border-gray-200 transition-colors ${
              expandedAction === 'listings' ? 'bg-amber-50 border-b-2 border-b-amber-500' : 'hover:bg-gray-50'
            }`}
          >
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <ShoppingBag className="text-amber-600 text-xl" />
            </div>
            <div className="text-left">
              <p className="font-medium text-gray-900">Approve Business Listing</p>
              <p className="text-sm text-gray-600">{stats.pendingListings} pending</p>
            </div>
            {stats.pendingListings > 0 && (
              <span className="text-sm font-semibold text-amber-600 bg-amber-100 px-2.5 py-1 rounded-full">
                {stats.pendingListings}
              </span>
            )}
          </button>

          <button
            onClick={() => toggleAction('businesses')}
            className={`flex-1 px-6 py-4 flex items-center justify-center gap-3 border-r border-gray-200 transition-colors ${
              expandedAction === 'businesses' ? 'bg-blue-50 border-b-2 border-b-blue-500' : 'hover:bg-gray-50'
            }`}
          >
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Briefcase className="text-blue-600 text-xl" />
            </div>
            <div className="text-left">
              <p className="font-medium text-gray-900">Approve Business</p>
              <p className="text-sm text-gray-600">{stats.pendingBusinesses} pending</p>
            </div>
            {stats.pendingBusinesses > 0 && (
              <span className="text-sm font-semibold text-blue-600 bg-blue-100 px-2.5 py-1 rounded-full">
                {stats.pendingBusinesses}
              </span>
            )}
          </button>

          <button
            onClick={() => toggleAction('users')}
            className={`flex-1 px-6 py-4 flex items-center justify-center gap-3 transition-colors ${
              expandedAction === 'users' ? 'bg-gray-50 border-b-2 border-b-gray-500' : 'hover:bg-gray-50'
            }`}
          >
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="text-blue-600 text-xl" />
            </div>
            <div className="text-left">
              <p className="font-medium text-gray-900">Verify User</p>
              <p className="text-sm text-gray-600">0 pending</p>
            </div>
          </button>
        </div>

        {/* Expanded Content Area */}
        {expandedAction === 'posts' && (
          <div className="bg-gray-50">
            {pendingPosts.length > 0 ? (
              <div className="divide-y divide-gray-200">
                {pendingPosts.map((post) => (
                  <div key={post.id} className="px-6 py-4 hover:bg-white transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 mb-1">{post.title}</h4>
                        <div className="flex items-center gap-3 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <Users className="text-base" />
                            {post.author}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="text-base" />
                            {post.time}
                          </span>
                        </div>
                      </div>
                      <Link
                        to={`/admin/posts?id=${post.id}`}
                        className="px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1"
                      >
                        <Eye className="text-base" />
                        Review
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-6 py-8 text-center text-gray-500">No pending posts</div>
            )}
          </div>
        )}

        {expandedAction === 'listings' && (
          <div className="bg-gray-50">
            {pendingListings.length > 0 ? (
              <div className="divide-y divide-gray-200">
                {pendingListings.map((listing) => (
                  <div key={listing.id} className="px-6 py-4 hover:bg-white transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 mb-1">{listing.title}</h4>
                        <div className="flex items-center gap-3 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <Users className="text-base" />
                            {listing.seller}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="text-base" />
                            {listing.time}
                          </span>
                        </div>
                      </div>
                      <Link
                        to={`/admin/marketplace?id=${listing.id}`}
                        className="px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1"
                      >
                        <Eye className="text-base" />
                        Review
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-6 py-8 text-center text-gray-500">No pending listings</div>
            )}
          </div>
        )}

        {expandedAction === 'businesses' && (
          <div className="bg-gray-50 px-6 py-8 text-center">
            <p className="text-gray-600 mb-4">View and manage all business registrations</p>
            <Link
              to="/admin/businesses"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Briefcase />
              Manage Businesses
            </Link>
          </div>
        )}

        {expandedAction === 'users' && (
          <div className="bg-gray-50 px-6 py-8 text-center text-gray-500">
            No users pending verification
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
        <p className="text-gray-500 text-center py-8">Activity feed coming soon...</p>
      </div>
    </div>
  );
};

export default AdminDashboard;
