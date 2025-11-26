// Filename: ManageBusiness.tsx
import { useState, useEffect } from "react";
import { useAuth } from "@hooks/useAuth";
import { useNavigate } from "react-router-dom";
import {
      Store,
      Plus,
      FileText,
      Loader2,
      AlertCircle,
      TrendingUp,
      Eye,
      MessageSquare,
      Calendar,
      Shield,
      ExternalLink,
      Pause,
      Star,
      Users,
      Trash2,
} from "lucide-react";
import { getBusiness, terminateBusiness } from "@services/firebase/business";
import { Business } from "@/types/business";
import {
      BusinessStatus,
      getBusinessStatusColor,
      getBusinessCategoryLabel,
      getBusinessStatusLabel,
} from "@/types/enums";
import toast from "react-hot-toast";
import { Timestamp } from "firebase/firestore";
import { useBusiness } from "@/contexts/BusinessContext";
import { TerminateBusinessModal } from "@/components/business/TerminateBusinessModal";

// --- CONSTANT FOR BUSINESS LIMIT ---
const MAX_BUSINESS_LIMIT = 2; // User cannot have more than 2 businesses

// Helper: normalize Timestamp / JS Date
const toDate = (val: any): Date | null => {
      if (!val && val !== 0) return null;
      if (val && typeof val.toDate === "function") {
            try {
                  return val.toDate();
            } catch {
                  return null;
            }
      }
      if (val instanceof Date) return val;
      if (
            val &&
            typeof val.seconds === "number" &&
            typeof val.nanoseconds === "number"
      ) {
            try {
                  return new Timestamp(val.seconds, val.nanoseconds).toDate();
            } catch {
                  return null;
            }
      }
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
};

// Helper: Format date
const formatDate = (timestamp: any) => {
      if (!timestamp) return "N/A";
      const date = toDate(timestamp);
      if (!date) return "N/A";
      return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
      });
};

// Helper component for Document Links
const DocumentLink = ({
      href,
      label,
}: {
      href: string;
      label: string;
}) => (
      <div className="flex items-start justify-between gap-4 p-3 bg-gray-50 rounded-lg border border-gray-100">
            <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <p className="text-xs font-medium text-gray-900">{label}</p>
                  </div>
            </div>
            <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium whitespace-nowrap flex items-center gap-1"
            >
                  View
                  <ExternalLink className="w-3 h-3" />
            </a>
      </div>
);

