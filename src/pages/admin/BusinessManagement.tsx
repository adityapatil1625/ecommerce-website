import { useState, useEffect } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Store,
  AlertCircle,
  Search,
  Phone,
  Mail,
  Filter,
  ChevronDown,
  CheckCircle,
  Eye,
  MessageSquare,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getPendingBusinesses,
  getVerifiedBusinesses,
  getRejectedBusinesses,
} from "@services/firebase/business";
import { Business } from "@/types/business";
import {
  BusinessStatus,
  BusinessCategory,
  getBusinessStatusColor,
  getBusinessCategoryLabel,
  getBusinessStatusLabel,
} from "@/types/enums";
import Pagination from "@/components/common/Pagination";

type StatusFilter = "all" | "pending" | "approved" | "rejected";

const BusinessManagement = () => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [allBusinesses, setAllBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    fetchAllBusinesses();
  }, []);

  const fetchAllBusinesses = async () => {
    setLoading(true);
    try {
      // Fetch all business types in parallel
      const [pending, approved, rejected] = await Promise.all([
        getPendingBusinesses(),
        getVerifiedBusinesses(),
        getRejectedBusinesses(),
      ]);

      setAllBusinesses([...pending, ...approved, ...rejected]);
    } catch (error) {
      console.error("Error fetching businesses:", error);
      toast.error("Failed to load businesses");
    } finally {
      setLoading(false);
    }
  };

  const filteredBusinesses = allBusinesses.filter((business) => {
    // Filter by status
    if (statusFilter === "pending") {
      const isPending =
        business.status === BusinessStatus.REQUESTED ||
        business.status === BusinessStatus.VERIFICATION;
      if (!isPending) return false;
    }
    if (statusFilter === "approved") {
      const isApproved = business.status === BusinessStatus.APPROVED;
      if (!isApproved) return false;
    }
    if (statusFilter === "rejected") {
      const isRejected = business.status === BusinessStatus.REJECTED;
      if (!isRejected) return false;
    }

    // Filter by category
    if (categoryFilter !== "all") {
      const hasCategory = business.approvedCategories.includes(
        categoryFilter as BusinessCategory
      );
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
    const businessIds = filteredBusinesses.map((b) => b.id);
    sessionStorage.setItem("businessListIds", JSON.stringify(businessIds));
  }, [filteredBusinesses]);

  // Calculate stats (TERMINATED businesses already excluded by backend)
  const stats = {
    total: allBusinesses.length,
    pending: allBusinesses.filter(
      (b) =>
        b.status === BusinessStatus.REQUESTED ||
        b.status === BusinessStatus.VERIFICATION
    ).length,
    approved: allBusinesses.filter((b) => b.status === BusinessStatus.APPROVED)
      .length,
    views: allBusinesses.reduce(
      (sum, b) => sum + (b.analytics?.totalViews || 0),
      0
    ),
    inquiries: allBusinesses.reduce(
      (sum, b) => sum + (b.analytics?.totalContacts || 0),
      0
    ),
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Business Management
          </h1>
        </div>
        {stats.pending > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-orange-50 border border-orange-200 rounded-lg">
            <AlertCircle className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-medium text-orange-900">
              {stats.pending} Pending Approval{stats.pending !== 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Store className="w-4 h-4 text-gray-600" />
            <p className="text-xs text-gray-600">Total</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <p className="text-xs text-gray-600">Approved</p>
          </div>
          <p className="text-3xl font-bold text-green-600">{stats.approved}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Eye className="w-4 h-4 text-blue-600" />
            <p className="text-xs text-gray-600">Views</p>
          </div>
          <p className="text-3xl font-bold text-blue-600">{stats.views}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <MessageSquare className="w-4 h-4 text-purple-600" />
            <p className="text-xs text-gray-600">Inquiries</p>
          </div>
          <p className="text-3xl font-bold text-purple-600">
            {stats.inquiries}
          </p>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <input
              type="text"
              placeholder="Search by business name, owner, phone, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="relative min-w-[200px]">
            <Filter
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <ChevronDown
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              size={18}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="w-full pl-10 pr-10 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white cursor-pointer"
            >
              <option value="all">
                All Businesses ({allBusinesses.length})
              </option>
              <option value="pending">Pending ({stats.pending})</option>
              <option value="approved">Approved ({stats.approved})</option>
              <option value="rejected">
                Rejected (
                {
                  allBusinesses.filter(
                    (b) => b.status === BusinessStatus.REJECTED
                  ).length
                }
                )
              </option>
            </select>
          </div>
          <div className="relative min-w-[200px]">
            <ChevronDown
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              size={18}
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full pl-4 pr-10 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white cursor-pointer"
            >
              <option value="all">All Categories</option>
              {Object.values(BusinessCategory).map((category) => (
                <option key={category} value={category}>
                  {getBusinessCategoryLabel(category)}
                </option>
              ))}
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
                {searchQuery
                  ? "No businesses found matching your search"
                  : "No businesses in this category"}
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
                    <tr
                      key={business.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <RouterLink
                          to={`/operations/businesses/${business.id}`}
                          className="font-medium text-sm text-gray-900 hover:text-blue-600 transition-colors leading-[1.4]"
                        >
                          {business.businessName}
                        </RouterLink>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs text-gray-900">
                          {business.ownerName}
                        </div>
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
                          {business.approvedCategories
                            .slice(0, 2)
                            .map((cat) => (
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
                            business.pendingCategories
                              .slice(0, 2)
                              .map((cat) => (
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
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium border ${getBusinessStatusColor(
                            business.status
                          )}`}
                        >
                          {getBusinessStatusLabel(business.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {filteredBusinesses.length > 10 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredBusinesses.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={setItemsPerPage}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BusinessManagement;
