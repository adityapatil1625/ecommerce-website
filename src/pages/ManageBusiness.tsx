import { useState, useEffect } from "react";
import { useAuth } from "@hooks/useAuth";
import { Link } from "react-router-dom";
import {
  Store,
  Eye,
  CheckCircle,
  XCircle,
  Ban,
  AlertCircle,
  Search,
  Plus,
  FileText,
  Link as LinkIcon,
  Phone,
  Mail,
} from "lucide-react";
import { getBusinessesByOwnerId } from "@services/firebase/business"; // Changed to owner-specific function
import { Business } from "@/types/business";
import {
  BusinessStatus,
  getBusinessStatusColor,
  getBusinessCategoryLabel,
} from "@/types/enums";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";

type TabType = BusinessStatus | "all";

// Helper component for Document Links (Mobile Responsive)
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

const ManageBusiness = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("all");

  // 'allBusinesses' holds the complete list fetched from Firestore
  const [allBusinesses, setAllBusinesses] = useState<Business[]>([]);
  // 'filteredBusinesses' is the list displayed after search and tab filters
  const [filteredBusinesses, setFilteredBusinesses] = useState<Business[]>(
    []
  );

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(
    null
  );
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Fetch businesses only when the user is available
  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    const fetchUserBusinesses = async () => {
      setLoading(true);
      try {
        // Use the correct function to get all businesses for this owner
        const data = await getBusinessesByOwnerId(user.uid);
        setAllBusinesses(data);
        setFilteredBusinesses(data); // Initially, show all
      } catch (error) {
        console.error("Error fetching user businesses:", error);
        toast.error("Failed to load your businesses");
      } finally {
        setLoading(false);
      }
    };

    fetchUserBusinesses();
  }, [user]);

  // Effect to apply filters (tab and search)
  useEffect(() => {
    let businesses = [...allBusinesses];
    const query = searchQuery.toLowerCase();

    // 1. Filter by Active Tab
    switch (activeTab) {
      case BusinessStatus.PENDING_VERIFICATION:
        businesses = businesses.filter(
          (b) =>
            b.status ===
            BusinessStatus.PENDING_VERIFICATION
        );
        break;
      case BusinessStatus.VERIFIED:
        businesses = businesses.filter(
          (b) => b.status === BusinessStatus.VERIFIED
        );
        break;
      case BusinessStatus.REJECTED:
        businesses = businesses.filter(
          (b) => b.status === BusinessStatus.REJECTED
        );
        break;
      case BusinessStatus.BANNED:
        businesses = businesses.filter(
          (b) => b.status === BusinessStatus.BANNED
        );
        break;
      case "all":
      default:
        // No filtering needed for 'all'
        break;
    }
    // 'all' tab does no filtering

    // 2. Filter by Search Query (Name or Category)
    if (query) {
      businesses = businesses.filter((business) => {
        // Search by business name
        if (
          business.businessName
            .toLowerCase()
            .includes(query)
        ) {
          return true;
        }

        // Search by approved categories
        const hasApprovedCategory =
          business.approvedCategories.some((cat) =>
            getBusinessCategoryLabel(cat)
              .toLowerCase()
              .includes(query)
          );
        if (hasApprovedCategory) {
          return true;
        }

        // Search by pending categories
        const hasPendingCategory =
          business.pendingCategories.some((cat) =>
            getBusinessCategoryLabel(cat.category)
              .toLowerCase()
              .includes(query)
          );
        if (hasPendingCategory) {
          return true;
        }

        return false;
      });
    }

    setFilteredBusinesses(businesses);
  }, [allBusinesses, activeTab, searchQuery]);

  const openDetailModal = (business: Business) => {
    setSelectedBusiness(business);
    setShowDetailModal(true);
  };

  const stats = {
    all: allBusinesses.length,
    pending: 0,
    approved: 0,
    rejected: 0,
    banned: 0,
  };

  for (const { status } of allBusinesses) {
    switch (status) {
      case BusinessStatus.PENDING_VERIFICATION:
        stats.pending++;
        break;
      case BusinessStatus.VERIFIED:
        stats.approved++;
        break;
      case BusinessStatus.REJECTED:
        stats.rejected++;
        break;
      case BusinessStatus.BANNED:
        stats.banned++;
        break;
    }
  }

  // Renders the list of businesses.
  // Uses a responsive approach: cards on mobile, table on desktop.
  const renderBusinessList = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-500 text-sm">
              Loading businesses...
            </p>
          </div>
        </div>
      );
    }

    if (filteredBusinesses.length === 0) {
      return (
        <div className="py-20 text-center">
          <Store
            className="mx-auto text-gray-400 mb-3"
            size={48}
          />
          <p className="text-gray-500">
            {searchQuery
              ? "No businesses found matching your search"
              : `You have no ${activeTab === "all"
                ? ""
                : activeTab
              } businesses`}
          </p>
          {activeTab === "all" &&
            !searchQuery &&
            stats.all === 0 && (
              <Link
                to="/business/register"
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                <Plus size={18} />
                Register Your First Business
              </Link>
            )}
        </div>
      );
    }

    return (
      <>
        {/* Mobile/Tablet Card View (hidden on md screens and up) */}
        <div className="divide-y divide-gray-200 md:hidden">
          {filteredBusinesses.map((business) => (
            <div key={business.id} className="p-4">
              <div className="flex justify-between items-start mb-2">
                <span className="font-medium text-gray-900">
                  {business.businessName}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${getBusinessStatusColor(
                    business.status
                  )}`}
                >
                  {business.status.replace(
                    "_",
                    " "
                  )}
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-3">
                {
                  business.address[
                  "Taluka/Town"
                  ]
                }
                , {business.address.city},{" "}
                {business.address.state}
              </p>
              <div className="mb-3">
                <span className="text-xs text-gray-500">
                  Categories:
                </span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {business.approvedCategories
                    .slice(0, 2)
                    .map((cat) => (
                      <span
                        key={
                          cat
                        }
                        className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium"
                      >
                        {getBusinessCategoryLabel(
                          cat
                        )}
                      </span>
                    ))}
                  {business.pendingCategories
                    .slice(0, 1)
                    .map((cat) => (
                      <span
                        key={
                          cat.id
                        }
                        className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-medium"
                      >
                        {getBusinessCategoryLabel(
                          cat.category
                        )}{" "}
                        (pending)
                      </span>
                    ))}
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">
                  Registered:{" "}
                  {formatDistanceToNow(
                    business.createdAt.toDate(),
                    {
                      addSuffix:
                        true,
                    }
                  )}
                </span>
                <button
                  onClick={() =>
                    openDetailModal(
                      business
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200"
                >
                  <Eye size={16} />
                  View
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View (hidden below md screens) */}
        <div className="overflow-x-auto hidden md:block">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Business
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
              {filteredBusinesses.map(
                (business) => (
                  <tr
                    key={business.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Store
                            className="text-blue-600"
                            size={
                              20
                            }
                          />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">
                            {
                              business.businessName
                            }
                          </div>
                          <div className="text-sm text-gray-500">
                            {
                              business
                                .address[
                              "Taluka/Town"
                              ]
                            }
                            ,{" "}
                            {
                              business
                                .address
                                .city
                            }
                            ,{" "}
                            {
                              business
                                .address
                                .state
                            }
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {business.approvedCategories
                          .slice(
                            0,
                            2
                          )
                          .map(
                            (
                              cat
                            ) => (
                              <span
                                key={
                                  cat
                                }
                                className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium"
                              >
                                {getBusinessCategoryLabel(
                                  cat
                                )}
                              </span>
                            )
                          )}
                        {business
                          .approvedCategories
                          .length >
                          2 && (
                            <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                              +
                              {business
                                .approvedCategories
                                .length -
                                2}
                            </span>
                          )}
                        {business
                          .approvedCategories
                          .length ===
                          0 &&
                          business.pendingCategories
                            .slice(
                              0,
                              2
                            )
                            .map(
                              (
                                cat
                              ) => (
                                <span
                                  key={
                                    cat.id
                                  }
                                  className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-medium"
                                >
                                  {getBusinessCategoryLabel(
                                    cat.category
                                  )}{" "}
                                  (pending)
                                </span>
                              )
                            )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-600">
                        {formatDistanceToNow(
                          business.createdAt.toDate(),
                          {
                            addSuffix:
                              true,
                          }
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getBusinessStatusColor(
                          business.status
                        )}`}
                      >
                        {business.status.replace(
                          "_",
                          " "
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <button
                        onClick={() =>
                          openDetailModal(
                            business
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200"
                      >
                        <Eye
                          size={
                            16
                          }
                        />
                        View
                        Details
                      </button>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            My Businesses
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            View the status of all your registered
            businesses.
          </p>
        </div>
        <Link
          to="/business/register"
          className="inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus size={18} />
          Create New Business
        </Link>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="flex border-b border-gray-200 overflow-x-auto">
          {/* ALL Tab */}
          <button
            onClick={() => setActiveTab("all")}
            className={`flex-shrink-0 px-6 py-4 text-sm font-medium transition-colors ${activeTab === "all"
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Store size={18} />
              <span>All</span>
              <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold">
                {stats.all}
              </span>
            </div>
          </button>

          {/* PENDING Tab */}
          <button
            onClick={() =>
              setActiveTab(
                BusinessStatus.PENDING_VERIFICATION
              )
            }
            className={`flex-shrink-0 px-6 py-4 text-sm font-medium transition-colors ${activeTab ===
                BusinessStatus.PENDING_VERIFICATION
                ? "text-orange-600 border-b-2 border-orange-600 bg-orange-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              }`}
          >
            <div className="flex items-center justify-center gap-2">
              <AlertCircle size={18} />
              <span>Pending</span>
              {stats.pending > 0 && (
                <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full text-xs font-semibold">
                  {stats.pending}
                </span>
              )}
            </div>
          </button>

          {/* APPROVED Tab */}
          <button
            onClick={() =>
              setActiveTab(BusinessStatus.VERIFIED)
            }
            className={`flex-shrink-0 px-6 py-4 text-sm font-medium transition-colors ${activeTab === BusinessStatus.VERIFIED
                ? "text-green-600 border-b-2 border-green-600 bg-green-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              }`}
          >
            <div className="flex items-center justify-center gap-2">
              <CheckCircle size={18} />
              <span>Approved</span>
              {stats.approved > 0 && (
                <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                  {stats.approved}
                </span>
              )}
            </div>
          </button>

          {/* REJECTED Tab */}
          <button
            onClick={() =>
              setActiveTab(BusinessStatus.REJECTED)
            }
            className={`flex-shrink-0 px-6 py-4 text-sm font-medium transition-colors ${activeTab === BusinessStatus.REJECTED
                ? "text-gray-600 border-b-2 border-gray-600 bg-gray-100"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              }`}
          >
            <div className="flex items-center justify-center gap-2">
              <XCircle size={18} />
              <span>Rejected</span>
              {stats.rejected > 0 && (
                <span className="px-2 py-0.5 bg-gray-200 text-gray-700 rounded-full text-xs font-semibold">
                  {stats.rejected}
                </span>
              )}
            </div>
          </button>

          {/* BANNED Tab */}
          <button
            onClick={() =>
              setActiveTab(BusinessStatus.BANNED)
            }
            className={`flex-shrink-0 px-6 py-4 text-sm font-medium transition-colors ${activeTab === BusinessStatus.BANNED
                ? "text-red-600 border-b-2 border-red-600 bg-red-50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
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
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              type="text"
              placeholder="Search by business name or category..."
              value={searchQuery}
              onChange={(e) =>
                setSearchQuery(e.target.value)
              }
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Business List (Responsive) */}
        {renderBusinessList()}
      </div>

      {/* Detail Modal (Responsive and Mobile-Optimized) */}
      {showDetailModal && selectedBusiness && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-4xl w-full my-4 md:my-8 max-h-[95vh] overflow-hidden flex flex-col">
            <div className="p-4 md:p-6 border-b border-gray-200 flex-shrink-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 md:gap-4 flex-1 min-w-0">
                  <div className="w-12 h-12 md:w-16 md:h-16 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Store
                      className="text-blue-600"
                      size={24}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg md:text-2xl font-bold text-gray-900 break-words">
                      {
                        selectedBusiness.businessName
                      }
                    </h2>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span
                        className={`px-2 md:px-3 py-0.5 md:py-1 rounded-full text-xs md:text-sm font-medium ${getBusinessStatusColor(
                          selectedBusiness.status
                        )}`}
                      >
                        {selectedBusiness.status.replace(
                          "_",
                          " "
                        )}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowDetailModal(
                      false
                    );
                    setSelectedBusiness(
                      null
                    );
                  }}
                  className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                >
                  <XCircle size={24} />
                </button>
              </div>
            </div>

            <div className="p-4 md:p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Owner Information */}
                <div className="md:col-span-2 bg-gray-50 rounded-lg p-3 md:p-4">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm md:text-base">
                    <FileText
                      size={18}
                    />
                    Owner Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 text-xs md:text-sm">
                    <div className="break-words">
                      <span className="text-gray-600">
                        Name:
                      </span>
                      <span className="ml-2 font-medium">
                        {
                          selectedBusiness.ownerName
                        }
                      </span>
                    </div>
                    <div className="break-words">
                      <span className="text-gray-600">
                        Phone:
                      </span>
                      <span className="ml-2 font-medium">
                        {
                          selectedBusiness.ownerPhone
                        }
                      </span>
                    </div>
                    <div className="break-words">
                      <span className="text-gray-600">
                        Email:
                      </span>
                      <span className="ml-2 font-medium break-all">
                        {
                          selectedBusiness.ownerEmail
                        }
                      </span>
                    </div>
                    <div className="break-words">
                      <span className="text-gray-600">
                        Aadhar:
                      </span>
                      <span className="ml-2 font-medium">
                        {
                          selectedBusiness
                            .ownerAadhar
                            .number
                        }
                      </span>
                      <a
                        href={
                          selectedBusiness
                            .ownerAadhar
                            .documentUrl
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View Aadhar Document"
                        className="inline-flex items-center ml-2 p-1 text-blue-600 hover:bg-blue-100 rounded-md transition-colors"
                      >
                        <LinkIcon
                          size={
                            14
                          }
                        />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Business Information */}
                <div className="md:col-span-2 bg-gray-50 rounded-lg p-3 md:p-4">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm md:text-base">
                    <Store size={18} />
                    Business Information
                  </h3>
                  <div className="space-y-3 text-xs md:text-sm">
                    <div>
                      <span className="text-gray-600">
                        Address:
                      </span>
                      <p className="font-medium mt-1 break-words">
                        {
                          selectedBusiness
                            .address
                            .street
                        }
                        ,{" "}
                        {
                          selectedBusiness
                            .address
                            .area
                        }
                        <br />
                        {
                          selectedBusiness
                            .address[
                          "Taluka/Town"
                          ]
                        }
                        ,
                        {
                          selectedBusiness
                            .address
                            .city
                        }
                        ,{" "}
                        {
                          selectedBusiness
                            .address
                            .state
                        }{" "}
                        -{" "}
                        {
                          selectedBusiness
                            .address
                            .pincode
                        }
                      </p>
                    </div>
                    <div className="flex items-start gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Phone
                          size={
                            14
                          }
                          className="text-gray-600"
                        />
                        <span className="text-gray-600">
                          Contact
                          Phone:
                        </span>
                      </div>
                      <span className="font-medium">
                        {
                          selectedBusiness
                            .contact
                            .phone
                        }
                      </span>
                    </div>
                    <div className="flex items-start gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Mail
                          size={
                            14
                          }
                          className="text-gray-600"
                        />
                        <span className="text-gray-600">
                          Contact
                          Email:
                        </span>
                      </div>
                      <span className="font-medium break-all">
                        {
                          selectedBusiness
                            .contact
                            .email
                        }
                      </span>
                    </div>
                    {selectedBusiness.gstNumber && (
                      <div className="break-words">
                        <span className="text-gray-600">
                          GST
                          Number:
                        </span>
                        <span className="ml-2 font-medium">
                          {
                            selectedBusiness.gstNumber
                          }
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Business Documents */}
                <div className="md:col-span-2 bg-gray-50 rounded-lg p-3 md:p-4">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm md:text-base">
                    <FileText
                      size={18}
                    />
                    Business Documents
                  </h3>
                  <div className="space-y-2 text-xs md:text-sm">
                    {selectedBusiness.gstDocument ? (
                      <DocumentLink
                        href={
                          selectedBusiness
                            .gstDocument
                            .url
                        }
                        label="GST Certificate"
                        fileName={
                          selectedBusiness
                            .gstDocument
                            .fileName
                        }
                      />
                    ) : null}

                    {selectedBusiness.registrationDocument ? (
                      <DocumentLink
                        href={
                          selectedBusiness
                            .registrationDocument
                            .url
                        }
                        label="Registration/License"
                        fileName={
                          selectedBusiness
                            .registrationDocument
                            .fileName
                        }
                      />
                    ) : null}

                    {!selectedBusiness.gstDocument &&
                      !selectedBusiness.registrationDocument ? (
                      <span className="text-gray-500">
                        No
                        business
                        documents
                        uploaded
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Categories */}
                <div className="col-span-1">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Approved Categories
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedBusiness.approvedCategories.map(
                      (cat) => (
                        <span
                          key={
                            cat
                          }
                          className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-medium"
                        >
                          {getBusinessCategoryLabel(
                            cat
                          )}
                        </span>
                      )
                    )}
                    {selectedBusiness
                      .approvedCategories
                      .length ===
                      0 && (
                        <span className="text-gray-500 text-sm">
                          No
                          approved
                          categories
                          yet
                        </span>
                      )}
                  </div>
                </div>

                <div className="col-span-1">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Pending Categories
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedBusiness.pendingCategories.map(
                      (cat) => (
                        <span
                          key={
                            cat.id
                          }
                          className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-lg text-sm font-medium"
                        >
                          {getBusinessCategoryLabel(
                            cat.category
                          )}
                        </span>
                      )
                    )}
                    {selectedBusiness
                      .pendingCategories
                      .length ===
                      0 && (
                        <span className="text-gray-500 text-sm">
                          No
                          pending
                          categories
                        </span>
                      )}
                  </div>
                </div>

                {/* Ban Information (if banned) */}
                {selectedBusiness.status ===
                  BusinessStatus.BANNED &&
                  selectedBusiness.banReason && (
                    <div className="md:col-span-2 bg-red-50 border border-red-200 rounded-lg p-4">
                      <h3 className="font-semibold text-red-900 mb-2 flex items-center gap-2">
                        <Ban
                          size={
                            18
                          }
                        />
                        Ban
                        Information
                      </h3>
                      <div className="text-sm text-red-800">
                        <p className="mb-2">
                          <strong>
                            Reason:
                          </strong>{" "}
                          {
                            selectedBusiness.banReason
                          }
                        </p>
                        {selectedBusiness.bannedAt && (
                          <p className="text-red-600">
                            Banned{" "}
                            {formatDistanceToNow(
                              selectedBusiness.bannedAt.toDate(),
                              {
                                addSuffix:
                                  true,
                              }
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                {/* Rejection Information (if rejected) */}
                {selectedBusiness.status ===
                  BusinessStatus.REJECTED &&
                  selectedBusiness.rejectedReason && (
                    <div className="md:col-span-2 bg-gray-100 border border-gray-200 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                        <XCircle
                          size={
                            18
                          }
                        />
                        Rejection
                        Information
                      </h3>
                      <div className="text-sm text-gray-800">
                        <p className="mb-2">
                          <strong>
                            Reason:
                          </strong>{" "}
                          {
                            selectedBusiness.rejectedReason
                          }
                        </p>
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

export default ManageBusiness;
