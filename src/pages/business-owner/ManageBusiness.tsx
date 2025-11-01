// Filename: ManageBusiness.tsx
import { useState, useEffect } from "react";
import { useAuth } from "@hooks/useAuth";
import { Link, useNavigate } from "react-router-dom"; // <-- Added useNavigate
import {
      Store,
      Eye,
      Ban,
      Plus,
      FileText,
      Link as LinkIcon,
      Phone,
      Mail,
      ChevronRight,
      Loader2,
      Package,
      ShoppingBag,
      Activity,
      XCircle,
      Briefcase,
      AlertCircle,
} from "lucide-react";
import { getBusinessesByOwnerId } from "@services/firebase/business";
import { Business } from "@/types/business";
import {
      BusinessStatus,
      getBusinessStatusColor,
      getBusinessCategoryLabel,
} from "@/types/enums";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";
import { Timestamp } from "firebase/firestore";

// --- CONSTANT FOR BUSINESS LIMIT ---
const MAX_BUSINESS_LIMIT = 2; // User cannot have more than 2 businesses

// Add keyframe animation styles for the accordion
const accordionStyles = `
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .animate-fade-in {
    animation: fadeIn 0.3s ease-out;
  }
`;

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
      fileName,
}: {
      href: string;
      label: string;
      fileName?: string;
}) => (
      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
            <span className="text-gray-600 sm:w-32 flex-shrink-0 text-xs sm:text-sm">
                  {label}:
            </span>
            <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-blue-600 hover:underline flex items-center gap-1.5 break-all text-xs sm:text-sm"
                  title={fileName || "View document"}
            >
                  <LinkIcon size={14} className="flex-shrink-0" />
                  <span className="break-all">
                        {fileName || "View Document"}
                  </span>
            </a>
      </div>
);

// --- Analytics Card Component ---
const AnalyticsCard = ({
      label,
      value,
      bgColor = "bg-gray-100",
      textColor = "text-gray-900",
}: {
      label: string;
      value: string | number;
      bgColor?: string;
      textColor?: string;
}) => (
      <div className={`p-4 rounded-lg shadow-sm ${bgColor}`}>
            <p className="text-xs font-medium text-gray-500">{label}</p>
            <p className={`text-3xl font-bold ${textColor}`}>{value}</p>
      </div>
);

// --- Business Accordion Card Component ---
interface BusinessCardProps {
      business: Business;
      isExpanded: boolean;
      toggleExpand: (businessId: string | null) => void;
}

