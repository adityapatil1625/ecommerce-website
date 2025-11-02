import { useAuth } from "@hooks/useAuth";
import { Link } from "react-router-dom";
import {
      Package,
      Search,
      Plus,
      Edit,
      Trash2,
      MoreVertical,
      ArrowUp,
      ArrowDown,
      ChevronRight,
      Loader2,
      ChevronLeft, // Added for carousel
      Star,
      StarHalf, // <-- ADDED
} from "lucide-react";
import { getBusinessesByOwnerId } from "@services/firebase/business";
import {
      getServicesByUserId,
      deleteService,
} from "@services/firebase/services";
import { Business } from "@/types/business";
import { Service } from "@/types/service";
import {
      BusinessCategory,
      BusinessStatus,
      getBusinessCategoryLabel,
} from "@/types/enums";
import toast from "react-hot-toast";
import { Fragment, useEffect, useRef, useState } from "react";
import { Timestamp } from "firebase/firestore";

// --- Import CustomSelectDropdown Component (assuming path) ---
import CustomSelectDropdown from "@/components/common/CustomSelectDropdown";

// Add keyframe animation styles from ProductsManagement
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

// --- NEW IMAGE CAROUSEL COMPONENT ---
// This is a self-contained component for the accordion
interface ImageCarouselProps {
      images: string[];
      alt: string;
}

const ServiceImageCarousel: React.FC<ImageCarouselProps> = ({
      images,
      alt,
}) => {
      const [currentIndex, setCurrentIndex] = useState(0);

      // Slice to max 5 images, as requested
      const displayImages = images ? images.slice(0, 5) : [];
      const totalImages = displayImages.length;

      // Handle no images
      if (totalImages === 0) {
            return (
                  <div className="w-full h-52 bg-gray-200 rounded-lg flex items-center justify-center shadow-md">
                        <Package className="w-16 h-16 text-gray-400" />
                  </div>
            );
      }

      const prevImage = (e: React.MouseEvent) => {
            e.stopPropagation();
            setCurrentIndex((prev) =>
                  prev === 0 ? totalImages - 1 : prev - 1
            );
      };

      const nextImage = (e: React.MouseEvent) => {
            e.stopPropagation();
            setCurrentIndex((prev) =>
                  prev === totalImages - 1 ? 0 : prev + 1
            );
      };

      const goToImage = (index: number) => {
            setCurrentIndex(index);
      };

      return (
            <div className="w-full h-52 relative overflow-hidden rounded-lg shadow-md bg-gray-200">
                  {/* Main Image Container */}
                  {displayImages.map((src, index) => (
                        <img
                              key={index}
                              src={src}
                              alt={`${alt} ${index + 1}`}
                              className={`absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-300 ease-in-out ${
                                    index === currentIndex
                                          ? "opacity-100"
                                          : "opacity-0"
                              }`}
                        />
                  ))}

                  {/* Prev Button */}
                  {totalImages > 1 && (
                        <button
                              onClick={prevImage}
                              className="absolute top-1/2 left-2 transform -translate-y-1/2 bg-black bg-opacity-40 text-white rounded-full p-1 hover:bg-opacity-60 transition-all z-10"
                              aria-label="Previous image"
                        >
                              <ChevronLeft className="w-5 h-5" />
                        </button>
                  )}

                  {/* Next Button */}
                  {totalImages > 1 && (
                        <button
                              onClick={nextImage}
                              className="absolute top-1/2 right-2 transform -translate-y-1/2 bg-black bg-opacity-40 text-white rounded-full p-1 hover:bg-opacity-60 transition-all z-10"
                              aria-label="Next image"
                        >
                              <ChevronRight className="w-5 h-5" />
                        </button>
                  )}

                  {/* Dot Indicators */}
                  {totalImages > 1 && (
                        <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
                              {displayImages.map((_, index) => (
                                    <button
                                          key={index}
                                          onClick={() => goToImage(index)}
                                          className={`w-2 h-2 rounded-full transition-all ${
                                                index === currentIndex
                                                      ? "bg-white scale-125"
                                                      : "bg-white bg-opacity-50"
                                          }`}
                                          aria-label={`Go to image ${
                                                index + 1
                                          }`}
                                    ></button>
                              ))}
                        </div>
                  )}
            </div>
      );
};
// --- END IMAGE CAROUSEL COMPONENT ---

// --- UPDATED STAR RATING COMPONENT (with Half-Stars) ---
interface StarRatingDisplayProps {
      rating: number; // This prop IS service.rating.averageRating
      reviewCount: number;
}

