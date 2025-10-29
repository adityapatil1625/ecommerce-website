import { useState, useEffect,useRef } from 'react';
import { useAuth } from '@hooks/useAuth';
import {
  Store,
  Eye,
  CheckCircle,
  XCircle,
  Ban,
  RefreshCw,
  Phone,
  Mail,
  Link,
  MoreVertical,
  MapPin,
  Calendar,
  Package,
  AlertCircle,
  FileText,
  Search,
} from 'lucide-react';
import {
  getPendingBusinesses,
  getVerifiedBusinesses,
  getBannedBusinesses,
  verifyBusiness,
  rejectBusiness,
  banBusiness,
  unbanBusiness,
} from '@services/firebase/business';
import { Business } from '@/types/business';
import { BusinessStatus, getBusinessStatusColor, getBusinessCategoryLabel ,BusinessCategory} from '@/types/enums';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

type TabType = 'pending' | 'approved' | 'banned';

const BusinessManagement = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [allBusinesses, setAllBusinesses] = useState<Business[]>([]); // Store all businesses for counts
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showBanModal, setShowBanModal] = useState(false);
  const [banReason, setBanReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [categoriesToApprove, setCategoriesToApprove] = useState<BusinessCategory[]>([]);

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

  const handleApprove = async () => {
    if (!user || !selectedBusiness) return;

    setActionLoading(true);
    try {
      await verifyBusiness(selectedBusiness.id, user.uid,user.role, categoriesToApprove);
      toast.success(`${selectedBusiness.businessName} has been approved!`);
      fetchBusinesses();
    } catch (error) {
      console.error('Error approving business:', error);
      toast.error('Failed to approve business');
    } finally {
      setActionLoading(false);
      setShowApproveModal(false);
      setSelectedBusiness(null);
      setCategoriesToApprove([]);
    }
  };

  const handleReject = async (business: Business) => {
    if (!user) return;

    const reason = prompt('Enter rejection reason:');
    if (!reason) return;

    setActionLoading(true);
    try {
      await rejectBusiness(business.id, user.uid, reason);
      toast.success(`${business.businessName} has been rejected`);
      fetchBusinesses();
    } catch (error) {
      console.error('Error rejecting business:', error);
      toast.error('Failed to reject business');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBan = async () => {
    if (!user || !selectedBusiness || !banReason.trim()) return;

    setActionLoading(true);
    try {
      await banBusiness(selectedBusiness.id, user.uid, banReason);
      toast.success(`${selectedBusiness.businessName} has been banned`);
      setShowBanModal(false);
      setBanReason('');
      setSelectedBusiness(null);
      fetchBusinesses();
    } catch (error) {
      console.error('Error banning business:', error);
      toast.error('Failed to ban business');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnban = async (business: Business) => {
    if (!user) return;

    setActionLoading(true);
    try {
      await unbanBusiness(business.id, user.uid);
      toast.success(`${business.businessName} has been unbanned`);
      fetchBusinesses();
    } catch (error) {
      console.error('Error unbanning business:', error);
      toast.error('Failed to unban business');
    } finally {
      setActionLoading(false);
    }
  };

  const openBanModal = (business: Business) => {
    setSelectedBusiness(business);
    setShowBanModal(true);
  };

  const openDetailModal = (business: Business) => {
    setSelectedBusiness(business);
    setShowDetailModal(true);
  };

  // to toggle categories during verification
  const handleCategoryToggle = (category: BusinessCategory) => {
    if (categoriesToApprove.includes(category)) {
      setCategoriesToApprove(categoriesToApprove.filter((c) => c !== category));
    } else {
      setCategoriesToApprove([...categoriesToApprove, category]);
    }
  };

  //to open approval modal
  const openApproveModal = (business: Business) => {
    setSelectedBusiness(business);
    // Pre-select all pending categories by default
    setCategoriesToApprove(business.pendingCategories.map(cat => cat.category));
    setShowApproveModal(true);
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
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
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
                          <div className="font-medium text-gray-900">{business.businessName}</div>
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
                    <td className="px-6 py-4">
                      {/* /{/ action  button instead of actual icons in the table} */}
                    <ActionMenu
                        business={business}
                        activeTab={activeTab}
                        actionLoading={actionLoading}
                        openDetailModal={openDetailModal}
                        handleApprove={openApproveModal}
                        handleReject={handleReject}
                        openBanModal={openBanModal}
                        handleUnban={handleUnban}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Ban Modal */}
      {showBanModal && selectedBusiness && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <Ban className="text-red-600" size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Ban Business</h3>
                <p className="text-sm text-gray-600">{selectedBusiness.businessName}</p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for banning (required)
              </label>
              <textarea
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Enter the reason for banning this business..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
                rows={4}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowBanModal(false);
                  setBanReason('');
                  setSelectedBusiness(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleBan}
                disabled={!banReason.trim() || actionLoading}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {actionLoading ? 'Banning...' : 'Ban Business'}
              </button>
            </div>
          </div>
        </div>
      )}

{/* Approve Categories Modal : to appove the categories before verifying the business*/}
{showApproveModal && selectedBusiness && (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-xl max-w-2xl w-full p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
          <CheckCircle className="text-green-600" size={24} />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900">Approve Categories</h3>
          <p className="text-sm text-gray-600">{selectedBusiness.businessName}</p>
        </div>
      </div>

      <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
        <p className="text-sm text-gray-600">
          Select the pending categories to approve for this business.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {selectedBusiness.pendingCategories.length === 0 ? (
            <p className="text-sm text-gray-500 col-span-2 text-center">
              No pending categories to review.
            </p>
          ) : (
            selectedBusiness.pendingCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryToggle(cat.category)}
                className={`px-4 py-3 rounded-lg border-2 transition-all text-left ${
                  categoriesToApprove.includes(cat.category)
                    ? 'border-blue-900 bg-blue-50 text-blue-900'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {getBusinessCategoryLabel(cat.category)}
                  </span>
                  {categoriesToApprove.includes(cat.category) && (
                    <CheckCircle className="text-blue-900" size={18} />
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="flex gap-3 mt-6">
        <button
          onClick={() => {
            setShowApproveModal(false);
            setSelectedBusiness(null);
            setCategoriesToApprove([]);
          }}
          className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
        >
          Cancel
        </button>
        <button
          onClick={handleApprove}
          disabled={categoriesToApprove.length === 0 || actionLoading}
          className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {actionLoading ? 'Approving...' : `Approve ${categoriesToApprove.length} Categories`}
        </button>
      </div>
    </div>
  </div>
)}

      {/* Detail Modal */}
      {showDetailModal && selectedBusiness && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-4xl w-full my-8">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Store className="text-blue-600" size={32} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">{selectedBusiness.businessName}</h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getBusinessStatusColor(selectedBusiness.status)}`}>
                        {selectedBusiness.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setSelectedBusiness(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle size={24} />
                </button>
              </div>
            </div>

            <div className="p-6 max-h-[calc(100vh-200px)] overflow-y-auto">
              <div className="grid grid-cols-2 gap-6">
                {/* Owner Information */}
                <div className="col-span-2 bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FileText size={18} />
                    Owner Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Name:</span>
                      <span className="ml-2 font-medium">{selectedBusiness.ownerName}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Phone:</span>
                      <span className="ml-2 font-medium">{selectedBusiness.ownerPhone}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Email:</span>
                      <span className="ml-2 font-medium">{selectedBusiness.ownerEmail}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Aadhar:</span>
                      <span className="ml-2 font-medium">{selectedBusiness.ownerAadhar.number}</span>
                      {/* linke to view to document */}
                      <a
                        href={selectedBusiness.ownerAadhar.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View Aadhar Document"
                        className="inline-flex items-center ml-2 p-1 text-blue-600 hover:bg-blue-100 rounded-md transition-colors"
                      >
                        <Link size={14} />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Business Information */}
                <div className="col-span-2 bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Store size={18} />
                    Business Information
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="text-gray-600">Address:</span>
                      <p className="font-medium mt-1">
                        {selectedBusiness.address.street}, {selectedBusiness.address.area}
                        <br />
                        {selectedBusiness.address.city}, {selectedBusiness.address.state} - {selectedBusiness.address.pincode}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-600">Contact Phone:</span>
                      <span className="ml-2 font-medium">{selectedBusiness.contact.phone}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">WhatsApp:</span>
                      <span className="ml-2 font-medium">{selectedBusiness.contact.whatsapp}</span>
                    </div>
                    {selectedBusiness.gstNumber && (
                      <div>
                        <span className="text-gray-600">GST Number:</span>
                        <span className="ml-2 font-medium">{selectedBusiness.gstNumber}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* ADDED BUSINESS DOCUMENTS SECTION */}
                {/* linke to view to document */}
                <div className="col-span-2 bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FileText size={18} />
                    Business Documents
                  </h3>
                  <div className="space-y-2 text-sm">
                    {selectedBusiness.gstDocument ? (
                      <DocumentLink
                        href={selectedBusiness.gstDocument.url}
                        label="GST Certificate"
                        fileName={selectedBusiness.gstDocument.fileName}
                      />
                    ) : null}
                    
                    {selectedBusiness.registrationDocument ? (
                      <DocumentLink
                        href={selectedBusiness.registrationDocument.url}
                        label="Registration/License"
                        fileName={selectedBusiness.registrationDocument.fileName}
                      />
                    ) : null}

                    {/* This correctly handles businesses with no documents */}
                    {!selectedBusiness.gstDocument && !selectedBusiness.registrationDocument ? (
                      <span className="text-gray-500">No business documents uploaded</span>
                    ) : null}
                  </div>
                </div>

                {/* Categories */}
                <div className="col-span-2">
                  <h3 className="font-semibold text-gray-900 mb-3">Approved Categories</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedBusiness.approvedCategories.map((cat) => (
                      <span key={cat} className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-medium">
                        {getBusinessCategoryLabel(cat)}
                      </span>
                    ))}
                    {selectedBusiness.approvedCategories.length === 0 && (
                      <span className="text-gray-500 text-sm">No approved categories yet</span>
                    )}
                  </div>
                </div>

                {/* ADDED PENDING CATEGORIES SECTION */}
                <div className="col-span-2">
                  <h3 className="font-semibold text-gray-900 mb-3">Pending Categories</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedBusiness.pendingCategories.map((cat) => (
                      <span
                        key={cat.id}
                        className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-lg text-sm font-medium"
                      >
                        {getBusinessCategoryLabel(cat.category)}
                      </span>
                    ))}
                    {selectedBusiness.pendingCategories.length === 0 && (
                      <span className="text-gray-500 text-sm">No pending categories</span>
                    )}
                  </div>
                </div>

                {/* Analytics */}
                <div className="col-span-2 grid grid-cols-4 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">{selectedBusiness.analytics.totalViews}</div>
                    <div className="text-sm text-gray-600 mt-1">Total Views</div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">{selectedBusiness.analytics.totalContacts}</div>
                    <div className="text-sm text-gray-600 mt-1">Contacts</div>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-purple-600">{selectedBusiness.analytics.totalProducts}</div>
                    <div className="text-sm text-gray-600 mt-1">Listings</div>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-orange-600">{selectedBusiness.analytics.activeProducts}</div>
                    <div className="text-sm text-gray-600 mt-1">Active</div>
                  </div>
                </div>

                {/* Ban Information (if banned) */}
                {selectedBusiness.status === BusinessStatus.BANNED && selectedBusiness.banReason && (
                  <div className="col-span-2 bg-red-50 border border-red-200 rounded-lg p-4">
                    <h3 className="font-semibold text-red-900 mb-2 flex items-center gap-2">
                      <Ban size={18} />
                      Ban Information
                    </h3>
                    <div className="text-sm text-red-800">
                      <p className="mb-2"><strong>Reason:</strong> {selectedBusiness.banReason}</p>
                      {selectedBusiness.bannedAt && (
                        <p className="text-red-600">
                          Banned {formatDistanceToNow(selectedBusiness.bannedAt.toDate(), { addSuffix: true })}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ADDED HELPER COMPONENT FOR DOCUMENT LINKS */
const DocumentLink = ({
  href,
  label,
  fileName,
}: {
  href: string;
  label: string;
  fileName?: string;
}) => (
  <div className="flex items-center gap-4">
    <span className="text-gray-600 w-32">{label}:</span>
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-blue-600 hover:underline flex items-center gap-1.5 truncate"
      title={fileName || 'View document'}
    >
      <Link size={14} />
    </a>
  </div>
);


// action menu component for the actions to perform in the  table
interface ActionMenuProps {
  business: Business;
  activeTab: 'pending' | 'approved' | 'banned';
  actionLoading: boolean;
  // --- Handlers ---
  openDetailModal: (business: Business) => void;
  handleApprove: (business: Business) => void;
  handleReject: (business: Business) => void;
  openBanModal: (business: Business) => void;
  handleUnban: (business: Business) => void;
}

const ActionMenu: React.FC<ActionMenuProps> = ({
  business,
  activeTab,
  actionLoading,
  openDetailModal,
  handleApprove,
  handleReject,
  openBanModal,
  handleUnban,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);


  // Close menu on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleActionClick = (action: (business: Business) => void) => {
    action(business);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      {/* 3-dot Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
        title="Actions"
      >
        <MoreVertical size={18} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-lg shadow-xl bg-white ring-1 ring-black ring-opacity-5 z-10">
          <div className="py-1" role="menu" aria-orientation="vertical">
            {/* View Details (Always available) */}
            <MenuItem
              icon={<Eye size={18} className="text-blue-600" />}
              label="View Details"
              onClick={() => handleActionClick(openDetailModal)}
            />

            {/* --- Pending Actions --- */}
            {activeTab === 'pending' && (
              <>
                <MenuItem
                  icon={<CheckCircle size={18} className="text-green-600" />}
                  label="Approve"
                  onClick={() => handleActionClick(handleApprove)}
                  disabled={actionLoading}
                />
                <MenuItem
                  icon={<XCircle size={18} className="text-red-600" />}
                  label="Reject"
                  onClick={() => handleActionClick(handleReject)}
                  disabled={actionLoading}
                />
              </>
            )}

            {/* --- Approved Action --- */}
            {activeTab === 'approved' && (
              <MenuItem
                icon={<Ban size={18} className="text-red-600" />}
                label="Ban Business"
                onClick={() => handleActionClick(openBanModal)}
                disabled={actionLoading}
              />
            )}

            {/* --- Banned Action --- */}
            {activeTab === 'banned' && (
              <MenuItem
                icon={<RefreshCw size={18} className="text-green-600" />}
                label="Unban Business"
                onClick={() => handleActionClick(handleUnban)}
                disabled={actionLoading}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// --- Helper component for styling menu items ---
interface MenuItemProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

const MenuItem: React.FC<MenuItemProps> = ({
  icon,
  label,
  onClick,
  disabled,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
    role="menuitem"
  >
    {icon}
    <span>{label}</span>
  </button>
);

export default BusinessManagement;
