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
  Filter,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getPendingBusinesses,
  getVerifiedBusinesses,
  getBannedBusinesses,
} from '@services/firebase/business';
import { Business } from '@/types/business';
import { BusinessStatus, BusinessCategory, getBusinessStatusColor, getBusinessCategoryLabel } from '@/types/enums';
import { formatDistanceToNow } from 'date-fns';

type StatusFilter = 'all' | 'pending' | 'approved' | 'banned';

const BusinessManagement = () => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [allBusinesses, setAllBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    fetchAllBusinesses();
  }, []);

  const fetchAllBusinesses = async () => {
    setLoading(true);
    try {
      // Fetch all business types in parallel
      const [pending, approved, banned] = await Promise.all([
        getPendingBusinesses(),
        getVerifiedBusinesses(),
        getBannedBusinesses(),
      ]);

      setAllBusinesses([...pending, ...approved, ...banned]);
    } catch (error) {
      console.error('Error fetching businesses:', error);
      toast.error('Failed to load businesses');
    } finally {
      setLoading(false);
    }
  };

  const filteredBusinesses = allBusinesses.filter((business) => {
    // Filter by status
    if (statusFilter === 'pending' && business.status !== BusinessStatus.PENDING_VERIFICATION) {
      return false;
    }
    if (statusFilter === 'approved' && business.status !== BusinessStatus.VERIFIED) {
      return false;
    }
    if (statusFilter === 'banned' && business.status !== BusinessStatus.BANNED) {
      return false;
    }

    // Filter by category
    if (categoryFilter !== 'all') {
      const hasCategory = business.approvedCategories.includes(categoryFilter as BusinessCategory);
      if (!hasCategory) {
        return false;
      }
    }

    // Filter by search query
    const query = searchQuery.toLowerCase();
    return (
      business.businessName.toLowerCase().includes(query) ||
      business.ownerName.toLowerCase().includes(query) ||
      business.ownerPhone.includes(query) ||
      business.ownerEmail.toLowerCase().includes(query)
    );
  });

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, categoryFilter, searchQuery, itemsPerPage]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredBusinesses.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedBusinesses = filteredBusinesses.slice(startIndex, endIndex);

  // Store ALL filtered business IDs in order for navigation in details page
  useEffect(() => {
    const businessIds = filteredBusinesses.map(b => b.id);
    sessionStorage.setItem('businessListIds', JSON.stringify(businessIds));
  }, [filteredBusinesses]);

  // Calculate stats
  const stats = {
    all: allBusinesses.length,
    pending: allBusinesses.filter((b) => b.status === BusinessStatus.PENDING_VERIFICATION).length,
    approved: allBusinesses.filter((b) => b.status === BusinessStatus.VERIFIED).length,
    banned: allBusinesses.filter((b) => b.status === BusinessStatus.BANNED).length,
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Business Management</h1>
          <p className="text-sm text-gray-600 mt-1">Review and manage business registrations</p>
        </div>
        {stats.pending > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-orange-50 border border-orange-200 rounded-lg">
            <AlertCircle className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-medium text-orange-900">
              {stats.pending} Pending Approval{stats.pending !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by business name, owner, phone, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="relative min-w-[200px]">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="w-full pl-10 pr-10 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white cursor-pointer"
            >
              <option value="all">All Businesses ({stats.all})</option>
              <option value="pending">Pending ({stats.pending})</option>
              <option value="approved">Approved ({stats.approved})</option>
              <option value="banned">Banned ({stats.banned})</option>
            </select>
          </div>
          <div className="relative min-w-[200px]">
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full pl-4 pr-10 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white cursor-pointer"
            >
              <option value="all">All Categories</option>
              <option value={BusinessCategory.GROCERY}>{getBusinessCategoryLabel(BusinessCategory.GROCERY)}</option>
              <option value={BusinessCategory.ELECTRONICS}>{getBusinessCategoryLabel(BusinessCategory.ELECTRONICS)}</option>
              <option value={BusinessCategory.CLOTHING}>{getBusinessCategoryLabel(BusinessCategory.CLOTHING)}</option>
              <option value={BusinessCategory.RESTAURANTS}>{getBusinessCategoryLabel(BusinessCategory.RESTAURANTS)}</option>
              <option value={BusinessCategory.MEDICAL}>{getBusinessCategoryLabel(BusinessCategory.MEDICAL)}</option>
              <option value={BusinessCategory.HARDWARE}>{getBusinessCategoryLabel(BusinessCategory.HARDWARE)}</option>
              <option value={BusinessCategory.MOBILE_ACCESSORIES}>{getBusinessCategoryLabel(BusinessCategory.MOBILE_ACCESSORIES)}</option>
              <option value={BusinessCategory.JEWELRY}>{getBusinessCategoryLabel(BusinessCategory.JEWELRY)}</option>
              <option value={BusinessCategory.FOOTWEAR}>{getBusinessCategoryLabel(BusinessCategory.FOOTWEAR)}</option>
              <option value={BusinessCategory.BOOKS_STATIONERY}>{getBusinessCategoryLabel(BusinessCategory.BOOKS_STATIONERY)}</option>
              <option value={BusinessCategory.PLUMBING}>{getBusinessCategoryLabel(BusinessCategory.PLUMBING)}</option>
              <option value={BusinessCategory.ELECTRICAL}>{getBusinessCategoryLabel(BusinessCategory.ELECTRICAL)}</option>
              <option value={BusinessCategory.CARPENTRY}>{getBusinessCategoryLabel(BusinessCategory.CARPENTRY)}</option>
              <option value={BusinessCategory.SALON_BEAUTY}>{getBusinessCategoryLabel(BusinessCategory.SALON_BEAUTY)}</option>
              <option value={BusinessCategory.PHOTOGRAPHY}>{getBusinessCategoryLabel(BusinessCategory.PHOTOGRAPHY)}</option>
              <option value={BusinessCategory.TAILORING}>{getBusinessCategoryLabel(BusinessCategory.TAILORING)}</option>
              <option value={BusinessCategory.AUTOMOBILE_SERVICE}>{getBusinessCategoryLabel(BusinessCategory.AUTOMOBILE_SERVICE)}</option>
              <option value={BusinessCategory.REAL_ESTATE}>{getBusinessCategoryLabel(BusinessCategory.REAL_ESTATE)}</option>
              <option value={BusinessCategory.EDUCATION_TUITION}>{getBusinessCategoryLabel(BusinessCategory.EDUCATION_TUITION)}</option>
              <option value={BusinessCategory.OTHER}>{getBusinessCategoryLabel(BusinessCategory.OTHER)}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Business List */}
      <div className="bg-white rounded-lg border border-gray-200">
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
            <>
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
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedBusinesses.map((business) => (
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
                          <div className="text-xs text-gray-500">
                            {business.address.city}, {business.address.state}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-gray-900">{business.ownerName}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-gray-600 space-y-1">
                        <div className="flex items-center gap-1">
                          <Phone size={12} />
                          {business.contact.phone}
                        </div>
                        {business.contact.email && (
                          <div className="flex items-center gap-1">
                            <Mail size={12} />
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
                              className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs font-medium"
                            >
                              {getBusinessCategoryLabel(cat.category)}
                            </span>
                          ))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {business.status === BusinessStatus.PENDING_VERIFICATION && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-700 border border-orange-200">
                          Pending
                        </span>
                      )}
                      {business.status === BusinessStatus.VERIFIED && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
                          Approved
                        </span>
                      )}
                      {business.status === BusinessStatus.BANNED && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700 border border-red-200">
                          Banned
                        </span>
                      )}
                      {business.status === BusinessStatus.REJECTED && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-rose-100 text-rose-700 border border-rose-200">
                          Rejected
                        </span>
                      )}
                    </td>
                  </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {filteredBusinesses.length > 0 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
                  <div className="flex items-center gap-2">
                    <select
                      value={itemsPerPage}
                      onChange={(e) => setItemsPerPage(Number(e.target.value))}
                      className="px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white cursor-pointer"
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <span className="text-sm text-gray-600">
                      <span className="font-medium text-gray-900">{startIndex + 1}-{Math.min(endIndex, filteredBusinesses.length)}</span>
                      {' '}of{' '}
                      <span className="font-medium text-gray-900">{filteredBusinesses.length}</span>
                    </span>
                  </div>
                  {totalPages > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="inline-flex items-center px-2 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                          // Show first page, last page, current page, and pages around current
                          const showPage = page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1;
                          const showEllipsis = (page === 2 && currentPage > 3) || (page === totalPages - 1 && currentPage < totalPages - 2);

                          if (showEllipsis) {
                            return <span key={page} className="px-2 text-gray-400">...</span>;
                          }

                          if (!showPage) return null;

                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                                currentPage === page
                                  ? 'bg-blue-600 text-white font-medium'
                                  : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                              }`}
                            >
                              {page}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="inline-flex items-center px-2 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BusinessManagement;