const StarRatingDisplay: React.FC<StarRatingDisplayProps> = ({
      rating, // This IS service.rating.averageRating
      reviewCount,
}) => {
      const totalStars = 5;

      // This rounding is ONLY for the VISUAL stars (e.g., 4.3 avg -> 4.5 stars)
      const roundedRating = Math.round(rating * 2) / 2;

      return (
            <div className="flex flex-col items-center">
                  <div className="flex items-center gap-0.5">
                        {[...Array(totalStars)].map((_, index) => {
                              // ... logic to show full/half/empty stars based on roundedRating
                              const starValue = index + 1;

                              if (roundedRating >= starValue) {
                                    // Full star
                                    return (
                                          <Star
                                                key={index}
                                                className="w-5 h-5 text-yellow-400"
                                                fill="currentColor"
                                          />
                                    );
                              }
                              if (roundedRating >= starValue - 0.5) {
                                    // Half star
                                    return (
                                          <StarHalf
                                                key={index}
                                                className="w-5 h-5 text-yellow-400"
                                                fill="currentColor"
                                          />
                                    );
                              }
                              // Empty star
                              return (
                                    <Star
                                          key={index}
                                          className="w-5 h-5 text-gray-300"
                                          fill="none"
                                    />
                              );
                        })}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                        {/* This text shows the PRECISE averageRating value */}
                        {rating.toFixed(1)} avg. from {reviewCount}{" "}
                        {reviewCount === 1 ? "rating" : "ratings"}
                  </p>
            </div>
      );
};
// --- END STAR RATING COMPONENT ---

// Define an "enriched" service type that includes the businessName
type EnrichedService = Service & {
      businessName?: string;
};

