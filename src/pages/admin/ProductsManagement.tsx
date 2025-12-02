import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Package,
  Trash2,
  Search,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  MoreVertical,
  ChevronRight,
  Loader2,
  ChevronLeft,
} from "lucide-react";
import {
  getAdminProducts,
  getProductsAnalytics,
  adminDeleteProduct,
  adminToggleProductStatus,
  AdminProductsQueryOptions,
  PaginatedProductsResult,
} from "@services/firebase/products";
import { getAllBusinesses } from "@services/firebase/business";
import { Business } from "@/types/business";
import toast from "react-hot-toast";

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

const ProductsManagement = () => {
  const [searchParams] = useSearchParams();
  const businessIdFromUrl = searchParams.get("business");

  const [analytics, setAnalytics] = useState({
    totalProducts: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    categoriesCount: 0,
    totalInquiries: 0,
    totalViews: 0,
    allCategories: [] as string[],
  });
  const [productsData, setProductsData] = useState<PaginatedProductsResult>({
    products: [],
    total: 0,
    page: 1,
    pageSize: 25,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState<{
    [key: string]: number;
  }>({});
  const [businesses, setBusinesses] = useState<Business[]>([]);

  // Filters and search
  const [searchTerm, setSearchTerm] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [selectedBusiness, setSelectedBusiness] = useState<string>(
    businessIdFromUrl || ""
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<boolean | undefined>(
    undefined
  );
  const [sortBy, setSortBy] = useState<
    "name" | "price" | "createdAt" | "updatedAt"
  >("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<"top" | "bottom">("bottom");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
    fetchBusinesses();
  }, []);

  // Debounce search input
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setSearchTerm(searchInput);
      setCurrentPage(1);
    }, 400);

    return () => clearTimeout(debounceTimer);
  }, [searchInput]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedBusiness,
    selectedCategory,
    selectedStatus,
    searchTerm,
    itemsPerPage,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [
    currentPage,
    sortBy,
    sortOrder,
    selectedBusiness,
    selectedCategory,
    selectedStatus,
    searchTerm,
    itemsPerPage,
  ]);

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      // Only close if clicking outside menu buttons and menu containers
      if (
        !target.closest(".action-menu") &&
        !target.closest(".action-menu-button")
      ) {
        setOpenMenu(null);
      }
    };

    if (openMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [openMenu]);

  const fetchAnalytics = async () => {
    try {
      const data = await getProductsAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      toast.error("Failed to load analytics");
    }
  };

  const fetchBusinesses = async () => {
    try {
      const data = await getAllBusinesses();
      // Filter businesses that have at least one product
      const businessesWithProducts = data.filter(
        (business) => (business.analytics?.totalProducts || 0) > 0
      );
      setBusinesses(businessesWithProducts);
    } catch (error) {
      console.error("Error fetching businesses:", error);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const options: AdminProductsQueryOptions = {
        page: currentPage,
        pageSize: itemsPerPage,
        sortBy,
        sortOrder,
        ...(selectedBusiness && { businessId: selectedBusiness }),
        ...(selectedCategory && { category: selectedCategory }),
        ...(selectedStatus !== undefined && { isEnabled: selectedStatus }),
        ...(searchTerm && { searchTerm }),
      };

      const data = await getAdminProducts(options);
      setProductsData(data);
    } catch (error) {
      console.error("Error fetching products:", error);
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (productId: string, productName: string) => {
    if (
      !confirm(
        `Are you sure you want to delete "${productName}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    setDeletingId(productId);
    try {
      await adminDeleteProduct(productId);
      toast.success("Product deleted successfully");
      fetchProducts();
      fetchAnalytics();
    } catch (error) {
      console.error("Error deleting product:", error);
      toast.error("Failed to delete product");
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleStatus = async (
    productId: string,
    productName: string,
    currentStatus: boolean
  ) => {
    const action = currentStatus ? "disable" : "enable";
    if (!confirm(`Are you sure you want to ${action} "${productName}"?`)) {
      return;
    }

    setDeletingId(productId);
    try {
      await adminToggleProductStatus(productId, !currentStatus);
      toast.success(`Product ${action}d successfully`);
      fetchProducts();
      fetchAnalytics();
    } catch (error) {
      console.error(`Error ${action}ing product:`, error);
      toast.error(`Failed to ${action} product`);
    } finally {
      setDeletingId(null);
    }
  };

  const toggleRow = (productId: string) => {
    setExpandedRow(expandedRow === productId ? null : productId);
  };

  const handleSort = (column: "name" | "createdAt") => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("desc");
    }
  };

  const handleMenuToggle = (
    productId: string,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (openMenu === productId) {
      setOpenMenu(null);
      return;
    }

    // Calculate available space above and below
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const menuHeight = 150;

    // Open upward if more space above, otherwise open downward
    if (spaceAbove > spaceBelow && spaceAbove >= menuHeight) {
      setMenuPosition("top");
    } else {
      setMenuPosition("bottom");
    }

    setOpenMenu(productId);
  };

  const formatPrice = (
    priceRange: { min: number; max?: number } | undefined
  ) => {
    if (!priceRange) return "N/A";
    if (!priceRange.max || priceRange.min === priceRange.max) {
      return `${priceRange.min.toLocaleString()}`;
    }
    return `${priceRange.min.toLocaleString()} - ${priceRange.max.toLocaleString()}`;
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "N/A";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Use all categories from analytics
  const categories = analytics.allCategories;

  return (
    <>
      <style>{accordionStyles}</style>
      <div className="space-y-4">
        {/* Header with Metrics */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">
            Products Management
          </h1>

          {/* Metrics - Match Users Page Styling */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
              <div className="flex items-center gap-2 mb-1">
                <Package className="w-4 h-4 text-blue-600" />
                <p className="text-xs text-gray-600">Total Products</p>
              </div>
              <p className="text-3xl font-bold text-gray-900">
                {analytics.totalProducts}
              </p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
              <div className="flex items-center gap-2 mb-1">
                <Eye className="w-4 h-4 text-green-600" />
                <p className="text-xs text-gray-600">Active</p>
              </div>
              <p className="text-3xl font-bold text-green-600">
                {analytics.activeProducts}
              </p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
              <div className="flex items-center gap-2 mb-1">
                <Package className="w-4 h-4 text-purple-600" />
                <p className="text-xs text-gray-600">Categories</p>
              </div>
              <p className="text-3xl font-bold text-purple-600">
                {analytics.categoriesCount}
              </p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
              <div className="flex items-center gap-2 mb-1">
                <Eye className="w-4 h-4 text-orange-600" />
                <p className="text-xs text-gray-600">Total Views</p>
              </div>
              <p className="text-3xl font-bold text-orange-600">
                {analytics.totalViews || 0}
              </p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
              <div className="flex items-center gap-2 mb-1">
                <ChevronRight className="w-4 h-4 text-indigo-600" />
                <p className="text-xs text-gray-600">Total Inquiries</p>
              </div>
              <p className="text-3xl font-bold text-indigo-600">
                {analytics.totalInquiries}
              </p>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex gap-3">
            {/* Business Filter */}
            <div className="relative min-w-[200px]">
              <select
                value={selectedBusiness}
                onChange={(e) => {
                  setSelectedBusiness(e.target.value);
                  setCurrentPage(1);
                }}
                className="appearance-none w-full px-3 py-2 pr-8 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white cursor-pointer"
              >
                <option value="">All Businesses</option>
                {businesses.map((business) => (
                  <option key={business.id} value={business.id}>
                    {business.businessName}
                  </option>
                ))}
              </select>
              <ChevronRight className="absolute right-2 top-1/2 transform -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            {/* Search */}
            <div className="relative w-80">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                }}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* Category Filter */}
            <div className="relative">
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="appearance-none px-3 py-2 pr-8 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white cursor-pointer"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <ChevronRight className="absolute right-2 top-1/2 transform -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            {/* Status Filter */}
            <div className="relative">
              <select
                value={
                  selectedStatus === undefined ? "all" : String(selectedStatus)
                }
                onChange={(e) => {
                  const value = e.target.value;
                  setSelectedStatus(
                    value === "all" ? undefined : value === "true"
                  );
                  setCurrentPage(1);
                }}
                className="appearance-none px-3 py-2 pr-8 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white cursor-pointer"
              >
                <option value="all">All Status</option>
                <option value="true">Enabled</option>
                <option value="false">Disabled</option>
              </select>
              <ChevronRight className="absolute right-2 top-1/2 transform -translate-y-1/2 rotate-90 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-lg border border-gray-200">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
              <p className="text-gray-500 text-sm">Loading products...</p>
            </div>
          ) : productsData.products.length === 0 ? (
            <div className="text-center py-8">
              <Package className="w-10 h-10 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No products found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort("name")}
                    >
                      <div className="flex items-center gap-2">
                        Product Name
                        <div className="flex flex-col">
                          <ArrowUp
                            className={`w-3 h-3 -mb-1 ${
                              sortBy === "name" && sortOrder === "asc"
                                ? "text-gray-900"
                                : "text-gray-300"
                            }`}
                          />
                          <ArrowDown
                            className={`w-3 h-3 ${
                              sortBy === "name" && sortOrder === "desc"
                                ? "text-gray-900"
                                : "text-gray-300"
                            }`}
                          />
                        </div>
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[18%]">
                      Category
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-[16%]">
                      Price Range (₹)
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 w-[15%]"
                      onClick={() => handleSort("createdAt")}
                    >
                      <div className="flex items-center gap-2">
                        Created
                        <div className="flex flex-col">
                          <ArrowUp
                            className={`w-3 h-3 -mb-1 ${
                              sortBy === "createdAt" && sortOrder === "asc"
                                ? "text-gray-900"
                                : "text-gray-300"
                            }`}
                          />
                          <ArrowDown
                            className={`w-3 h-3 ${
                              sortBy === "createdAt" && sortOrder === "desc"
                                ? "text-gray-900"
                                : "text-gray-300"
                            }`}
                          />
                        </div>
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[12%]">
                      Actions
                    </th>
                    <th className="px-6 py-3 w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {productsData.products.map((product) => (
                    <>
                      {/* Main Row */}
                      <tr
                        key={product.id}
                        className={`hover:bg-gray-50 transition-colors ${
                          !product.isEnabled ? "bg-gray-100" : ""
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleRow(product.id);
                              }}
                              className="font-medium text-sm text-gray-900 hover:text-blue-600 transition-colors text-left leading-[1.4]"
                            >
                              {product.name}
                            </button>
                            {!product.isEnabled && (
                              <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-xs font-medium rounded-full border border-gray-300">
                                Disabled
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {product.categories?.slice(0, 2).map((cat) => (
                              <span
                                key={cat}
                                className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded"
                              >
                                {cat}
                              </span>
                            ))}
                            {product.categories &&
                              product.categories.length > 2 && (
                                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                                  +{product.categories.length - 2}
                                </span>
                              )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700 text-right">
                          {formatPrice(product.priceRange)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {formatDate(product.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMenuToggle(product.id, e);
                              }}
                              disabled={deletingId === product.id}
                              className="action-menu-button p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors disabled:opacity-50"
                              title="Actions"
                            >
                              {deletingId === product.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <MoreVertical className="w-4 h-4" />
                              )}
                            </button>
                            {openMenu === product.id && (
                              <div
                                className={`action-menu absolute right-0 w-40 bg-white rounded-md shadow-lg border border-gray-200 z-[999] ${
                                  menuPosition === "top"
                                    ? "bottom-full mb-1"
                                    : "top-full mt-1"
                                }`}
                              >
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenMenu(null);
                                    handleToggleStatus(
                                      product.id,
                                      product.name,
                                      product.isEnabled
                                    );
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
                                >
                                  {product.isEnabled ? (
                                    <>
                                      <EyeOff className="w-4 h-4 text-orange-600" />
                                      <span className="text-orange-600">
                                        Disable
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-4 h-4 text-green-600" />
                                      <span className="text-green-600">
                                        Enable
                                      </span>
                                    </>
                                  )}
                                </button>
                                <div className="border-t border-gray-200"></div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenMenu(null);
                                    handleDelete(product.id, product.name);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleRow(product.id);
                            }}
                            className="inline-flex items-center justify-center w-8 h-8 text-blue-600 hover:bg-blue-50 rounded-full transition-all border-2 border-blue-300"
                            title="Toggle details"
                            aria-label="Toggle details"
                          >
                            <ChevronRight
                              className={`w-5 h-5 transition-transform duration-300 ${
                                expandedRow === product.id ? "rotate-90" : ""
                              }`}
                              strokeWidth={2.5}
                            />
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Details Row - Elegant Modal-like Design */}
                      {expandedRow === product.id && (
                        <tr className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50">
                          <td colSpan={7} className="px-0 py-0">
                            <div className="overflow-hidden">
                              <div className="p-4 animate-fade-in">
                                <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
                                  <div className="flex flex-col md:flex-row">
                                    {/* Left Sidebar - Images & Status */}
                                    <div className="md:w-64 bg-gradient-to-br from-gray-50 to-gray-100 p-5 border-r border-gray-200">
                                      {/* Image Carousel */}
                                      {product.images &&
                                      product.images.length > 0 ? (
                                        <div className="relative group">
                                          <img
                                            src={
                                              product.images[
                                                currentImageIndex[product.id] ||
                                                  0
                                              ]
                                            }
                                            alt={product.name}
                                            className="w-full h-52 object-cover rounded-lg shadow-md"
                                          />

                                          {/* Navigation Arrows - Only show if more than 1 image */}
                                          {product.images.length > 1 && (
                                            <>
                                              {/* Previous Button */}
                                              <button
                                                onClick={() => {
                                                  const currentIndex =
                                                    currentImageIndex[
                                                      product.id
                                                    ] || 0;
                                                  const newIndex =
                                                    currentIndex === 0
                                                      ? product.images.length -
                                                        1
                                                      : currentIndex - 1;
                                                  setCurrentImageIndex(
                                                    (prev) => ({
                                                      ...prev,
                                                      [product.id]: newIndex,
                                                    })
                                                  );
                                                }}
                                                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-white rounded-full shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                              >
                                                <ChevronLeft className="w-5 h-5 text-gray-700" />
                                              </button>

                                              {/* Next Button */}
                                              <button
                                                onClick={() => {
                                                  const currentIndex =
                                                    currentImageIndex[
                                                      product.id
                                                    ] || 0;
                                                  const newIndex =
                                                    currentIndex ===
                                                    product.images.length - 1
                                                      ? 0
                                                      : currentIndex + 1;
                                                  setCurrentImageIndex(
                                                    (prev) => ({
                                                      ...prev,
                                                      [product.id]: newIndex,
                                                    })
                                                  );
                                                }}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-white rounded-full shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                              >
                                                <ChevronRight className="w-5 h-5 text-gray-700" />
                                              </button>

                                              {/* Dots Indicator */}
                                              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                                                {product.images.map(
                                                  (_, idx) => (
                                                    <button
                                                      key={idx}
                                                      onClick={() => {
                                                        setCurrentImageIndex(
                                                          (prev) => ({
                                                            ...prev,
                                                            [product.id]: idx,
                                                          })
                                                        );
                                                      }}
                                                      className={`rounded-full transition-all ${
                                                        (currentImageIndex[
                                                          product.id
                                                        ] || 0) === idx
                                                          ? "w-6 h-2 bg-white"
                                                          : "w-2 h-2 bg-white/60 hover:bg-white/80"
                                                      }`}
                                                      aria-label={`Go to image ${
                                                        idx + 1
                                                      }`}
                                                    />
                                                  )
                                                )}
                                              </div>
                                            </>
                                          )}
                                        </div>
                                      ) : (
                                        <div className="w-full h-52 bg-gray-200 rounded-lg flex items-center justify-center">
                                          <Package className="w-16 h-16 text-gray-400" />
                                        </div>
                                      )}

                                      {/* Quick Stats */}
                                      <div className="mt-4 space-y-2">
                                        <div className="bg-white rounded-lg p-3 shadow-sm">
                                          <div className="flex items-center justify-between">
                                            <span className="text-xs text-gray-600">
                                              Inquiries
                                            </span>
                                            <span className="text-lg font-bold text-indigo-600">
                                              {product.inquiries?.length || 0}
                                            </span>
                                          </div>
                                        </div>
                                        <div className="bg-white rounded-lg p-3 shadow-sm">
                                          <div className="flex items-center justify-between">
                                            <span className="text-xs text-gray-600">
                                              Views
                                            </span>
                                            <span className="text-lg font-bold text-green-600">
                                              {product.views?.length || 0}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Right Content - Details */}
                                    <div className="flex-1 p-5 space-y-3">
                                      {/* Description with Status */}
                                      <div className="pb-3 border-b border-gray-200">
                                        <div className="flex items-start justify-between gap-4 mb-1.5">
                                          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                            Description
                                          </h4>
                                          {/* Status - Text Only */}
                                          {product.isEnabled ? (
                                            <span className="text-xs font-semibold text-green-600 flex-shrink-0">
                                              Enabled
                                            </span>
                                          ) : (
                                            <span className="text-xs font-semibold text-gray-500 flex-shrink-0">
                                              Disabled
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-sm text-gray-700 leading-snug">
                                          {product.description}
                                        </p>
                                      </div>

                                      {/* Info Grid - 2 Rows Balanced */}
                                      <div className="space-y-2.5 pb-3 border-b border-gray-200">
                                        {/* Row 1 - 2 columns */}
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
                                                {product.businessName || "N/A"}
                                              </p>
                                            </div>
                                          </div>

                                          <div className="flex items-start gap-2">
                                            <div className="w-6 h-6 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                                              <Search className="w-3 h-3 text-purple-600" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                              <p className="text-xs text-gray-500">
                                                Created By
                                              </p>
                                              <p className="text-sm font-medium text-gray-900 truncate">
                                                {product.createdByName || "N/A"}
                                              </p>
                                            </div>
                                          </div>
                                        </div>

                                        {/* Row 2 - 2 columns */}
                                        <div className="grid grid-cols-2 gap-3">
                                          <div className="flex items-start gap-2">
                                            <div className="w-6 h-6 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
                                              <ArrowUp className="w-3 h-3 text-orange-600" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                              <p className="text-xs text-gray-500">
                                                Updated On
                                              </p>
                                              <p className="text-sm font-medium text-gray-900">
                                                {formatDate(product.updatedAt)}
                                              </p>
                                            </div>
                                          </div>

                                          {/* Tags */}
                                          {product.tags &&
                                            product.tags.length > 0 && (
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
                                                      .slice(0, 6)
                                                      .map((tag, idx) => (
                                                        <span
                                                          key={idx}
                                                          className="px-2 py-0.5 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 text-xs font-medium rounded-full border border-amber-200"
                                                        >
                                                          {tag}
                                                        </span>
                                                      ))}
                                                    {product.tags.length >
                                                      6 && (
                                                      <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs font-medium rounded-full border border-gray-200">
                                                        +
                                                        {product.tags.length -
                                                          6}
                                                      </span>
                                                    )}
                                                  </div>
                                                </div>
                                              </div>
                                            )}
                                        </div>
                                      </div>

                                      {/* Specifications */}
                                      {product.specification &&
                                        product.specification.length > 0 && (
                                          <div>
                                            <div className="flex items-center gap-2 mb-3">
                                              <div className="w-1 h-4 bg-indigo-600 rounded-full"></div>
                                              <h4 className="font-semibold text-gray-900 text-sm">
                                                Specifications
                                              </h4>
                                            </div>
                                            <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                                              {product.specification.map(
                                                (spec, idx) => {
                                                  let displayText = "";
                                                  if (
                                                    typeof spec === "string"
                                                  ) {
                                                    displayText = spec;
                                                  } else {
                                                    const capitalizedKey =
                                                      spec.key
                                                        .charAt(0)
                                                        .toUpperCase() +
                                                      spec.key.slice(1);
                                                    displayText = `${capitalizedKey}: ${spec.value}`;
                                                  }
                                                  return (
                                                    <div
                                                      key={idx}
                                                      className="flex items-start gap-2 text-sm"
                                                    >
                                                      <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full mt-1.5 flex-shrink-0"></div>
                                                      <span className="text-gray-700">
                                                        {displayText}
                                                      </span>
                                                    </div>
                                                  );
                                                }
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
                      )}
                    </>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {productsData.total > 10 && (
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
                      <span className="font-medium text-gray-900">
                        {(currentPage - 1) * itemsPerPage + 1}-
                        {Math.min(
                          currentPage * itemsPerPage,
                          productsData.total
                        )}
                      </span>{" "}
                      of{" "}
                      <span className="font-medium text-gray-900">
                        {productsData.total}
                      </span>
                    </span>
                  </div>
                  {productsData.totalPages > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setCurrentPage((prev) => Math.max(1, prev - 1))
                        }
                        disabled={currentPage === 1}
                        className="inline-flex items-center px-2 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <div className="flex items-center gap-1">
                        {Array.from(
                          { length: productsData.totalPages },
                          (_, i) => i + 1
                        ).map((page) => {
                          // Show first page, last page, current page, and pages around current
                          const showPage =
                            page === 1 ||
                            page === productsData.totalPages ||
                            Math.abs(page - currentPage) <= 1;
                          const showEllipsis =
                            (page === 2 && currentPage > 3) ||
                            (page === productsData.totalPages - 1 &&
                              currentPage < productsData.totalPages - 2);

                          if (showEllipsis) {
                            return (
                              <span key={page} className="px-2 text-gray-400">
                                ...
                              </span>
                            );
                          }

                          if (!showPage) return null;

                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                                currentPage === page
                                  ? "bg-blue-600 text-white font-medium"
                                  : "text-gray-700 bg-white border border-gray-300 hover:bg-gray-50"
                              }`}
                            >
                              {page}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(productsData.totalPages, prev + 1)
                          )
                        }
                        disabled={currentPage === productsData.totalPages}
                        className="inline-flex items-center px-2 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ProductsManagement;
