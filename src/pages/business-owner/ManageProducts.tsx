import { useAuth } from "@hooks/useAuth";
import { Link } from "react-router-dom";
import {
      Package,
      Search,
      Plus,
      Edit,
      Trash2,
      MoreVertical,
      ArrowUp, // Added
      ArrowDown, // Added
      ChevronRight, // Added
      Loader2, // Added
      ChevronLeft, // Added
      Star, // Added
      StarHalf, // Added
} from "lucide-react";
import { getBusinessesByOwnerId } from "@services/firebase/business";
import {
      getProductsByUserId,
      deleteProduct,
} from "@services/firebase/products";
import { Business } from "@/types/business";
import { Product } from "@/types/product";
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

// Add keyframe animation styles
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
interface ImageCarouselProps {
      images: string[];
      alt: string;
}

const ProductImageCarousel: React.FC<ImageCarouselProps> = ({
      images,
      alt,
}) => {
      const [currentIndex, setCurrentIndex] = useState(0);

      const displayImages = images ? images.slice(0, 5) : [];
      const totalImages = displayImages.length;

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

                  {totalImages > 1 && (
                        <button
                              onClick={prevImage}
                              className="absolute top-1/2 left-2 transform -translate-y-1/2 bg-black bg-opacity-40 text-white rounded-full p-1 hover:bg-opacity-60 transition-all z-10"
                              aria-label="Previous image"
                        >
                              <ChevronLeft className="w-5 h-5" />
                        </button>
                  )}

                  {totalImages > 1 && (
                        <button
                              onClick={nextImage}
                              className="absolute top-1/2 right-2 transform -translate-y-1/2 bg-black bg-opacity-40 text-white rounded-full p-1 hover:bg-opacity-60 transition-all z-10"
                              aria-label="Next image"
                        >
                              <ChevronRight className="w-5 h-5" />
                        </button>
                  )}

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

// --- UPDATED STAR RATING COMPONENT ---
interface StarRatingDisplayProps {
      rating: number;
      reviewCount: number;
}

const StarRatingDisplay: React.FC<StarRatingDisplayProps> = ({
      rating,
      reviewCount,
}) => {
      const totalStars = 5;
      const roundedRating = Math.round(rating * 2) / 2;

      return (
            <div className="flex flex-col items-center">
                  <div className="flex items-center gap-0.5">
                        {[...Array(totalStars)].map((_, index) => {
                              const starValue = index + 1;
                              if (roundedRating >= starValue) {
                                    return (
                                          <Star
                                                key={index}
                                                className="w-5 h-5 text-yellow-400"
                                                fill="currentColor"
                                          />
                                    );
                              }
                              if (roundedRating >= starValue - 0.5) {
                                    return (
                                          <StarHalf
                                                key={index}
                                                className="w-5 h-5 text-yellow-400"
                                                fill="currentColor"
                                          />
                                    );
                              }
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
                        {rating.toFixed(1)} avg. from {reviewCount}{" "}
                        {reviewCount === 1 ? "rating" : "ratings"}
                  </p>
            </div>
      );
};
// --- END STAR RATING COMPONENT ---

// Define an "enriched" product type that includes the businessName
type EnrichedProduct = Product & {
      businessName?: string;
};

const ManageProducts = () => {
      const { user } = useAuth();
      const [userBusinesses, setUserBusinesses] = useState<Business[]>([]);
      const [allProducts, setAllProducts] = useState<Product[]>([]);
      const [enrichedProducts, setEnrichedProducts] = useState<
            EnrichedProduct[]
      >([]);
      const [filteredProducts, setFilteredProducts] = useState<
            EnrichedProduct[]
      >([]);

      const [selectedBusinessId, setSelectedBusinessId] =
            useState<string>("all");
      const [searchQuery, setSearchQuery] = useState("");

      const [loadingBusinesses, setLoadingBusinesses] = useState(true);
      const [loadingProducts, setLoadingProducts] = useState(true);
      const [deletingProductId, setDeletingProductId] = useState<string | null>(
            null
      );

      const [openMenuId, setOpenMenuId] = useState<string | null>(null);
      const [expandedRow, setExpandedRow] = useState<string | null>(null); // New state
      const [sortBy, setSortBy] = useState<"name" | "createdAt">("createdAt"); // New state
      const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc"); // New state
      const menuRef = useRef<HTMLDivElement | null>(null);

      // --- HELPER FUNCTIONS ---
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
      // --- END HELPER FUNCTIONS ---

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
                  setLoadingProducts(false);
                  return;
            }
            const fetchProducts = async () => {
                  setLoadingProducts(true);
                  try {
                        const products = await getProductsByUserId(user.uid);
                        setAllProducts(products);
                  } catch (error) {
                        console.error("Error fetching user products:", error);
                        toast.error("Failed to load your products.");
                  } finally {
                        setLoadingProducts(false);
                  }
            };
            fetchProducts();
      }, [user]);

      useEffect(() => {
            if (loadingBusinesses || loadingProducts) {
                  return;
            }
            const businessMap = new Map<string, string>(
                  userBusinesses.map((b) => [b.id, b.businessName])
            );
            const enriched = allProducts.map((product) => ({
                  ...product,
                  businessName:
                        businessMap.get(product.businessId) ||
                        "Unknown Business",
            }));
            setEnrichedProducts(enriched);
      }, [allProducts, userBusinesses, loadingBusinesses, loadingProducts]);

      // --- Filtering & Sorting Logic ---
      useEffect(() => {
            let productsToFilter = [...enrichedProducts];
            const query = searchQuery.toLowerCase();

            if (selectedBusinessId !== "all") {
                  productsToFilter = productsToFilter.filter(
                        (p) => p.businessId === selectedBusinessId
                  );
            }

            if (query) {
                  productsToFilter = productsToFilter.filter((product) => {
                        const categoriesMatch = (product.categories || []).some(
                              (category) =>
                                    getBusinessCategoryLabel(
                                          category as BusinessCategory
                                    )
                                          .toLowerCase()
                                          .includes(query)
                        );
                        return (
                              product.name.toLowerCase().includes(query) ||
                              categoriesMatch ||
                              (product.businessName || "")
                                    .toLowerCase()
                                    .includes(query)
                        );
                  });
            }

            productsToFilter.sort((a, b) => {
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

            setFilteredProducts(productsToFilter);
      }, [
            enrichedProducts,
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
      const handleDelete = async (productId: string) => {
            if (!user?.uid) return;
            if (
                  !window.confirm(
                        "Are you sure you want to delete this product? This cannot be undone."
                  )
            ) {
                  setOpenMenuId(null);
                  return;
            }

            setDeletingProductId(productId);
            setOpenMenuId(null);
            try {
                  await deleteProduct(productId, user.uid);
                  toast.success("Product deleted successfully!");
                  setAllProducts((prev) =>
                        prev.filter((p) => p.id !== productId)
                  );
                  setEnrichedProducts((prev) =>
                        prev.filter((p) => p.id !== productId)
                  );
            } catch (error: any) {
                  console.error("Error deleting product:", error);
                  toast.error(`Failed to delete product: ${error.message}`);
            } finally {
                  setDeletingProductId(null);
            }
      };

      // --- Sort Handler ---
      const handleSort = (column: "name" | "createdAt") => {
            if (sortBy === column) {
                  setSortOrder(sortOrder === "asc" ? "desc" : "asc");
            } else {
                  setSortBy(column);
                  setSortOrder("desc");
            }
      };

      // --- Toggle Row Handler ---
      const toggleRow = (productId: string) => {
            setExpandedRow(expandedRow === productId ? null : productId);
      };

      // --- Render Functions ---
      const renderAccordionDetails = (product: EnrichedProduct) => {
            return (
                  <tr className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50">
                        <td colSpan={8} className="px-0 py-0">
                              <div className="overflow-hidden">
                                    <div className="p-4 animate-fade-in">
                                          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
                                                <div className="flex flex-col md:flex-row">
                                                      {/* Left Sidebar - Images & Status */}
                                                      <div className="md:w-64 bg-gradient-to-br from-gray-50 to-gray-100 p-5 border-r border-gray-200">
                                                            <ProductImageCarousel
                                                                  images={
                                                                        product.images
                                                                  }
                                                                  alt={
                                                                        product.name
                                                                  }
                                                            />
                                                            <div className="mt-4 space-y-3">
                                                                  <div className="bg-white rounded-lg p-3 shadow-sm">
                                                                        <StarRatingDisplay
                                                                              rating={
                                                                                    product
                                                                                          .customerRating
                                                                                          ?.average ||
                                                                                    0
                                                                              }
                                                                              reviewCount={
                                                                                    product
                                                                                          .customerRating
                                                                                          .ratings
                                                                                          ?.length ||
                                                                                    0
                                                                              }
                                                                        />
                                                                  </div>
                                                                  <div className="bg-white rounded-lg p-3 shadow-sm">
                                                                        <div className="flex items-center justify-between">
                                                                              <span className="text-xs text-gray-600">
                                                                                    Inquiries
                                                                              </span>
                                                                              <span className="text-lg font-bold text-indigo-600">
                                                                                    {product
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
                                                                        <div className="flex items-center gap-4 flex-shrink-0">
                                                                              {product.isAvailable ? (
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

                                                                              {product.isEnabled ? (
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
                                                                  </div>
                                                                  <p className="text-sm text-gray-700 leading-snug">
                                                                        {
                                                                              product.description
                                                                        }
                                                                  </p>
                                                            </div>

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
                                                                                          {product.businessName ||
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
                                                                                                product.updatedAt
                                                                                          )}
                                                                                    </p>
                                                                              </div>
                                                                        </div>
                                                                  </div>

                                                                  {product.tags &&
                                                                        product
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
                                                                                                {product.tags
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
                                                                                                {product
                                                                                                      .tags
                                                                                                      .length >
                                                                                                      6 && (
                                                                                                      <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                                                                                                            +
                                                                                                            {product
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

                                                            {product.specification &&
                                                                  product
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
                                                                                    {product.specification.map(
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

      // --- NEW TABLE RENDER FUNCTION ---
      const renderProductList = () => {
            const isLoading = loadingBusinesses || loadingProducts;

            if (isLoading) {
                  return (
                        <div className="flex items-center justify-center py-20">
                              <div className="text-center">
                                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
                                    <p className="text-gray-500 text-sm">
                                          Loading products...
                                    </p>
                              </div>
                        </div>
                  );
            }

            if (enrichedProducts.length === 0 && !isLoading) {
                  return (
                        <div className="py-20 text-center">
                              <Package
                                    className="mx-auto text-gray-400 mb-3"
                                    size={48}
                              />
                              <p className="text-gray-500 mb-4">
                                    You haven't added any products yet.
                              </p>
                              <Link
                                    to="/manage/create-product"
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                                    onClick={() => {}} // dummy onClick to prevent Link refresh behavior
                              >
                                    <Plus size={18} />
                                    Add Your First Product
                              </Link>
                        </div>
                  );
            }

            if (
                  filteredProducts.length === 0 &&
                  (selectedBusinessId !== "all" || searchQuery)
            ) {
                  return (
                        <div className="py-20 text-center">
                              <Package
                                    className="mx-auto text-gray-400 mb-3"
                                    size={48}
                              />
                              <p className="text-gray-500">
                                    No products found matching your filters.
                              </p>
                        </div>
                  );
            }

            // Actions menu (Edit/Delete)
            const renderActionsMenu = (product: EnrichedProduct) => (
                  <div
                        className="relative"
                        ref={openMenuId === product.id ? menuRef : null}
                  >
                        <button
                              onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenMenuId(
                                          openMenuId === product.id
                                                ? null
                                                : product.id
                                    );
                              }}
                              disabled={deletingProductId === product.id}
                              className="p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors disabled:opacity-50"
                              title="Actions"
                        >
                              {deletingProductId === product.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                    <MoreVertical className="w-4 h-4" />
                              )}
                        </button>
                        {openMenuId === product.id && (
                              <div className="absolute right-0 mt-1 w-40 bg-white rounded-md shadow-lg border border-gray-200 z-10 overflow-hidden">
                                    <Link
                                          to={`/manage/edit-product?productId=${product.id}`}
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
                                                handleDelete(product.id);
                                          }}
                                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                    >
                                          <Trash2 className="w-4 h-4" /> Delete
                                    </button>
                              </div>
                        )}
                  </div>
            );

            // This is the new data table
            return (
                  <div className="overflow-x-auto">
                        <table className="w-full min-h-4">
                              <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                          <th
                                                className="px-4 py-3 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100"
                                                onClick={() =>
                                                      handleSort("name")
                                                }
                                          >
                                                <div className="flex items-center gap-2">
                                                      Product Name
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
                                    {filteredProducts.map((product) => (
                                          <Fragment key={product.id}>
                                                {/* Main Row */}
                                                <tr className="hover:bg-gray-50 transition-colors">
                                                      <td className="px-4 py-3">
                                                            <div className="flex items-center gap-3">
                                                                  <span className="font-medium text-sm text-gray-900">
                                                                        {
                                                                              product.name
                                                                        }
                                                                  </span>
                                                            </div>
                                                      </td>
                                                      <td className="px-4 py-3 text-sm text-gray-600">
                                                            {
                                                                  product.businessName
                                                            }
                                                      </td>
                                                      <td className="px-4 py-3">
                                                            <div className="flex flex-wrap gap-1">
                                                                  {product.categories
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
                                                                  {product.categories &&
                                                                        product
                                                                              .categories
                                                                              .length >
                                                                              2 && (
                                                                              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                                                                                    +
                                                                                    {product
                                                                                          .categories
                                                                                          .length -
                                                                                          2}
                                                                              </span>
                                                                        )}
                                                            </div>
                                                      </td>
                                                      <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                                            {formatPrice(
                                                                  product.priceRange
                                                            )}
                                                      </td>
                                                      <td className="px-4 py-3">
                                                            {product.isAvailable ? (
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
                                                                  product.createdAt
                                                            )}
                                                      </td>
                                                      <td className="px-4 py-3">
                                                            {renderActionsMenu(
                                                                  product
                                                            )}
                                                      </td>
                                                      <td className="px-4 py-3 text-center">
                                                            <button
                                                                  onClick={(
                                                                        e
                                                                  ) => {
                                                                        e.stopPropagation();
                                                                        toggleRow(
                                                                              product.id
                                                                        );
                                                                  }}
                                                                  className="inline-flex items-center justify-center p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-all border border-blue-200"
                                                                  title="Toggle details"
                                                                  aria-label="Toggle details"
                                                            >
                                                                  <ChevronRight
                                                                        className={`w-5 h-5 transition-transform duration-300 ${
                                                                              expandedRow ===
                                                                              product.id
                                                                                    ? "rotate-90"
                                                                                    : ""
                                                                        }`}
                                                                  />
                                                            </button>
                                                      </td>
                                                </tr>

                                                {/* Expanded Details Row */}
                                                {expandedRow === product.id &&
                                                      renderAccordionDetails(
                                                            product
                                                      )}
                                          </Fragment>
                                    ))}
                              </tbody>
                        </table>
                  </div>
            );
      };

      // --- Main Render (Filters now use CustomSelectDropdown for filtering) ---
      return (
            <>
                  <style>{accordionStyles}</style>
                  <div className="space-y-6">
                        <div className="flex items-center justify-between">
                              <h1 className="text-2xl font-bold text-gray-900">
                                    My Products
                              </h1>
                        </div>

                        {/* Filters */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4 md:space-y-0 md:flex md:items-center md:justify-between gap-4">
                              <div className="flex-1 flex flex-col md:flex-row gap-4">
                                    <div className="relative flex-shrink-0 w-full md:w-60">
                                          {/* Custom Select Filter Wrapper */}
                                          <div
                                                className={`
                                                relative 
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
                                                      // The value needs to represent the ID ('all' or actual ID) for filtering
                                                      // but the component needs the NAME for display. We use a helper function to bridge this.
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
                                                placeholder="Search by product, category, business..."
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
                                          // Option 1: Show only the warning text block, styled clearly
                                          <div className="px-3 py-2 text-xs text-yellow-800 bg-yellow-100 border border-yellow-400 rounded-lg text-center md:text-right w-full md:w-auto font-medium shadow-sm">
                                                No verified business found to
                                                create products.
                                          </div>
                                    ) : (
                                          // Option 2: Show the functional Link button
                                          <Link
                                                to="/manage/create-product"
                                                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                                          >
                                                <Plus size={18} />
                                                Create Product
                                          </Link>
                                    )}
                              </div>
                        </div>

                        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                              {renderProductList()}
                        </div>
                  </div>
            </>
      );
};

export default ManageProducts;
