import { useState, useEffect, useRef, Fragment } from "react";
import { useAuth } from "@hooks/useAuth";
import { Link } from "react-router-dom";
import {
  Package,
  Search,
  Plus,
  Edit,
  Trash2,
  ChevronDown,
  MoreVertical,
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
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";

// Define an "enriched" product type that includes the businessName
type EnrichedProduct = Product & {
  businessName?: string; // businessName is optional, might not be found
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

  const [openAccordionId, setOpenAccordionId] = useState<string | null>(
    null
  );

  const menuRef = useRef<HTMLDivElement | null>(null);

  // Helper: normalize Firestore Timestamp / JS Date / number to JS Date or null
  const toDate = (val: any): Date | null => {
    if (!val && val !== 0) return null;
    // Firestore Timestamp has toDate()
    if (typeof val.toDate === 'function') {
      try {
        return val.toDate();
      } catch {
        return null;
      }
    }
    // Some Timestamp-like objects expose toMillis()
    if (typeof val.toMillis === 'function') {
      try {
        return new Date(val.toMillis());
      } catch {
        return null;
      }
    }
    if (val instanceof Date) return val;
    if (typeof val === 'number') {
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
    }
    // Fallback: try constructing Date from string
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
  };

  // --- Data Fetching ---

  // 1. Fetch User's Businesses for the dropdown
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

  // 2. Fetch All Products for the User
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

  // --- Filtering Logic ---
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

    setFilteredProducts(productsToFilter);
  }, [enrichedProducts, selectedBusinessId, searchQuery]);

  // Handle click outside for actions menu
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

  // --- Actions ---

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

  // --- Render Functions ---

  const renderAccordionDetails = (product: EnrichedProduct) => {
    const hasSpec =
      product.specification && product.specification.length > 0;
    const hasTags = product.tags && product.tags.length > 0;
    const hasDesc =
      product.description && product.description.trim() !== "";

    if (!hasSpec && !hasTags && !hasDesc) {
      return (
        <div className="p-6 text-center text-sm text-gray-500">
          No additional details available for this product.
        </div>
      );
    }

    return (
      <div className="p-6 bg-gray-50 grid grid-cols-1 md:grid-cols-3 gap-6">
        {hasDesc && (
          <div className="md:col-span-1">
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
              Description
            </h4>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">
              {product.description}
            </p>
          </div>
        )}

        {hasSpec && (
          <div className="md:col-span-1">
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
              Specifications
            </h4>
            <ul className="space-y-2">
              {product.specification.map(
                (spec, index) => (
                  <li
                    key={index}
                    className="text-sm"
                  >
                    <span className="font-medium text-gray-800">
                      {spec.key}:
                    </span>
                    <span className="text-gray-600 ml-2">
                      {spec.value}
                    </span>
                  </li>
                )
              )}
            </ul>
          </div>
        )}

        {hasTags && (
          <div className="md:col-span-1">
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
              Tags
            </h4>
            <div className="flex flex-wrap gap-2">
              {product.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderProductList = () => {
    const isLoading = loadingBusinesses || loadingProducts;

    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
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

    const renderActionsMenu = (product: EnrichedProduct) => (
      <div className="relative">
        {deletingProductId === product.id ? (
          <div className="p-2">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400"></div>
          </div>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setOpenMenuId(
                openMenuId === product.id
                  ? null
                  : product.id
              );
            }}
            className="p-2 text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-100"
          >
            <MoreVertical size={18} />
          </button>
        )}

        {openMenuId === product.id && (
          <div
            ref={menuRef}
            className="absolute right-0 top-full mt-1 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-20"
          >
            <Link
              to={`/manage/edit-product?productId=${product.id}`}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <Edit size={16} /> Edit
            </Link>
            <button
              onClick={() =>
                handleDelete(product.id)
              }
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              <Trash2 size={16} /> Delete
            </button>
          </div>
        )}
      </div>
    );

    return (
      <>
        <div className="divide-y divide-gray-200 md:hidden">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="p-4 bg-white hover:bg-gray-50"
            >
              <div className="flex items-start gap-3 mb-2">
                <div className="w-16 h-16 bg-gray-100 rounded-md flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {product.images &&
                    product.images.length >
                    0 ? (
                    <img
                      src={
                        product
                          .images[0]
                      }
                      alt={
                        product.name
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package
                      className="text-gray-400"
                      size={24}
                    />
                  )}
                </div>
                <div className="flex-1">
                  <span className="font-medium text-gray-900 block">
                    {product.name}
                  </span>
                  <span className="text-sm text-gray-500 block">
                    {
                      product.businessName
                    }
                  </span>

                  <span className="text-xs text-gray-500 block mt-1">
                    {product.categories &&
                      product.categories
                        .length > 0
                      ? getBusinessCategoryLabel(
                        product
                          .categories[0] as BusinessCategory
                      )
                      : "No Category"}
                    {product.categories &&
                      product
                        .categories
                        .length >
                      1 && (
                        <span className="ml-1 px-1.5 py-0.5 bg-gray-200 text-gray-600 rounded-sm">
                          +{" "}
                          {product
                            .categories
                            .length -
                            1}{" "}
                          more
                        </span>
                      )}
                  </span>
                </div>
              </div>

              <div className="text-sm text-gray-700 mb-3">
                {product.priceRange
                  ? `₹${product.priceRange
                    .min
                  } - ₹${product.priceRange
                    .max ||
                  "..."
                  }`
                  : "N/A"}

                <span
                  className={`ml-3 inline-block px-2 py-0.5 rounded text-xs font-medium ${product.isAvailable
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                    }`}
                >
                  {product.isAvailable
                    ? "Available"
                    : "Unavailable"}
                </span>
              </div>

              <div className="flex-shrink-0 -mr-2">
                {renderActionsMenu(product)}
              </div>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto hidden md:block">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Business
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Availability
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Added
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>

                <th className="px-2 py-3 w-12">
                  <span className="sr-only">
                    More
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredProducts.map((product) => (
                <Fragment key={product.id}>
                  <tr className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-100 rounded-md flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {product.images &&
                            product
                              .images
                              .length >
                            0 ? (
                            <img
                              src={
                                product
                                  .images[0]
                              }
                              alt={
                                product.name
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package
                              className="text-gray-400"
                              size={
                                20
                              }
                            />
                          )}
                        </div>
                        <span className="font-medium text-gray-900">
                          {
                            product.name
                          }
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {
                        product.businessName
                      }
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {product.categories &&
                        product
                          .categories
                          .length >
                        0
                        ? getBusinessCategoryLabel(
                          product
                            .categories[0] as BusinessCategory
                        )
                        : "No Category"}
                      {product.categories &&
                        product
                          .categories
                          .length >
                        1 && (
                          <span className="ml-1 text-xs text-gray-400">
                            (+
                            {product
                              .categories
                              .length -
                              1}

                            )
                          </span>
                        )}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {product.priceRange
                        ? `₹${product
                          .priceRange
                          .min
                        } ${product
                          .priceRange
                          .max
                          ? `- ₹${product.priceRange.max}`
                          : ""
                        }`
                        : "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${product.isAvailable
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                          }`}
                      >
                        {product.isAvailable
                          ? "Available"
                          : "Unavailable"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {(() => {
                        const d = toDate(product.createdAt as any);
                        return d
                          ? formatDistanceToNow(d, { addSuffix: true })
                          : "N/A";
                      })()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowGrap text-right text-sm font-medium space-x-2">
                      <div className="flex justify-end">
                        {renderActionsMenu(
                          product
                        )}
                      </div>
                    </td>

                    <td className="px-2 py-4 whitespace-nowrap text-center">
                      <button
                        onClick={() =>
                          setOpenAccordionId(
                            openAccordionId ===
                              product.id
                              ? null
                              : product.id
                          )
                        }
                        className="p-2 text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-100"
                        title={
                          openAccordionId ===
                            product.id
                            ? "Collapse"
                            : "Expand details"
                        }
                      >
                        <ChevronDown
                          size={
                            18
                          }
                          className={`transition-transform duration-200 ${openAccordionId ===
                              product.id
                              ? "rotate-180"
                              : ""
                            }`}
                        />
                      </button>
                    </td>
                  </tr>

                  {openAccordionId ===
                    product.id && (
                      <tr
                        key={`${product.id}-details`}
                        className="bg-white"
                      >
                        <td
                          colSpan={
                            8
                          }
                        >
                          {renderAccordionDetails(
                            product
                          )}
                        </td>
                      </tr>
                    )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
          My Products
        </h1>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4 md:space-y-0 md:flex md:items-center md:justify-between gap-4">
        <div className="flex-1 flex flex-col md:flex-row gap-4">
          <div className="relative flex-shrink-0 w-full md:w-60">
            <select
              id="business-filter"
              value={selectedBusinessId}
              onChange={(e) =>
                setSelectedBusinessId(
                  e.target.value
                )
              }
              className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white text-sm"
              disabled={
                loadingBusinesses ||
                userBusinesses.length === 0
              }
            >
              <option value="all">
                All My Businesses
              </option>
              {userBusinesses.map((business) => (
                <option
                  key={business.id}
                  value={business.id}
                >
                  {business.businessName}
                </option>
              ))}
            </select>
            <ChevronDown
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              size={18}
            />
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
                setSearchQuery(e.target.value)
              }
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex-shrink-0">
          <Link
            to="/manage/create-product"
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus size={18} />
            Create Product
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {renderProductList()}
      </div>
    </div>
  );
};

export default ManageProducts;