// --- Business Details Component ---
const BusinessDetails: React.FC<{ business: Business }> = ({ business }) => {
      const pausedProducts =
            (business.analytics.totalProducts || 0) -
            (business.analytics.activeProducts || 0);
      const pausedServices =
            (business.analytics.totalServices || 0) -
            (business.analytics.activeServices || 0);

      return (
            <div className="space-y-4">
                  {/* Header Card */}
                  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                        <div className="relative bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 px-6 py-5 border-b border-gray-100">
                              <div className="flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-4 flex-1 min-w-0">
                                          <div className="w-12 h-12 bg-white rounded-lg shadow-sm border border-gray-200 flex items-center justify-center flex-shrink-0">
                                                <Store className="w-6 h-6 text-blue-600" />
                                          </div>
                                          <div className="flex-1 min-w-0">
                                                <h1 className="text-xl font-semibold text-gray-900 truncate">
                                                      {business.businessName}
                                                </h1>
                                                <p className="text-sm text-gray-500">
                                                      {business.address.town}, {business.address.state}
                                                </p>
                                          </div>
                                    </div>
                                    <div className={`px-3 py-1.5 rounded-md border text-xs font-medium flex-shrink-0 ${getBusinessStatusColor(
                                          business.status
                                    )}`}>
                                          {getBusinessStatusLabel(business.status)}
                                    </div>
                              </div>
                        </div>

                        {/* Quick Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-gray-100 bg-gray-50">
                              <div className="px-5 py-3.5">
                                    <div className="flex items-center gap-1.5 mb-1">
                                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                                          <p className="text-xs text-gray-500">Views</p>
                                    </div>
                                    <p className="text-xl font-semibold text-gray-900">
                                          {business.analytics.totalViews?.toLocaleString() || 0}
                                    </p>
                              </div>
                              <div className="px-5 py-3.5">
                                    <div className="flex items-center gap-1.5 mb-1">
                                          <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                                          <p className="text-xs text-gray-500">Inquiries</p>
                                    </div>
                                    <p className="text-xl font-semibold text-gray-900">
                                          {business.analytics.totalContacts?.toLocaleString() || 0}
                                    </p>
                              </div>
                              <div className="px-5 py-3.5">
                                    <div className="flex items-center gap-1.5 mb-1">
                                          <Star className="w-3.5 h-3.5 text-yellow-500" />
                                          <p className="text-xs text-gray-500">Rating</p>
                                    </div>
                                    <p className="text-xl font-semibold text-gray-900">
                                          {business.customerRating?.average?.toFixed(1) || "0.0"}
                                    </p>
                              </div>
                              <div className="px-5 py-3.5">
                                    <div className="flex items-center gap-1.5 mb-1">
                                          <Users className="w-3.5 h-3.5 text-indigo-600" />
                                          <p className="text-xs text-gray-500">Ratings</p>
                                    </div>
                                    <p className="text-xl font-semibold text-gray-900">
                                          {business.customerRating?.ratings?.length || 0}
                                    </p>
                              </div>
                        </div>
                  </div>

                  {/* Main Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Performance Metrics */}
                        <div className="bg-white border border-gray-200 rounded-lg p-5">
                              <div className="flex items-center gap-2 mb-4">
                                    <TrendingUp className="w-4 h-4 text-gray-400" />
                                    <h2 className="text-sm font-semibold text-gray-900">Performance Metrics</h2>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                                          <p className="text-xs text-gray-600 mb-1">Active Products</p>
                                          <p className="text-2xl font-bold text-green-600">
                                                {business.analytics.activeProducts || 0}
                                          </p>
                                    </div>
                                    <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                                          <p className="text-xs text-gray-600 mb-1">Active Services</p>
                                          <p className="text-2xl font-bold text-green-600">
                                                {business.analytics.activeServices || 0}
                                          </p>
                                    </div>
                                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                                          <div className="flex items-center gap-1 mb-1">
                                                <Pause className="w-3 h-3 text-gray-500" />
                                                <p className="text-xs text-gray-600">Paused Products</p>
                                          </div>
                                          <p className="text-2xl font-bold text-gray-600">
                                                {pausedProducts}
                                          </p>
                                    </div>
                                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                                          <div className="flex items-center gap-1 mb-1">
                                                <Pause className="w-3 h-3 text-gray-500" />
                                                <p className="text-xs text-gray-600">Paused Services</p>
                                          </div>
                                          <p className="text-2xl font-bold text-gray-600">
                                                {pausedServices}
                                          </p>
                                    </div>
                              </div>
                        </div>

                        {/* Timeline */}
                        <div className="bg-white border border-gray-200 rounded-lg p-5">
                              <div className="flex items-center gap-2 mb-4">
                                    <Calendar className="w-4 h-4 text-gray-400" />
                                    <h2 className="text-sm font-semibold text-gray-900">Timeline</h2>
                              </div>
                              <div className="space-y-3 text-sm">
                                    <div>
                                          <p className="text-xs text-gray-500 mb-0.5">Registered</p>
                                          <p className="text-gray-900 text-xs">
                                                {formatDate(business.createdAt)}
                                          </p>
                                    </div>

                                    {business.verifiedAt && (
                                          <div className="pt-3 border-t border-gray-100">
                                                <p className="text-xs text-gray-500 mb-0.5">Verified</p>
                                                <p className="text-gray-900 text-xs">
                                                      {formatDate(business.verifiedAt)}
                                                </p>
                                          </div>
                                    )}

                                    {business.bannedAt && (
                                          <div className="pt-3 border-t border-gray-100">
                                                <p className="text-xs text-gray-500 mb-0.5">Banned</p>
                                                <p className="text-gray-900 text-xs">
                                                      {formatDate(business.bannedAt)}
                                                </p>
                                                {business.banReason && (
                                                      <p className="text-xs text-red-600 mt-1 italic">
                                                            Reason: {business.banReason}
                                                      </p>
                                                )}
                                          </div>
                                    )}

                                    <div className="pt-3 border-t border-gray-100">
                                          <p className="text-xs text-gray-500 mb-0.5">Last Updated</p>
                                          <p className="text-gray-900 text-xs">
                                                {formatDate(business.updatedAt)}
                                          </p>
                                    </div>
                              </div>
                        </div>
                  </div>

                  {/* Categories & Documents */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Categories */}
                        <div className="bg-white border border-gray-200 rounded-lg p-5">
                              <h2 className="text-sm font-semibold text-gray-900 mb-4">Categories</h2>
                              <div className="space-y-4">
                                    {/* Approved Categories */}
                                    {business.approvedCategories && business.approvedCategories.length > 0 && (
                                          <div>
                                                <p className="text-xs text-gray-500 mb-2">Approved Categories</p>
                                                <div className="flex flex-wrap gap-2">
                                                      {business.approvedCategories.map((cat) => (
                                                            <span
                                                                  key={cat}
                                                                  className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border-2 border-emerald-200 rounded-full text-xs font-medium"
                                                            >
                                                                  {getBusinessCategoryLabel(cat)}
                                                            </span>
                                                      ))}
                                                </div>
                                          </div>
                                    )}

                                    {/* Pending Categories */}
                                    {business.pendingCategories && business.pendingCategories.length > 0 && (
                                          <div>
                                                <p className="text-xs text-gray-500 mb-2">Pending Categories</p>
                                                <div className="flex flex-wrap gap-2">
                                                      {business.pendingCategories.map((cat) => (
                                                            <span
                                                                  key={cat.id}
                                                                  className="px-3 py-1.5 bg-amber-50 text-amber-700 border-2 border-amber-200 rounded-full text-xs font-medium"
                                                            >
                                                                  {getBusinessCategoryLabel(cat.category)}
                                                            </span>
                                                      ))}
                                                </div>
                                          </div>
                                    )}

                                    {business.approvedCategories.length === 0 && business.pendingCategories.length === 0 && (
                                          <p className="text-sm text-gray-400 italic">No categories</p>
                                    )}
                              </div>
                        </div>

                        {/* Verification Documents */}
                        <div className="bg-white border border-gray-200 rounded-lg p-5">
                              <div className="flex items-center gap-2 mb-4">
                                    <Shield className="w-4 h-4 text-gray-400" />
                                    <h2 className="text-sm font-semibold text-gray-900">Verification Documents</h2>
                              </div>
                              <div className="space-y-2">
                                    {business.ownerAadhar.documentUrl && (
                                          <DocumentLink
                                                href={business.ownerAadhar.documentUrl}
                                                label="Owner Aadhar"
                                          />
                                    )}
                                    {business.gstDocument && (
                                          <DocumentLink
                                                href={business.gstDocument.url}
                                                label="GST Certificate"
                                          />
                                    )}
                                    {business.registrationDocument && (
                                          <DocumentLink
                                                href={business.registrationDocument.url}
                                                label="Registration Document"
                                          />
                                    )}
                              </div>
                        </div>
                  </div>
            </div>
      );
};