const ManageServices = () => {
      const { user } = useAuth();
      const [userBusinesses, setUserBusinesses] = useState<Business[]>([]);
      const [allServices, setAllServices] = useState<Service[]>([]);
      const [enrichedServices, setEnrichedServices] = useState<
            EnrichedService[]
      >([]);
      const [filteredServices, setFilteredServices] = useState<
            EnrichedService[]
      >([]);

      const [selectedBusinessId, setSelectedBusinessId] =
            useState<string>("all");
      const [searchQuery, setSearchQuery] = useState("");

      const [loadingBusinesses, setLoadingBusinesses] = useState(true);
      const [loadingServices, setLoadingServices] = useState(true);
      const [deletingServiceId, setDeletingServiceId] = useState<string | null>(
            null
      );

      const [openMenuId, setOpenMenuId] = useState<string | null>(null);
      const [expandedRow, setExpandedRow] = useState<string | null>(null);
      const [sortBy, setSortBy] = useState<"name" | "createdAt">("createdAt");
      const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
      const menuRef = useRef<HTMLDivElement | null>(null);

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
                        return new Timestamp(
                              val.seconds,
                              val.nanoseconds
                        ).toDate();
                  } catch {
                        return null;
                  }
            }

            const d = new Date(val);
            return isNaN(d.getTime()) ? null : d;
      };

      const formatDate = (timestamp: any): string => {
            if (timestamp === null || timestamp === undefined) return "N/A";

            const date = toDate(timestamp);

            if (!date) return "N/A";

            return date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
            });
      };

      // Helper: Format price
      const formatPrice = (
            priceRange: { min: number; max?: number } | undefined
      ) => {
            if (!priceRange) return "N/A";
            const min = priceRange.min;
            const max = priceRange.max;

            if (!max || min === max) {
                  return `₹${min.toLocaleString()}`;
            }
            return `₹${min.toLocaleString()} - ₹${max.toLocaleString()}`;
      };

      // --- Data Preparation for CustomSelectDropdown ---
      const businessOptions = userBusinesses.map((b) => ({
            id: b.id,
            name: b.businessName,
      }));

      // Find the currently selected business name for display (handles "all" option too)
      const selectedBusinessName =
            selectedBusinessId === "all"
                  ? "All My Businesses"
                  : userBusinesses.find((b) => b.id === selectedBusinessId)
                          ?.businessName || "All My Businesses";

      // --- Data Fetching (Unchanged) ---
      useEffect(() => {
            if (!user?.uid) {
                  setLoadingBusinesses(false);
                  return;
            }
            const fetchBusinesses = async () => {
                  setLoadingBusinesses(true);
                  try {
                        const businesses = await getBusinessesByOwnerId(
                              user.uid
                        );
                        const verifiedBusinesses = businesses.filter(
                              (b) => b.status === BusinessStatus.VERIFIED
                        );
                        setUserBusinesses(verifiedBusinesses);
                  } catch (error) {
                        console.error("Error fetching user businesses:", error);
                        toast.error("Failed to load your businesses.");
                  } finally {
                        setLoadingBusinesses(false);
                  }
            };
            fetchBusinesses();
      }, [user]);

      useEffect(() => {
            if (!user?.uid) {
                  setLoadingServices(false);
                  return;
            }
            const fetchServices = async () => {
                  setLoadingServices(true);
                  try {
                        const services = await getServicesByUserId(user.uid);
                        setAllServices(services);
                  } catch (error) {
                        console.error("Error fetching user services:", error);
                        toast.error("Failed to load your services.");
                  } finally {
                        setLoadingServices(false);
                  }
            };
            fetchServices();
      }, [user]);

      useEffect(() => {
            if (loadingBusinesses || loadingServices) {
                  return;
            }
            const businessMap = new Map<string, string>(
                  userBusinesses.map((b) => [b.id, b.businessName])
            );
            const enriched = allServices.map((service) => ({
                  ...service,
                  businessName:
                        businessMap.get(service.businessId) ||
                        "Unknown Business",
            }));
            setEnrichedServices(enriched);
      }, [allServices, userBusinesses, loadingBusinesses, loadingServices]);

      // --- Filtering & Sorting Logic (Unchanged) ---
      useEffect(() => {
            let servicesToFilter = [...enrichedServices];
            const query = searchQuery.toLowerCase();

            if (selectedBusinessId !== "all") {
                  servicesToFilter = servicesToFilter.filter(
                        (s) => s.businessId === selectedBusinessId
                  );
            }

            if (query) {
                  servicesToFilter = servicesToFilter.filter((service) => {
                        const categoriesMatch = (service.categories || []).some(
                              (category) =>
                                    getBusinessCategoryLabel(
                                          category as BusinessCategory
                                    )
                                          .toLowerCase()
                                          .includes(query)
                        );
                        return (
                              service.name.toLowerCase().includes(query) ||
                              categoriesMatch ||
                              (service.businessName || "")
                                    .toLowerCase()
                                    .includes(query)
                        );
                  });
            }

            servicesToFilter.sort((a, b) => {
                  let aVal: any, bVal: any;

                  if (sortBy === "name") {
                        aVal = a.name.toLowerCase();
                        bVal = b.name.toLowerCase();
                  } else {
                        // 'createdAt'
                        aVal = toDate(a.createdAt)?.getTime() || 0;
                        bVal = toDate(b.createdAt)?.getTime() || 0;
                  }

                  if (sortOrder === "asc") {
                        return aVal > bVal ? 1 : -1;
                  } else {
                        return aVal < bVal ? 1 : -1;
                  }
            });

            setFilteredServices(servicesToFilter);
      }, [
            enrichedServices,
            selectedBusinessId,
            searchQuery,
            sortBy,
            sortOrder,
      ]);

      // Handle click outside for actions menu (Unchanged)
      useEffect(() => {
            const handleClickOutside = (event: MouseEvent) => {
                  if (
                        menuRef.current &&
                        !menuRef.current.contains(event.target as Node)
                  ) {
                        setOpenMenuId(null);
                  }
            };
            if (openMenuId) {
                  document.addEventListener("mousedown", handleClickOutside);
            } else {
                  document.removeEventListener("mousedown", handleClickOutside);
            }
            return () => {
                  document.removeEventListener("mousedown", handleClickOutside);
            };
      }, [openMenuId]);

      // --- Actions (Unchanged) ---
      const handleDelete = async (serviceId: string) => {
            if (!user?.uid) return;
            if (
                  !window.confirm(
                        "Are you sure you want to delete this service? This cannot be undone."
                  )
            ) {
                  setOpenMenuId(null);
                  return;
            }

            setDeletingServiceId(serviceId);
            setOpenMenuId(null);
            try {
                  await deleteService(serviceId, user.uid);
                  toast.success("Service deleted successfully!");
                  setAllServices((prev) =>
                        prev.filter((s) => s.id !== serviceId)
                  );
                  setEnrichedServices((prev) =>
                        prev.filter((s) => s.id !== serviceId)
                  );
            } catch (error: any) {
                  console.error("Error deleting service:", error);
                  toast.error(`Failed to delete service: ${error.message}`);
            } finally {
                  setDeletingServiceId(null);
            }
      };

      // --- Sort Handler (Unchanged) ---
      const handleSort = (column: "name" | "createdAt") => {
            if (sortBy === column) {
                  setSortOrder(sortOrder === "asc" ? "desc" : "asc");
            } else {
                  setSortBy(column);
                  setSortOrder("desc");
            }
      };

      // --- Toggle Row Handler (Unchanged) ---
      const toggleRow = (serviceId: string) => {
            setExpandedRow(expandedRow === serviceId ? null : serviceId);
      };

      // --- Render Functions ---

      // THIS IS THE ACCORDION RENDER FUNCTION (Unchanged from last step)
      const renderAccordionDetails = (service: EnrichedService) => {
            return (
                  <tr className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50">
                        <td colSpan={8} className="px-0 py-0">
                              <div className="overflow-hidden">
                                    <div className="p-4 animate-fade-in">
                                          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
                                                <div className="flex flex-col md:flex-row">
                                                      {/* Left Sidebar - Images & Status */}
                                                      <div className="md:w-64 bg-gradient-to-br from-gray-50 to-gray-100 p-5 border-r border-gray-200">
                                                            {/* --- THIS IS THE NEW CAROUSEL --- */}
                                                            <ServiceImageCarousel
                                                                  images={
                                                                        service.images
                                                                  }
                                                                  alt={
                                                                        service.name
                                                                  }
                                                            />
                                                            {/* --- END OF NEW CAROUSEL --- */}

                                                            {/* Quick Stats */}
                                                            <div className="mt-4 space-y-3">
                                                                  {/* --- RATING STAT (uses new component) --- */}
                                                                  <div className="bg-white rounded-lg p-3 shadow-sm">
                                                                        <StarRatingDisplay
                                                                              rating={
                                                                                    service
                                                                                          .customerRating
                                                                                          ?.average || // <-- FIX
                                                                                    0
                                                                              } // <-- Using your averageRating
                                                                              reviewCount={
                                                                                    service
                                                                                          .customerRating
                                                                                          .ratings
                                                                                          ?.length ||
                                                                                    0 // <-- Using your customerRatings array
                                                                              }
                                                                        />
                                                                  </div>
                                                                  {/* --- END RATING STAT --- */}

                                                                  <div className="bg-white rounded-lg p-3 shadow-sm">
                                                                        <div className="flex items-center justify-between">
                                                                              <span className="text-xs text-gray-600">
                                                                                    Inquiries
                                                                              </span>
                                                                              <span className="text-lg font-bold text-indigo-600">
                                                                                    {service
                                                                                          .inquiries
                                                                                          ?.length ||
                                                                                          0}
                                                                              </span>
                                                                        </div>
                                                                  </div>
                                                            </div>
                                                      </div>

                                                      {/* Right Content - Details */}
                                                      <div className="flex-1 p-5 space-y-3">
                                                            <div className="pb-3 border-b border-gray-200">
                                                                  <div className="flex items-start justify-between gap-4 mb-1.5">
                                                                        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                                                              Description
                                                                        </h4>

                                                                        {/* --- NEW: Wrapper for all status badges --- */}
                                                                        <div className="flex items-center gap-4 flex-shrink-0">
                                                                              {/* 1. Available / Unavailable Badge (Your original code) */}
                                                                              {service.isAvailable ? (
                                                                                    <div className="flex items-center gap-1.5">
                                                                                          <div className="relative">
                                                                                                <div className="absolute inset-0 bg-green-500 rounded-full blur-sm opacity-40 animate-pulse"></div>
                                                                                                <svg
                                                                                                      className="relative w-4 h-4 text-green-600"
                                                                                                      viewBox="0 0 24 24"
                                                                                                      fill="currentColor"
                                                                                                >
                                                                                                      <circle
                                                                                                            cx="12"
                                                                                                            cy="12"
                                                                                                            r="10"
                                                                                                      />
                                                                                                </svg>
                                                                                          </div>
                                                                                          <span className="text-xs font-bold text-green-600 tracking-wide">
                                                                                                Available
                                                                                          </span>
                                                                                    </div>
                                                                              ) : (
                                                                                    <div className="flex items-center gap-1.5">
                                                                                          <svg
                                                                                                className="w-4 h-4 text-gray-400"
                                                                                                viewBox="0 0 24 24"
                                                                                                fill="none"
                                                                                          >
                                                                                                <circle
                                                                                                      cx="12"
                                                                                                      cy="12"
                                                                                                      r="10"
                                                                                                      stroke="currentColor"
                                                                                                      strokeWidth="2"
                                                                                                />
                                                                                                <line
                                                                                                      x1="8"
                                                                                                      y1="12"
                                                                                                      x2="16"
                                                                                                      y2="12"
                                                                                                      stroke="currentColor"
                                                                                                      strokeWidth="2"
                                                                                                      strokeLinecap="round"
                                                                                                />
                                                                                          </svg>
                                                                                          <span className="text-xs font-semibold text-gray-500">
                                                                                                Unavailable
                                                                                          </span>
                                                                                    </div>
                                                                              )}

                                                                              {/* 2. --- NEW: Enabled / Disabled Badge --- */}
                                                                              {service.isEnabled ? (
                                                                                    <div className="flex items-center gap-1.5">
                                                                                          <svg
                                                                                                className="w-4 h-4 text-blue-600"
                                                                                                viewBox="0 0 24 24"
                                                                                                fill="currentColor"
                                                                                          >
                                                                                                <circle
                                                                                                      cx="12"
                                                                                                      cy="12"
                                                                                                      r="10"
                                                                                                />
                                                                                          </svg>
                                                                                          <span className="text-xs font-bold text-blue-600 tracking-wide">
                                                                                                Enabled
                                                                                          </span>
                                                                                    </div>
                                                                              ) : (
                                                                                    <div className="flex items-center gap-1.5">
                                                                                          <svg
                                                                                                className="w-4 h-4 text-red-500"
                                                                                                viewBox="0 0 24 24"
                                                                                                fill="none"
                                                                                                stroke="currentColor"
                                                                                                strokeWidth="2"
                                                                                                strokeLinecap="round"
                                                                                                strokeLinejoin="round"
                                                                                          >
                                                                                                <circle
                                                                                                      cx="12"
                                                                                                      cy="12"
                                                                                                      r="10"
                                                                                                />
                                                                                                <line
                                                                                                      x1="15"
                                                                                                      y1="9"
                                                                                                      x2="9"
                                                                                                      y2="15"
                                                                                                />
                                                                                                <line
                                                                                                      x1="9"
                                                                                                      y1="9"
                                                                                                      x2="15"
                                                                                                      y2="15"
                                                                                                />
                                                                                          </svg>
                                                                                          <span className="text-xs font-semibold text-red-600">
                                                                                                Disabled
                                                                                          </span>
                                                                                    </div>
                                                                              )}
                                                                        </div>
                                                                        {/* --- End of wrapper --- */}
                                                                  </div>
                                                                  <p className="text-sm text-gray-700 leading-snug">
                                                                        {
                                                                              service.description
                                                                        }
                                                                  </p>
                                                            </div>

                                                            {/* Info Grid */}
                                                            <div className="space-y-2.5 pb-3 border-b border-gray-200">
                                                                  <div className="grid grid-cols-2 gap-3">
                                                                        <div className="flex items-start gap-2">
                                                                              <div className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                                                                                    <Package className="w-3 h-3 text-blue-600" />
                                                                              </div>
                                                                              <div className="min-w-0 flex-1">
                                                                                    <p className="text-xs text-gray-500">
                                                                                          Business
                                                                                    </p>
                                                                                    <p className="text-sm font-medium text-gray-900 truncate">
                                                                                          {service.businessName ||
                                                                                                "N/A"}
                                                                                    </p>
                                                                              </div>
                                                                        </div>
                                                                        <div className="flex items-start gap-2">
                                                                              <div className="w-6 h-6 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
                                                                                    <ArrowUp className="w-3 h-3 text-orange-600" />
                                                                              </div>
                                                                              <div className="min-w-0 flex-1">
                                                                                    <p className="text-xs text-gray-500">
                                                                                          Updated
                                                                                          On
                                                                                    </p>
                                                                                    <p className="text-sm font-medium text-gray-900">
                                                                                          {formatDate(
                                                                                                service.updatedAt
                                                                                          )}
                                                                                    </p>
                                                                              </div>
                                                                        </div>
                                                                  </div>

                                                                  {/* Tags */}
                                                                  {service.tags &&
                                                                        service
                                                                              .tags
                                                                              .length >
                                                                              0 && (
                                                                              <div className="flex items-start gap-2">
                                                                                    <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                                                                                          <Package className="w-3 h-3 text-amber-600" />
                                                                                    </div>
                                                                                    <div className="min-w-0 flex-1">
                                                                                          <p className="text-xs text-gray-500">
                                                                                                Tags
                                                                                          </p>
                                                                                          <div className="flex flex-wrap gap-1 mt-1 max-h-14 overflow-hidden">
                                                                                                {service.tags
                                                                                                      .slice(
                                                                                                            0,
                                                                                                            6
                                                                                                      )
                                                                                                      .map(
                                                                                                            (
                                                                                                                  tag,
                                                                                                                  idx
                                                                                                            ) => (
                                                                                                                  <span
                                                                                                                        key={
                                                                                                                              idx
                                                                                                                        }
                                                                                                                        className="px-2 py-0.5 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 text-xs font-medium rounded-full border border-amber-200"
                                                                                                                  >
                                                                                                                        {
                                                                                                                              tag
                                                                                                                        }
                                                                                                                  </span>
                                                                                                            )
                                                                                                      )}
                                                                                                {service
                                                                                                      .tags
                                                                                                      .length >
                                                                                                      6 && (
                                                                                                      <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs font-medium rounded-full border border-gray-200">
                                                                                                            +
                                                                                                            {service
                                                                                                                  .tags
                                                                                                                  .length -
                                                                                                                  6}
                                                                                                      </span>
                                                                                                )}
                                                                                          </div>
                                                                                    </div>
                                                                              </div>
                                                                        )}
                                                            </div>

                                                            {/* Specifications */}
                                                            {service.specification &&
                                                                  service
                                                                        .specification
                                                                        .length >
                                                                        0 && (
                                                                        <div>
                                                                              <div className="flex items-center gap-2 mb-3">
                                                                                    <div className="w-1 h-4 bg-indigo-600 rounded-full"></div>
                                                                                    <h4 className="font-semibold text-gray-900 text-sm">
                                                                                          Specifications
                                                                                    </h4>
                                                                              </div>
                                                                              <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                                                                                    {service.specification.map(
                                                                                          (
                                                                                                spec,
                                                                                                idx
                                                                                          ) => (
                                                                                                <div
                                                                                                      key={
                                                                                                            idx
                                                                                                      }
                                                                                                      className="flex items-start gap-2 text-sm"
                                                                                                >
                                                                                                      <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full mt-1.5 flex-shrink-0"></div>
                                                                                                      <span className="text-gray-700">
                                                                                                            {
                                                                                                                  spec.key
                                                                                                            }

                                                                                                            :{" "}
                                                                                                            {
                                                                                                                  spec.value
                                                                                                            }
                                                                                                      </span>
                                                                                                </div>
                                                                                          )
                                                                                    )}
                                                                              </div>
                                                                        </div>
                                                                  )}
                                                      </div>
                                                </div>
                                          </div>
                                    </div>
                              </div>
                        </td>
                  </tr>
            );
      };

      const renderServiceList = () => {
            const isLoading = loadingBusinesses || loadingServices;

            if (isLoading) {
                  return (
                        <div className="flex items-center justify-center py-20">
                              <div className="text-center">
                                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
                                    <p className="text-gray-500 text-sm">
                                          Loading services...
                                    </p>
                              </div>
                        </div>
                  );
            }

            if (enrichedServices.length === 0 && !isLoading) {
                  return (
                        <div className="py-20 text-center">
                              <Package
                                    className="mx-auto text-gray-400 mb-3"
                                    size={48}
                              />
                              <p className="text-gray-500 mb-4">
                                    You haven't added any services yet.
                              </p>
                              <Link
                                    to="/manage/create-service"
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                                    onClick={() => {}} // dummy onClick to prevent Link refresh behavior
                              >
                                    <Plus size={18} />
                                    Add Your First Service
                              </Link>
                        </div>
                  );
            }

            if (
                  filteredServices.length === 0 &&
                  (selectedBusinessId !== "all" || searchQuery)
            ) {
                  return (
                        <div className="py-20 text-center">
                              <Package
                                    className="mx-auto text-gray-400 mb-3"
                                    size={48}
                              />
                              <p className="text-gray-500">
                                    No services found matching your filters.
                              </p>
                        </div>
                  );
            }

            // Actions menu (Edit/Delete)
            const renderActionsMenu = (service: EnrichedService) => (
                  <div
                        className="relative"
                        ref={openMenuId === service.id ? menuRef : null}
                  >
                        <button
                              onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenMenuId(
                                          openMenuId === service.id
                                                ? null
                                                : service.id
                                    );
                              }}
                              disabled={deletingServiceId === service.id}
                              className="p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors disabled:opacity-50"
                              title="Actions"
                        >
                              {deletingServiceId === service.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                    <MoreVertical className="w-4 h-4" />
                              )}
                        </button>
                        {openMenuId === service.id && (
                              <div className="absolute right-0 mt-1 w-40 bg-white rounded-md shadow-lg border border-gray-200 z-10 overflow-hidden">
                                    <Link
                                          to={`/manage/edit-service?serviceId=${service.id}`}
                                          onClick={() => setOpenMenuId(null)}
                                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                    >
                                          <Edit className="w-4 h-4" /> Edit
                                    </Link>
                                    <div className="border-t border-gray-200"></div>
                                    <button
                                          onClick={(e) => {
                                                e.stopPropagation();
                                                setOpenMenuId(null);
                                                handleDelete(service.id);
                                          }}
                                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                    >
                                          <Trash2 className="w-4 h-4" /> Delete
                                    </button>
                              </div>
                        )}
                  </div>
            );

            // This is the new data table, mirrored from ProductsManagement
            return (
                  <div className="overflow-x-auto">
                        <table className="w-full">
                              <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                          <th
                                                className="px-4 py-3 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100"
                                                onClick={() =>
                                                      handleSort("name")
                                                }
                                          >
                                                <div className="flex items-center gap-2">
                                                      Service Name
                                                      <div className="flex flex-col">
                                                            <ArrowUp
                                                                  className={`w-3 h-3 -mb-1 ${
                                                                        sortBy ===
                                                                              "name" &&
                                                                        sortOrder ===
                                                                              "asc"
                                                                              ? "text-gray-900"
                                                                              : "text-gray-300"
                                                                  }`}
                                                            />
                                                            <ArrowDown
                                                                  className={`w-3 h-3 ${
                                                                        sortBy ===
                                                                              "name" &&
                                                                        sortOrder ===
                                                                              "desc"
                                                                              ? "text-gray-900"
                                                                              : "text-gray-300"
                                                                  }`}
                                                            />
                                                      </div>
                                                </div>
                                          </th>
                                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                                                Business
                                          </th>
                                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                                                Category
                                          </th>
                                          <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">
                                                Price Range (₹)
                                          </th>
                                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                                                Availability
                                          </th>
                                          <th
                                                className="px-4 py-3 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100"
                                                onClick={() =>
                                                      handleSort("createdAt")
                                                }
                                          >
                                                <div className="flex items-center gap-2">
                                                      Added
                                                      <div className="flex flex-col">
                                                            <ArrowUp
                                                                  className={`w-3 h-3 -mb-1 ${
                                                                        sortBy ===
                                                                              "createdAt" &&
                                                                        sortOrder ===
                                                                              "asc"
                                                                              ? "text-gray-900"
                                                                              : "text-gray-300"
                                                                  }`}
                                                            />
                                                            <ArrowDown
                                                                  className={`w-3 h-3 ${
                                                                        sortBy ===
                                                                              "createdAt" &&
                                                                        sortOrder ===
                                                                              "desc"
                                                                              ? "text-gray-900"
                                                                              : "text-gray-300"
                                                                  }`}
                                                            />
                                                      </div>
                                                </div>
                                          </th>
                                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 w-20">
                                                Actions
                                          </th>
                                          <th className="px-4 py-3 w-16"></th>
                                    </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-200">
                                    {filteredServices.map((service) => (
                                          <Fragment key={service.id}>
                                                {/* Main Row */}
                                                <tr className="hover:bg-gray-50 transition-colors">
                                                      <td className="px-4 py-3">
                                                            <div className="flex items-center gap-3">
                                                                  <span className="font-medium text-sm text-gray-900">
                                                                        {
                                                                              service.name
                                                                        }
                                                                  </span>
                                                            </div>
                                                      </td>
                                                      <td className="px-4 py-3 text-sm text-gray-600">
                                                            {
                                                                  service.businessName
                                                            }
                                                      </td>
                                                      <td className="px-4 py-3">
                                                            <div className="flex flex-wrap gap-1">
                                                                  {service.categories
                                                                        ?.slice(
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
                                                                                          className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded"
                                                                                    >
                                                                                          {getBusinessCategoryLabel(
                                                                                                cat
                                                                                          )}
                                                                                    </span>
                                                                              )
                                                                        )}
                                                                  {service.categories &&
                                                                        service
                                                                              .categories
                                                                              .length >
                                                                              2 && (
                                                                              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                                                                                    +
                                                                                    {service
                                                                                          .categories
                                                                                          .length -
                                                                                          2}
                                                                              </span>
                                                                        )}
                                                            </div>
                                                      </td>
                                                      <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                                            {formatPrice(
                                                                  service.priceRange
                                                            )}
                                                      </td>
                                                      <td className="px-4 py-3">
                                                            {service.isAvailable ? (
                                                                  <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                                                                        Available
                                                                  </span>
                                                            ) : (
                                                                  <span className="px-2.5 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">
                                                                        Unavailable
                                                                  </span>
                                                            )}
                                                      </td>
                                                      <td className="px-4 py-3 text-sm text-gray-600">
                                                            {formatDate(
                                                                  service.createdAt
                                                            )}
                                                      </td>
                                                      <td className="px-4 py-3">
                                                            {renderActionsMenu(
                                                                  service
                                                            )}
                                                      </td>
                                                      <td className="px-4 py-3 text-center">
                                                            <button
                                                                  onClick={(
                                                                        e
                                                                  ) => {
                                                                        e.stopPropagation();
                                                                        toggleRow(
                                                                              service.id
                                                                        );
                                                                  }}
                                                                  className="inline-flex items-center justify-center p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-all border border-blue-200"
                                                                  title="Toggle details"
                                                                  aria-label="Toggle details"
                                                            >
                                                                  <ChevronRight
                                                                        className={`w-5 h-5 transition-transform duration-300 ${
                                                                              expandedRow ===
                                                                              service.id
                                                                                    ? "rotate-90"
                                                                                    : ""
                                                                        }`}
                                                                  />
                                                            </button>
                                                      </td>
                                                </tr>

                                                {/* Expanded Details Row */}
                                                {expandedRow === service.id &&
                                                      renderAccordionDetails(
                                                            service
                                                      )}
                                          </Fragment>
                                    ))}
                              </tbody>
                        </table>
                  </div>
            );
      };

      return (
            <>
                  <style>{accordionStyles}</style>
                  <div className="space-y-6">
                        <div className="flex items-center justify-between">
                              <h1 className="text-2xl font-bold text-gray-900">
                                    My Services
                              </h1>
                        </div>

                        {/* Filters (User-facing version) */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4 md:space-y-0 md:flex md:items-center md:justify-between gap-4">
                              <div className="flex-1 flex flex-col md:flex-row gap-4">
                                    <div className="relative flex-shrink-0 w-full md:w-60">
                                          {/* Custom Select Filter Wrapper */}
                                          <div
                                                className={`
                                                relative w-full
                                                ${
                                                      loadingBusinesses ||
                                                      userBusinesses.length ===
                                                            0
                                                            ? "bg-gray-100 rounded-lg border border-gray-300 pointer-events-none text-gray-500"
                                                            : ""
                                                }
                                            `}
                                          >
                                                <CustomSelectDropdown
                                                      options={[
                                                            {
                                                                  id: "all",
                                                                  name: "All My Businesses",
                                                            },
                                                            ...businessOptions,
                                                      ]}
                                                      // Pass the ID ('all' or business.id) as the value
                                                      value={
                                                            selectedBusinessName
                                                      }
                                                      // On select, update the filter state with the ID
                                                      onSelect={(option) => {
                                                            setSelectedBusinessId(
                                                                  option.id
                                                            );
                                                      }}
                                                      // On change (only triggered by internal logic when using onSelect)
                                                      onChange={(name) => {
                                                            // We must derive the ID from the name to update the state if the name changes
                                                            const selectedOption =
                                                                  businessOptions.find(
                                                                        (opt) =>
                                                                              opt.name ===
                                                                              name
                                                                  );
                                                            if (
                                                                  name ===
                                                                  "All My Businesses"
                                                            ) {
                                                                  setSelectedBusinessId(
                                                                        "all"
                                                                  );
                                                            } else if (
                                                                  selectedOption
                                                            ) {
                                                                  setSelectedBusinessId(
                                                                        selectedOption.id
                                                                  );
                                                            }
                                                      }}
                                                      placeholder="All My Businesses"
                                                      className={`
                                                            ${
                                                                  loadingBusinesses ||
                                                                  userBusinesses.length ===
                                                                        0
                                                                        ? "opacity-50"
                                                                        : ""
                                                            }
                                                            w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg text-sm
                                                      `}
                                                />
                                          </div>
                                          {/* End Custom Select Filter Wrapper */}
                                    </div>

                                    <div className="relative flex-1">
                                          <Search
                                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                                size={20}
                                          />
                                          <input
                                                type="text"
                                                placeholder="Search by service, category, business..."
                                                value={searchQuery}
                                                onChange={(e) =>
                                                      setSearchQuery(
                                                            e.target.value
                                                      )
                                                }
                                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                          />
                                    </div>
                              </div>
                              <div className="flex-shrink-0 flex flex-col items-center md:items-end justify-center h-full">
                                    {/* Check if we are done loading AND there are no verified businesses */}
                                    {userBusinesses.length === 0 &&
                                    !loadingBusinesses ? (
                                          // Option 1: Show only the warning text block
                                          <div className="px-3 py-2 text-xs text-yellow-800 bg-yellow-100 border border-yellow-400 rounded-lg text-center md:text-right w-full md:w-auto font-medium shadow-sm">
                                                No verified business found to
                                                create services.
                                          </div>
                                    ) : (
                                          // Option 2: Show the functional Link button
                                          <Link
                                                to="/manage/create-service"
                                                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                                          >
                                                <Plus size={18} />
                                                Create Service
                                          </Link>
                                    )}
                              </div>
                        </div>

                        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                              {renderServiceList()}
                        </div>
                  </div>
            </>
      );
};

export default ManageServices;
