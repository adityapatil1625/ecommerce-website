import { useState, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Store,
  AlertCircle,
  CheckCircle,
  Ban,
  Search,
  Phone,
  Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getPendingBusinesses,
  getVerifiedBusinesses,
  getBannedBusinesses,
} from '@services/firebase/business';
import { Business } from '@/types/business';
import { BusinessStatus, getBusinessStatusColor, getBusinessCategoryLabel } from '@/types/enums';
import { formatDistanceToNow } from 'date-fns';

type TabType = 'pending' | 'approved' | 'banned';

const BusinessManagement = () => {
  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [allBusinesses, setAllBusinesses] = useState<Business[]>([]); // Store all businesses for counts
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch all businesses on mount for counts
  useEffect(() => {
    fetchAllBusinessesForCounts();
  }, []);

  useEffect(() => {
    fetchBusinesses();
  }, [activeTab]);

  const fetchAllBusinessesForCounts = async () => {
    try {
      // Fetch all business types in parallel for accurate counts
      const [pending, approved, banned] = await Promise.all([
        getPendingBusinesses(),
        getVerifiedBusinesses(),
        getBannedBusinesses(),
      ]);

      setAllBusinesses([...pending, ...approved, ...banned]);
    } catch (error) {
      console.error('Error fetching all businesses for counts:', error);
    }
  };

  const fetchBusinesses = async () => {
    setLoading(true);
    try {
      let data: Business[] = [];

      if (activeTab === 'pending') {
        data = await getPendingBusinesses();
      } else if (activeTab === 'approved') {
        data = await getVerifiedBusinesses();
      } else if (activeTab === 'banned') {
        data = await getBannedBusinesses();
      }

      setBusinesses(data);

      // Also refresh all businesses for updated counts
      fetchAllBusinessesForCounts();
    } catch (error) {
      console.error('Error fetching businesses:', error);
      toast.error('Failed to load businesses');
    } finally {
      setLoading(false);
    }
  };

  const filteredBusinesses = businesses.filter((business) => {
    const query = searchQuery.toLowerCase();
    return (
      business.businessName.toLowerCase().includes(query) ||
      business.ownerName.toLowerCase().includes(query) ||
      business.ownerPhone.includes(query) ||
      business.ownerEmail.toLowerCase().includes(query)
    );
  });

  

  // Calculate stats from allBusinesses, not just current tab
  const stats = {
    pending: allBusinesses.filter((b) => b.status === BusinessStatus.PENDING_VERIFICATION).length,
    approved: allBusinesses.filter((b) => b.status === BusinessStatus.VERIFIED).length,
    banned: allBusinesses.filter((b) => b.status === BusinessStatus.BANNED).length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Business Management</h1>
          <p className="text-sm text-gray-600 mt-1">Review and manage business registrations</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'pending'
                ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <AlertCircle size={18} />
              <span>Pending Approval</span>
              {stats.pending > 0 && (
                <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full text-xs font-semibold">
                  {stats.pending}
                </span>
              )}
            </div>
          </button>

          <button
            onClick={() => setActiveTab('approved')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'approved'
                ? 'text-green-600 border-b-2 border-green-600 bg-green-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <CheckCircle size={18} />
              <span>Approved</span>
              <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold">
                {stats.approved}
              </span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('banned')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'banned'
                ? 'text-red-600 border-b-2 border-red-600 bg-red-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Ban size={18} />
              <span>Banned</span>
              {stats.banned > 0 && (
                <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-semibold">
                  {stats.banned}
                </span>
              )}
            </div>
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by business name, owner, phone, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Business List */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-gray-500 text-sm">Loading businesses...</p>
              </div>
            </div>
          ) : filteredBusinesses.length === 0 ? (
            <div className="py-12 text-center">
              <Store className="mx-auto text-gray-400 mb-3" size={48} />
              <p className="text-gray-500">
                {searchQuery ? 'No businesses found matching your search' : 'No businesses in this category'}
              </p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Business
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Owner
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Categories
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Registered
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredBusinesses.map((business) => (
                  <tr key={business.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Store className="text-blue-600" size={20} />
                        </div>
                        <div>
                          <RouterLink
                            to={`/operations/businesses/${business.id}`}
                            className="font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                          >
                            {business.businessName}
                          </RouterLink>
                          <div className="text-sm text-gray-500">
                            {business.address.city}, {business.address.state}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{business.ownerName}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600 space-y-1">
                        <div className="flex items-center gap-1">
                          <Phone size={14} />
                          {business.contact.phone}
                        </div>
                        {business.contact.email && (
                          <div className="flex items-center gap-1">
                            <Mail size={14} />
                            {business.contact.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {business.approvedCategories.slice(0, 2).map((cat) => (
                          <span
                            key={cat}
                            className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium"
                          >
                            {getBusinessCategoryLabel(cat)}
                          </span>
                        ))}
                        {business.approvedCategories.length > 2 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                            +{business.approvedCategories.length - 2}
                          </span>
                        )}
                        {business.approvedCategories.length === 0 &&
                          business.pendingCategories.slice(0, 2).map((cat) => (
                            <span
                              key={cat.id}
                              className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-medium"
                            >
                              {getBusinessCategoryLabel(cat.category)} (pending)
                            </span>
                          ))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600">
                        {formatDistanceToNow(business.createdAt.toDate(), { addSuffix: true })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getBusinessStatusColor(business.status)}`}>
                        {business.status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default BusinessManagement;
