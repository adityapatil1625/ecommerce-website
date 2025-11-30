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
      Eye,
      MessageSquare,
      Calendar,
      Shield,
      ExternalLink,
      Phone,
      Mail,
      Info,
      Settings,
      CheckCircle,
      PauseCircle,
} from "lucide-react";
import { getBusiness } from "@services/firebase/business";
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

// Helper: Format date with time
const formatDateTime = (timestamp: any) => {
      if (!timestamp) return { date: "N/A", time: "" };
      const date = toDate(timestamp);
      if (!date) return { date: "N/A", time: "" };

      const dateStr = date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
      });

      const timeStr = date.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
      });

      return { date: dateStr, time: timeStr };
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
      // Calculate paused (disabled but not deleted) items
      const enabledProducts = business.analytics.activeProducts || 0;
      const enabledServices = business.analytics.activeServices || 0;
      const pausedProducts = (business.analytics.totalProducts || 0) - enabledProducts;
      const pausedServices = (business.analytics.totalServices || 0) - enabledServices;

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
                                          <Store className="w-3.5 h-3.5 text-blue-600" />
                                          <p className="text-xs text-gray-500">Products</p>
                                    </div>
                                    <p className="text-xl font-semibold text-gray-900">
                                          {business.analytics.totalProducts || 0}
                                    </p>
                              </div>
                              <div className="px-5 py-3.5">
                                    <div className="flex items-center gap-1.5 mb-1">
                                          <Settings className="w-3.5 h-3.5 text-indigo-600" />
                                          <p className="text-xs text-gray-500">Services</p>
                                    </div>
                                    <p className="text-xl font-semibold text-gray-900">
                                          {business.analytics.totalServices || 0}
                                    </p>
                              </div>
                        </div>
                  </div>

                  {/* Main Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Products & Services Status */}
                        <div className="bg-white border border-gray-200 rounded-lg p-5">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Products */}
                                    <div>
                                          <div className="flex items-center gap-1.5 mb-3">
                                                <Store className="w-4 h-4 text-blue-600" />
                                                <h3 className="text-sm font-semibold text-blue-900">Products</h3>
                                          </div>
                                          <div className="space-y-2">
                                                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                                                      <div className="flex items-center gap-2">
                                                            <CheckCircle className="w-4 h-4 text-green-600" />
                                                            <span className="text-sm font-medium text-green-900">Enabled</span>
                                                      </div>
                                                      <span className="text-2xl font-bold text-green-700">
                                                            {enabledProducts}
                                                      </span>
                                                </div>
                                                <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                                      <div className="flex items-center gap-2">
                                                            <PauseCircle className="w-4 h-4 text-gray-600" />
                                                            <span className="text-sm font-medium text-gray-700">Paused</span>
                                                      </div>
                                                      <span className="text-2xl font-bold text-gray-600">
                                                            {pausedProducts}
                                                      </span>
                                                </div>
                                          </div>
                                    </div>

                                    {/* Services */}
                                    <div>
                                          <div className="flex items-center gap-1.5 mb-3">
                                                <Settings className="w-4 h-4 text-indigo-600" />
                                                <h3 className="text-sm font-semibold text-indigo-900">Services</h3>
                                          </div>
                                          <div className="space-y-2">
                                                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                                                      <div className="flex items-center gap-2">
                                                            <CheckCircle className="w-4 h-4 text-green-600" />
                                                            <span className="text-sm font-medium text-green-900">Enabled</span>
                                                      </div>
                                                      <span className="text-2xl font-bold text-green-700">
                                                            {enabledServices}
                                                      </span>
                                                </div>
                                                <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                                      <div className="flex items-center gap-2">
                                                            <PauseCircle className="w-4 h-4 text-gray-600" />
                                                            <span className="text-sm font-medium text-gray-700">Paused</span>
                                                      </div>
                                                      <span className="text-2xl font-bold text-gray-600">
                                                            {pausedServices}
                                                      </span>
                                                </div>
                                          </div>
                                    </div>
                              </div>
                        </div>

                        {/* Timeline */}
                        <div className="bg-white border border-gray-200 rounded-lg p-5">
                              <div className="flex items-center gap-2 mb-4">
                                    <Calendar className="w-4 h-4 text-gray-400" />
                                    <h2 className="text-sm font-semibold text-gray-900">Timeline</h2>
                              </div>

                              {/* Vertical Timeline - Recent at Top */}
                              <div className="relative pl-7 flex flex-col-reverse gap-5">
                                    {/* Vertical Line - connects dot centers, only between dots */}
                                    <div className="absolute left-[10px] top-[8px] w-0.5 bg-gray-200" style={{ height: 'calc(100% - 40px)' }}></div>

                                    {/* Requested (oldest - at bottom) */}
                                    <div className="relative">
                                          <div className="absolute -left-[25px] top-0 w-4 h-4 bg-yellow-500 rounded-full border-2 border-white shadow-sm"></div>
                                          <div>
                                                <p className="text-xs font-semibold text-yellow-600">Requested</p>
                                                <p className="text-xs text-gray-600 mt-0.5">
                                                      {formatDateTime(business.createdAt).date} · {formatDateTime(business.createdAt).time}
                                                </p>
                                          </div>
                                    </div>

                                    {/* Verification */}
                                    {business.verificationStartedAt && (
                                          <div className="relative">
                                                <div className="absolute -left-[25px] top-0 w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-sm"></div>
                                                <div>
                                                      <p className="text-xs font-semibold text-blue-600">Verification</p>
                                                      <p className="text-xs text-gray-600 mt-0.5">
                                                            {formatDateTime(business.verificationStartedAt).date} · {formatDateTime(business.verificationStartedAt).time} <span className="font-bold">~</span> {business.verifiedAt ? `${formatDateTime(business.verifiedAt).date} · ${formatDateTime(business.verifiedAt).time}` : '--'}
                                                      </p>
                                                </div>
                                          </div>
                                    )}

                                    {/* Approved */}
                                    {business.verifiedAt && (
                                          <div className="relative">
                                                <div className="absolute -left-[25px] top-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm"></div>
                                                <div>
                                                      <p className="text-xs font-semibold text-green-600">Approved</p>
                                                      <p className="text-xs text-gray-600 mt-0.5">
                                                            {formatDateTime(business.verifiedAt).date} · {formatDateTime(business.verifiedAt).time}
                                                      </p>
                                                </div>
                                          </div>
                                    )}

                                    {/* Rejected (newest - at top if exists) */}
                                    {business.rejectedAt && (
                                          <div className="relative">
                                                <div className="absolute -left-[25px] top-0 w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-sm"></div>
                                                <div>
                                                      <p className="text-xs font-semibold text-red-600">Rejected</p>
                                                      <p className="text-xs text-gray-600 mt-0.5">
                                                            {formatDateTime(business.rejectedAt).date} · {formatDateTime(business.rejectedAt).time}
                                                      </p>
                                                      {business.rejectedReason && (
                                                            <p className="text-xs text-red-600 italic mt-1">Reason: {business.rejectedReason}</p>
                                                      )}
                                                </div>
                                          </div>
                                    )}
                              </div>
                        </div>
                  </div>

                  {/* Categories & Documents */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Categories */}
                        <div className="bg-white border border-gray-200 rounded-lg p-5">
                              <h2 className="text-sm font-semibold text-gray-900 mb-4">Categories</h2>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Approved Categories */}
                                    {business.approvedCategories && business.approvedCategories.length > 0 && (
                                          <div>
                                                <p className="text-xs text-gray-500 mb-2">Approved</p>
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
                                                <p className="text-xs text-gray-500 mb-2">Pending</p>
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
                                          <p className="text-sm text-gray-400 italic col-span-2">No categories</p>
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
      const { businesses, selectedBusinessId, loading: loadingBusinesses } = useBusiness();
      const [currentBusiness, setCurrentBusiness] = useState<Business | null>(null);
      const [loading, setLoading] = useState(true);
      const [limitReached, setLimitReached] = useState(false);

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

                  {/* Support Contact Section */}
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 mt-6">
                        <div className="flex items-start gap-3">
                              <div className="flex-shrink-0">
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                          <Info className="w-4 h-4 text-blue-600" />
                                    </div>
                              </div>
                              <div className="flex-1">
                                    <div className="flex items-center justify-between gap-4">
                                          <div>
                                                <h3 className="text-sm font-semibold text-gray-900">
                                                      Need Assistance?
                                                </h3>
                                                <p className="text-xs text-gray-600">
                                                      Contact our support team for queries, account changes, or assistance.
                                                </p>
                                          </div>
                                          <div className="flex flex-col sm:flex-row gap-2">
                                                <a
                                                      href="tel:+918660680888"
                                                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs font-medium text-gray-700 hover:bg-blue-50 hover:border-blue-300 transition-colors"
                                                >
                                                      <Phone className="w-3.5 h-3.5 text-blue-600" />
                                                      <span>+91 86606 80888</span>
                                                </a>
                                                <a
                                                      href="mailto:support@humnabad.com"
                                                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs font-medium text-gray-700 hover:bg-blue-50 hover:border-blue-300 transition-colors"
                                                >
                                                      <Mail className="w-3.5 h-3.5 text-blue-600" />
                                                      <span>support@humnabad.com</span>
                                                </a>
                                          </div>
                                    </div>
                              </div>
                        </div>
                  </div>
            </div>
      );
};

export default ManageBusiness;