const BusinessCard: React.FC<BusinessCardProps> = ({
      business,
      isExpanded,
      toggleExpand,
}) => {
      const inactiveProducts =
            (business.analytics.totalProducts || 0) -
            (business.analytics.activeProducts || 0);
      const inactiveServices =
            (business.analytics.totalServices || 0) -
            (business.analytics.activeServices || 0);

      const handleToggle = () => {
            // If the current card is expanded, toggleExpand to null (close it).
            // Otherwise, toggleExpand to the businessId (open it).
            toggleExpand(isExpanded ? null : business.id);
      };

      return (
            <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden mb-4">
                  {/* Card Header (Clickable for Accordion) */}
                  <div
                        className="flex items-center justify-between p-4 md:p-6 cursor-pointer hover:bg-gray-50 transition-colors"
                        onClick={handleToggle}
                  >
                        <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Store
                                          className="text-blue-600"
                                          size={20}
                                    />
                              </div>
                              <div>
                                    <h3 className="font-bold text-gray-900 text-lg">
                                          {business.businessName}
                                    </h3>
                                    <p className="text-sm text-gray-500">
                                          {business.address.town},{" "}
                                          {business.address.state}
                                    </p>
                              </div>
                        </div>

                        <div className="flex items-center gap-4">
                              <span
                                    className={`px-3 py-1 rounded-full text-xs font-medium ${getBusinessStatusColor(
                                          business.status
                                    )}`}
                              >
                                    {business.status.replace("_", " ")}
                              </span>
                              <ChevronRight
                                    className={`w-5 h-5 transition-transform duration-300 ${
                                          isExpanded ? "rotate-90" : ""
                                    }`}
                              />
                        </div>
                  </div>

                  {/* Card Body (Accordion Content) */}
                  {isExpanded && (
                        <div className="p-4 md:p-6 border-t border-gray-200 animate-fade-in space-y-6">
                              {/* Analytics Cards */}
                              <div className="md:col-span-2">
                                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm md:text-base">
                                          <Activity
                                                size={18}
                                                className="text-blue-600"
                                          />
                                          Real-time Analytics
                                    </h3>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                          <AnalyticsCard
                                                label="Total Views"
                                                value={
                                                      business.analytics
                                                            .totalViews || 0
                                                }
                                                bgColor="bg-blue-50"
                                                textColor="text-blue-600"
                                          />
                                          <AnalyticsCard
                                                label="Total Contacts"
                                                value={
                                                      business.analytics
                                                            .totalContacts || 0
                                                }
                                                bgColor="bg-green-50"
                                                textColor="text-green-600"
                                          />
                                          <AnalyticsCard
                                                label="Active Products"
                                                value={
                                                      business.analytics
                                                            .activeProducts || 0
                                                }
                                                bgColor="bg-gray-10                0"
                                                textColor="text-green-600"
                                          />
                                          <AnalyticsCard
                                                label="Active Services"
                                                value={
                                                      business.analytics
                                                            .activeServices || 0
                                                }
                                                bgColor="bg-gray-100"
                                                textColor="text-green-600"
                                          />
                                          <AnalyticsCard
                                                label="Inactive Products"
                                                value={inactiveProducts}
                                                bgColor="bg-red-50"
                                                textColor="text-red-600"
                                          />
                                          <AnalyticsCard
                                                label="Inactive Services"
                                                value={inactiveServices}
                                                bgColor="bg-red-50"
                                                textColor="text-red-600"
                                          />
                                          <AnalyticsCard
                                                label="Registered Date"
                                                value={formatDate(
                                                      business.createdAt
                                                )}
                                                bgColor="bg-gray-100"
                                                textColor="text-gray-700"
                                          />
                                          <AnalyticsCard
                                                label="Last Updated"
                                                value={formatDate(
                                                      business.updatedAt
                                                )}
                                                bgColor="bg-gray-100"
                                                textColor="text-gray-700"
                                          />
                                    </div>
                              </div>

                              {/* Owner Details */}
                              <div className="md:col-span-2 bg-gray-50 rounded-lg p-3 md:p-4">
                                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm md:text-base">
                                          <FileText size={18} />
                                          Owner Information
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 text-xs md:text-sm">
                                          <div className="break-words">
                                                <span className="text-gray-600">
                                                      Name:
                                                </span>
                                                <span className="ml-2 font-medium">
                                                      {business.ownerName}
                                                </span>
                                          </div>
                                          <div className="break-words">
                                                <span className="text-gray-600">
                                                      Phone:
                                                </span>
                                                <span className="ml-2 font-medium">
                                                      {business.ownerPhone}
                                                </span>
                                          </div>
                                          <div className="break-words">
                                                <span className="text-gray-600">
                                                      Email:
                                                </span>
                                                <span className="ml-2 font-medium break-all">
                                                      {business.ownerEmail}
                                                </span>
                                          </div>
                                          <div className="break-words">
                                                <span className="text-gray-600">
                                                      Aadhar:
                                                </span>
                                                <span className="ml-2 font-medium">
                                                      {
                                                            business.ownerAadhar
                                                                  .number
                                                      }
                                                </span>
                                          </div>
                                    </div>
                              </div>

                              {/* Categories and Status Details */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                          <h3 className="font-semibold text-gray-900 mb-3">
                                                Approved Categories
                                          </h3>
                                          <div className="flex flex-wrap gap-2">
                                                {business.approvedCategories.map(
                                                      (cat) => (
                                                            <span
                                                                  key={cat}
                                                                  className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-medium"
                                                            >
                                                                  {getBusinessCategoryLabel(
                                                                        cat
                                                                  )}
                                                            </span>
                                                      )
                                                )}
                                                {business.approvedCategories
                                                      .length === 0 && (
                                                      <span className="text-gray-500 text-sm">
                                                            No approved
                                                            categories yet
                                                      </span>
                                                )}
                                          </div>
                                    </div>

                                    <div>
                                          <h3 className="font-semibold text-gray-900 mb-3">
                                                Pending Categories
                                          </h3>
                                          <div className="flex flex-wrap gap-2">
                                                {business.pendingCategories.map(
                                                      (cat) => (
                                                            <span
                                                                  key={cat.id}
                                                                  className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-lg text-sm font-medium"
                                                            >
                                                                  {getBusinessCategoryLabel(
                                                                        cat.category
                                                                  )}
                                                            </span>
                                                      )
                                                )}
                                                {business.pendingCategories
                                                      .length === 0 && (
                                                      <span className="text-gray-500 text-sm">
                                                            No pending
                                                            categories
                                                      </span>
                                                )}
                                          </div>
                                    </div>

                                    {/* Ban Info */}
                                    {business.status ===
                                          BusinessStatus.BANNED &&
                                          business.banReason && (
                                                <div className="md:col-span-2 bg-red-50 border border-red-200 rounded-lg p-4">
                                                      <h3 className="font-semibold text-red-900 mb-2 flex items-center gap-2">
                                                            <Ban size={18} />
                                                            Ban Information
                                                      </h3>
                                                      <p className="text-sm text-red-800">
                                                            <strong>
                                                                  Reason:
                                                            </strong>{" "}
                                                            {business.banReason}
                                                      </p>
                                                </div>
                                          )}
                              </div>

                              {/* Document Links (at the very bottom) */}
                              <div className="md:col-span-2 space-y-2 text-xs md:text-sm pt-4 border-t border-gray-100">
                                    {business.ownerAadhar.documentUrl && (
                                          <DocumentLink
                                                href={
                                                      business.ownerAadhar
                                                            .documentUrl
                                                }
                                                label="Aadhar Document"
                                                fileName="Aadhar.pdf/jpg"
                                          />
                                    )}
                                    {business.gstDocument ? (
                                          <DocumentLink
                                                href={business.gstDocument.url}
                                                label="GST Certificate"
                                                fileName={
                                                      business.gstDocument
                                                            .fileName
                                                }
                                          />
                                    ) : null}
                                    {business.registrationDocument ? (
                                          <DocumentLink
                                                href={
                                                      business
                                                            .registrationDocument
                                                            .url
                                                }
                                                label="Registration/License"
                                                fileName={
                                                      business
                                                            .registrationDocument
                                                            .fileName
                                                }
                                          />
                                    ) : null}
                              </div>
                        </div>
                  )}
            </div>
      );
};

// --- Main Component ---
const ManageBusiness = () => {
      const { user } = useAuth();
      const navigate = useNavigate(); // <-- Initialize navigate hook
      const [allBusinesses, setAllBusinesses] = useState<Business[]>([]);
      const [loading, setLoading] = useState(true);
      const [expandedRow, setExpandedRow] = useState<string | null>(null);

      // State for restriction
      const [limitReached, setLimitReached] = useState(false);

      // Fetch businesses
      useEffect(() => {
            if (!user?.uid) {
                  setLoading(false);
                  return;
            }

            const fetchUserBusinesses = async () => {
                  setLoading(true);
                  try {
                        const data = await getBusinessesByOwnerId(user.uid);

                        // --- NEW FILTERING LOGIC ---
                        const verifiableBusinesses = data.filter(
                              (b) =>
                                    b.status === BusinessStatus.VERIFIED ||
                                    b.status ===
                                          BusinessStatus.PENDING_VERIFICATION
                        );

                        // Set the limit based on the length of the filtered array
                        setLimitReached(
                              verifiableBusinesses.length >= MAX_BUSINESS_LIMIT
                        );
                        // --- END NEW FILTERING LOGIC ---

                        // Sort the entire data array (including rejected/banned ones for display)
                        data.sort((a, b) => {
                              const aTime = toDate(a.createdAt)?.getTime() || 0;
                              const bTime = toDate(b.createdAt)?.getTime() || 0;
                              return bTime - aTime;
                        });

                        setAllBusinesses(data);
                  } catch (error) {
                        console.error("Error fetching user businesses:", error);
                        toast.error("Failed to load your businesses");
                  } finally {
                        setLoading(false);
                  }
            };

            fetchUserBusinesses();
      }, [user]);

      const renderBusinessCards = () => {
            if (loading) {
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

            if (allBusinesses.length === 0) {
                  return (
                        <div className="py-20 text-center bg-white rounded-lg border border-gray-200">
                              <Store
                                    className="mx-auto text-gray-400 mb-3"
                                    size={48}
                              />
                              <p className="text-gray-500 mb-4">
                                    You have no registered businesses.
                              </p>
                              <button
                                    onClick={() =>
                                          navigate("/business/register")
                                    } // Direct navigation when empty
                                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                              >
                                    <Plus size={18} />
                                    Register Your First Business
                              </button>
                        </div>
                  );
            }

            return (
                  <div className="space-y-4">
                        {allBusinesses.map((business) => (
                              <BusinessCard
                                    key={business.id}
                                    business={business}
                                    isExpanded={expandedRow === business.id}
                                    toggleExpand={setExpandedRow}
                              />
                        ))}
                  </div>
            );
      };

      return (
            <>
                  <style>{accordionStyles}</style>
                  <div className="space-y-6">
                        {/* Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                              <div>
                                    <h1 className="text-2xl font-bold text-gray-900">
                                          Business Overview
                                    </h1>
                                    <p className="text-sm text-gray-600 mt-1">
                                          Quick access to management and
                                          analytics for your businesses.
                                    </p>
                              </div>

                              {/* Create Button (Now handles limit) */}
                              {!limitReached && (
                                    <button
                                          onClick={()=>{navigate("/business/register")}}
                                          className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                                    >
                                          <Plus size={18} />
                                          Register New Business
                                    </button>
                              )}
                        </div>

                        {/* Business Cards */}
                        {renderBusinessCards()}
                  </div>
            </>
      );
};

export default ManageBusiness;
