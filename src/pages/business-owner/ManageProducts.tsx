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
  ChevronLeft,
} from "lucide-react";
import {
  getOwnerProducts,
  deleteProduct,
  toggleProductStatus,
  OwnerProductsQueryOptions,
  PaginatedProductsResult,
} from "@services/firebase/products";
import { BusinessCategory, getBusinessCategoryLabel } from "@/types/enums";
import toast from "react-hot-toast";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { useBusiness } from "@/contexts/BusinessContext";
import Pagination from "@/components/common/Pagination";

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
    setCurrentIndex((prev) => (prev === 0 ? totalImages - 1 : prev - 1));
  };

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === totalImages - 1 ? 0 : prev + 1));
  };

  return (
    <div className="w-full h-52 relative overflow-hidden rounded-lg shadow-md bg-gray-200">
      {displayImages.map((src, index) => (
        <img
          key={index}
          src={src}
          alt={`${alt} ${index + 1}`}
          className={`absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-300 ease-in-out ${
            index === currentIndex ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      {totalImages > 1 && (
        <>
          <button
            onClick={prevImage}
            className="absolute top-1/2 left-2 transform -translate-y-1/2 bg-black bg-opacity-40 text-white rounded-full p-1 hover:bg-opacity-60 transition-all z-10"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextImage}
            className="absolute top-1/2 right-2 transform -translate-y-1/2 bg-black bg-opacity-40 text-white rounded-full p-1 hover:bg-opacity-60 transition-all z-10"
            aria-label="Next image"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
            {displayImages.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentIndex
                    ? "bg-white scale-125"
                    : "bg-white bg-opacity-50"
                }`}
                aria-label={`Go to image ${index + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const ManageProducts = () => {
  const { user } = useAuth();
  const {
    businesses,
    selectedBusinessId,
    loading: loadingBusinesses,
  } = useBusiness();

  const [productsData, setProductsData] = useState<PaginatedProductsResult>({
    products: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(
    null
  );

  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const debounceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchInput(value);

    // Clear previous timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    // Set new debounced timeout
    debounceTimeoutRef.current = setTimeout(() => {
      setSearchTerm(value);
      setCurrentPage(1);
    }, 2000);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"name" | "createdAt">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  // Reset page to 1 when items per page changes
  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const fetchProducts = useCallback(async () => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const options: OwnerProductsQueryOptions = {
        page: currentPage,
        pageSize: itemsPerPage,
        sortBy,
        sortOrder,
        ...(selectedBusinessId && { businessId: selectedBusinessId }),
        ...(searchTerm && { searchTerm }),
      };
      const data = await getOwnerProducts(user.uid, options);
      setProductsData(data);
    } catch (error) {
      console.error("Error fetching products:", error);
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [
    user?.uid,
    currentPage,
    itemsPerPage,
    sortBy,
    sortOrder,
    selectedBusinessId,
    searchTerm,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (
        !target.closest(".action-menu") &&
        !target.closest(".action-menu-button")
      ) {
        setOpenMenuId(null);
        setMenuPosition(null);
      }
    };
    if (openMenuId) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openMenuId]);

  const handleToggleStatus = async (
    productId: string,
    productName: string,
    currentIsEnabled: boolean
  ) => {
    if (!user?.uid) return;
    const action = currentIsEnabled ? "disable" : "enable";
    if (
      !window.confirm(`Are you sure you want to ${action} "${productName}"?`)
    ) {
      setOpenMenuId(null);
      return;
    }
    setOpenMenuId(null);
    try {
      await toggleProductStatus(productId, user.uid, !currentIsEnabled);
      toast.success(
        `Product ${currentIsEnabled ? "disabled" : "enabled"} successfully!`
      );
      fetchProducts();
    } catch (error: any) {
      toast.error(`Failed to ${action} product: ${error.message}`);
    }
  };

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
      fetchProducts();
    } catch (error: any) {
      toast.error(`Failed to delete product: ${error.message}`);
    } finally {
      setDeletingProductId(null);
    }
  };

  const handleSort = (column: "name" | "createdAt") => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("desc");
    }
  };

  const toggleRow = (productId: string) => {
    setExpandedRow(expandedRow === productId ? null : productId);
  };

  const formatDate = (timestamp: any): string => {
    if (!timestamp) return "N/A";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    if (!date || isNaN(date.getTime())) return "N/A";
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
    const { min, max } = priceRange;
    if (!max || min === max) return `₹${min.toLocaleString()}`;
    return `₹${min.toLocaleString()} - ₹${max.toLocaleString()}`;
  };

  const renderAccordionDetails = (product: any) => (
    <tr className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50">
      <td colSpan={8} className="px-0 py-0">
        <div className="overflow-hidden">
          <div className="p-2 md:p-4 animate-fade-in">
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="flex flex-col md:flex-row">
                <div className="md:w-64 bg-gradient-to-br from-gray-50 to-gray-100 p-3 md:p-5 md:border-r border-gray-200">
                  <ProductImageCarousel
                    images={product.images}
                    alt={product.name}
                  />
                  <div className="mt-4 space-y-3">
                    <div className="bg-white rounded-lg p-3 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-600">Inquiries</span>
                        <span className="text-lg font-bold text-indigo-600">
                          {product.inquiries?.length || 0}
                        </span>
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-3 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-600">Views</span>
                        <span className="text-lg font-bold text-green-600">
                          {product.views?.length || 0}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex-1 p-3 md:p-5 space-y-3">
                  <div className="pb-3 border-b border-gray-200">
                    <div className="flex items-start justify-between gap-2 md:gap-4 mb-1.5">
                      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Description
                      </h4>
                      <span
                        className={`text-xs font-semibold flex-shrink-0 ${
                          product.isEnabled ? "text-green-600" : "text-gray-500"
                        }`}
                      >
                        {product.isEnabled ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 leading-snug break-words">
                      {product.description}
                    </p>
                  </div>
                  <div className="space-y-2.5 pb-3 border-b border-gray-200">
                    <div className="flex items-start gap-2">
                      <div className="w-6 h-6 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
                        <ArrowUp className="w-3 h-3 text-orange-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-gray-500">Updated On</p>
                        <p className="text-sm font-medium text-gray-900">
                          {formatDate(product.updatedAt)}
                        </p>
                      </div>
                    </div>
                    {product.tags?.length > 0 && (
                      <div className="flex items-start gap-2">
                        <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                          <Package className="w-3 h-3 text-amber-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500">Tags</p>
                          <div className="flex flex-wrap gap-1 mt-1 max-h-14 overflow-hidden">
                            {product.tags
                              .slice(0, 6)
                              .map((tag: string, idx: number) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 text-xs font-medium rounded-full border border-amber-200"
                                >
                                  {tag}
                                </span>
                              ))}
                            {product.tags.length > 6 && (
                              <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                                +{product.tags.length - 6}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  {product.specification?.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-1 h-4 bg-indigo-600 rounded-full" />
                        <h4 className="font-semibold text-gray-900 text-sm">
                          Specifications
                        </h4>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3 md:gap-x-6 gap-y-2">
                        {product.specification.map((spec: any, idx: number) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2 text-sm"
                          >
                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full mt-1.5 flex-shrink-0" />
                            <span className="text-gray-700 break-words">
                              {spec.key}: {spec.value}
                            </span>
                          </div>
                        ))}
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

  const renderProductList = () => {
    const isLoading = loadingBusinesses || loading;

    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
            <p className="text-gray-500 text-sm">Loading products...</p>
          </div>
        </div>
      );
    }

    if (
      productsData.products.length === 0 &&
      !searchTerm &&
      !selectedBusinessId
    ) {
      return (
        <div className="py-20 text-center">
          <Package className="mx-auto text-gray-400 mb-3" size={48} />
          <p className="text-gray-500 mb-4">
            You haven't added any products yet.
          </p>
          <Link
            to="/manage-business/products/add"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus size={18} />
            Add Your First Product
          </Link>
        </div>
      );
    }

    if (productsData.products.length === 0) {
      return (
        <div className="py-20 text-center">
          <Package className="mx-auto text-gray-400 mb-3" size={48} />
          <p className="text-gray-500">
            No products found matching your filters.
          </p>
        </div>
      );
    }

    const renderActionsMenu = (product: any) => (
      <div className="relative">
        <button
          onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            setMenuPosition({
              top: rect.bottom + window.scrollY + 4,
              left: rect.right + window.scrollX - 160,
            });
            setOpenMenuId(openMenuId === product.id ? null : product.id);
          }}
          disabled={deletingProductId === product.id}
          className="action-menu-button p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors disabled:opacity-50"
          title="Actions"
        >
          {deletingProductId === product.id ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <MoreVertical className="w-4 h-4" />
          )}
        </button>
      </div>
    );

    return (
      <>
        <table className="w-full min-w-[800px]">
          <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
            <tr>
              <th
                className="sticky left-0 z-10 bg-gray-50 px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 shadow-[6px_0_12px_0px_rgba(0,0,0,0.4)] w-40 sm:w-auto"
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
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Category
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price Range (₹)
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort("createdAt")}
              >
                <div className="flex items-center gap-2">
                  Added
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
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                Actions
              </th>
              <th className="px-6 py-3 w-16" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {productsData.products.map((product) => (
              <Fragment key={product.id}>
                <tr
                  className={`hover:bg-gray-50 transition-colors ${
                    !product.isEnabled ? "bg-gray-100" : ""
                  }`}
                >
                  <td
                    className={`sticky left-0 z-10 px-4 py-3 shadow-[6px_0_12px_0px_rgba(0,0,0,0.4)] w-40 sm:w-auto ${
                      !product.isEnabled ? "bg-gray-100" : "bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleRow(product.id)}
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
                          {getBusinessCategoryLabel(cat as BusinessCategory)}
                        </span>
                      ))}
                      {product.categories && product.categories.length > 2 && (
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
                  <td className="px-4 py-3">{renderActionsMenu(product)}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => toggleRow(product.id)}
                      className="inline-flex items-center justify-center p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-all border border-blue-200"
                      title="Toggle details"
                    >
                      <ChevronRight
                        className={`w-5 h-5 transition-transform duration-300 ${
                          expandedRow === product.id ? "rotate-90" : ""
                        }`}
                      />
                    </button>
                  </td>
                </tr>
                {expandedRow === product.id && renderAccordionDetails(product)}
              </Fragment>
            ))}
          </tbody>
        </table>

        {openMenuId &&
          menuPosition &&
          (() => {
            const currentProduct = productsData.products.find(
              (p) => p.id === openMenuId
            );
            if (!currentProduct) return null;
            return (
              <div
                ref={menuRef}
                className="action-menu fixed w-40 bg-white rounded-md shadow-lg border border-gray-200 z-[999] overflow-hidden"
                style={{ top: menuPosition.top, left: menuPosition.left }}
              >
                <Link
                  to={`/manage-business/products/edit?productId=${openMenuId}`}
                  onClick={() => {
                    setOpenMenuId(null);
                    setMenuPosition(null);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Edit className="w-4 h-4" /> Edit
                </Link>
                <div className="border-t border-gray-200" />
                <button
                  onClick={() =>
                    handleToggleStatus(
                      currentProduct.id,
                      currentProduct.name,
                      currentProduct.isEnabled
                    )
                  }
                  className={`w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors ${
                    currentProduct.isEnabled
                      ? "text-orange-600 hover:bg-orange-50"
                      : "text-green-600 hover:bg-green-50"
                  }`}
                >
                  <Package className="w-4 h-4" />
                  {currentProduct.isEnabled ? "Disable" : "Enable"}
                </button>
                <div className="border-t border-gray-200" />
                <button
                  onClick={() => {
                    setOpenMenuId(null);
                    setMenuPosition(null);
                    handleDelete(openMenuId);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            );
          })()}

        {productsData.total > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={productsData.totalPages}
            totalItems={productsData.total}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        )}
      </>
    );
  };

  return (
    <>
      <style>{accordionStyles}</style>
      <div className="w-full">
        <div className="space-y-4 pb-4 pt-2 w-full">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-gray-900">Products</h1>
            {businesses.length === 0 && !loadingBusinesses ? (
              <div className="px-3 py-2 text-xs text-yellow-800 bg-yellow-100 border border-yellow-400 rounded-lg text-center md:text-right font-medium shadow-sm flex-shrink-0">
                No verified business
              </div>
            ) : (
              <Link
                to="/manage-business/products/add"
                className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 hover:text-white transition-colors flex-shrink-0 text-sm"
              >
                <Plus size={18} />
                <span>Product</span>
              </Link>
            )}
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="text"
                placeholder="Search by product, category, tag..."
                value={searchInput}
                onChange={handleSearchChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 w-full overflow-hidden">
          <div className="overflow-x-auto">{renderProductList()}</div>
        </div>
      </div>
    </>
  );
};

export default ManageProducts;