// --- Main Component ---
const ManageBusiness = () => {
      const { user } = useAuth();
      const navigate = useNavigate();
      const { businesses, selectedBusinessId, loading: loadingBusinesses, refreshBusinesses } = useBusiness();
      const [currentBusiness, setCurrentBusiness] = useState<Business | null>(null);
      const [loading, setLoading] = useState(true);
      const [limitReached, setLimitReached] = useState(false);
      const [showTerminateModal, setShowTerminateModal] = useState(false);

      // Fetch the selected business
      useEffect(() => {
            if (!user?.uid || loadingBusinesses) {
                  setLoading(loadingBusinesses);
                  return;
            }

            const fetchSelectedBusiness = async () => {
                  setLoading(true);
                  try {
                        // Check limit
                        const verifiableBusinesses = businesses.filter(
                              (b) =>
                                    b.status === BusinessStatus.APPROVED ||
                                    b.status === BusinessStatus.REQUESTED ||
                                    b.status === BusinessStatus.VERIFICATION
                        );
                        setLimitReached(verifiableBusinesses.length >= MAX_BUSINESS_LIMIT);

                        // Fetch the selected business details
                        if (selectedBusinessId) {
                              const businessData = await getBusiness(selectedBusinessId);
                              setCurrentBusiness(businessData);
                        } else {
                              setCurrentBusiness(null);
                        }
                  } catch (error) {
                        console.error("Error fetching business:", error);
                        toast.error("Failed to load business details");
                  } finally {
                        setLoading(false);
                  }
            };

            fetchSelectedBusiness();
      }, [user, selectedBusinessId, businesses, loadingBusinesses]);

      // Handle business termination
      const handleTerminateBusiness = async (reason: string) => {
            if (!user || !currentBusiness) return;

            try {
                  await terminateBusiness(currentBusiness.id, user.uid, reason);
                  toast.success("Business terminated successfully");
                  await refreshBusinesses();
                  navigate("/manage-business");
            } catch (error) {
                  console.error("Error terminating business:", error);
                  toast.error(error instanceof Error ? error.message : "Failed to terminate business");
                  throw error; // Re-throw to keep modal open
            }
      };

      if (loading || loadingBusinesses) {
            return (
                  <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
                              <p className="text-gray-500 text-sm">
                                    Loading business overview...
                              </p>
                        </div>
                  </div>
            );
      }

      if (businesses.length === 0) {
            return (
                  <div className="space-y-6">
                        <div className="py-20 text-center bg-white rounded-lg border border-gray-200">
                              <Store className="mx-auto text-gray-400 mb-3" size={48} />
                              <p className="text-gray-500 mb-4">
                                    You have no registered businesses.
                              </p>
                              <button
                                    onClick={() => navigate("/business/register")}
                                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                              >
                                    <Plus size={18} />
                                    Register Your First Business
                              </button>
                        </div>
                  </div>
            );
      }

      if (!currentBusiness) {
            return (
                  <div className="space-y-6">
                        <div className="py-20 text-center bg-white rounded-lg border border-gray-200">
                              <AlertCircle className="mx-auto text-gray-400 mb-3" size={48} />
                              <p className="text-gray-500 mb-4">
                                    Please select a business from the dropdown above.
                              </p>
                        </div>
                  </div>
            );
      }

      return (
            <div className="space-y-6">
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                              <h1 className="text-2xl font-bold text-gray-900">
                                    Business Overview
                              </h1>
                              <p className="text-sm text-gray-600 mt-1">
                                    Analytics and details for {currentBusiness.businessName}
                              </p>
                        </div>

                        {/* Create Button */}
                        {!limitReached && (
                              <button
                                    onClick={() => navigate("/business/register")}
                                    className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                              >
                                    <Plus size={18} />
                                    Register New Business
                              </button>
                        )}
                  </div>

                  {/* Business Details */}
                  <BusinessDetails business={currentBusiness} />

                  {/* Danger Zone - Only show for approved businesses */}
                  {currentBusiness.status === BusinessStatus.APPROVED && (
                        <div className="bg-white border-2 border-red-200 rounded-lg p-5">
                              <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                          <h2 className="text-sm font-semibold text-red-900 mb-2">
                                                Danger Zone
                                          </h2>
                                          <p className="text-sm text-gray-600 mb-3">
                                                Permanently delete your business and all associated products and services.
                                                This action cannot be undone.
                                          </p>
                                    </div>
                                    <button
                                          onClick={() => setShowTerminateModal(true)}
                                          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                                    >
                                          <Trash2 className="w-4 h-4" />
                                          Terminate Business
                                    </button>
                              </div>
                        </div>
                  )}

                  {/* Terminate Business Modal */}
                  <TerminateBusinessModal
                        isOpen={showTerminateModal}
                        onClose={() => setShowTerminateModal(false)}
                        onConfirm={handleTerminateBusiness}
                        businessName={currentBusiness.businessName}
                        productsCount={currentBusiness.analytics.totalProducts || 0}
                        servicesCount={currentBusiness.analytics.totalServices || 0}
                  />
            </div>
      );
};

export default ManageBusiness;
