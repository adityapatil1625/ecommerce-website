import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Search,
  Tag,
  Package,
  Briefcase,
  ArrowRight,
  Phone,
  User,
  ChevronDown,
  Building2,
  X,
  SlidersHorizontal,
  TrendingUp,
  Clock,
  SortAsc,
  ExternalLink,
  Star,
  Info,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  getUnifiedMarketplaceItems,
  MarketplaceItem,
  recordInquiry,
  recordProductServiceView,
  getAllAvailableCategories,
} from "@services/firebase/marketplace";
import {
  getBusiness,
  getBusinessesByOwnerId,
  incrementBusinessInquiry,
} from "@services/firebase/business";
import { BusinessStatus, UserRole, hasRole } from "@/types/enums";
import { Business } from "@/types/business";
import { useAuth } from "@hooks/useAuth";
import { useLoginModal } from "@contexts/LoginModalContext";
import ContentLayout from "@components/common/ContentLayout";
import ItemDetailDrawer from "@components/marketplace/ItemDetailDrawer";
import ShareButton from "@components/common/ShareButton";
import styles from "./Marketplace.module.scss";

type TypeFilter = "product" | "service" | "business";
type SortOption = "latest" | "popular" | "alphabetical";

const Marketplace = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { openLoginModal } = useLoginModal();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab") as TypeFilter | null;
  const itemIdFromUrl = searchParams.get("itemId");
  const itemTypeFromUrl = searchParams.get("itemType") as
    | "product"
    | "service"
    | null;
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<TypeFilter>(
    tabFromUrl && ["service", "product", "business"].includes(tabFromUrl)
      ? tabFromUrl
      : "business"
  );
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>("latest");
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [viewingContacts, setViewingContacts] = useState<Set<string>>(
    new Set()
  );
  const [businessDetails, setBusinessDetails] = useState<Record<string, any>>(
    {}
  );
  const [userHasBusiness, setUserHasBusiness] = useState(false);
  const [pendingBusinesses, setPendingBusinesses] = useState<Business[]>([]);
  const [businessCheckComplete, setBusinessCheckComplete] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(
    null
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerViewingContact, setDrawerViewingContact] = useState(false);
  const observerTarget = useRef(null);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target as Node)
      ) {
        setShowCategoryDropdown(false);
      }
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(event.target as Node)
      ) {
        setShowSortDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Check if user has a business and get pending businesses
  useEffect(() => {
    // Reset state when user changes
    setBusinessCheckComplete(false);

    const checkUserBusiness = async () => {
      if (user?.uid) {
        try {
          const businesses = await getBusinessesByOwnerId(user.uid);
          setUserHasBusiness(businesses.length > 0);

          // Filter businesses that are pending or in verification
          const pending = businesses.filter((business) =>
            [BusinessStatus.REQUESTED, BusinessStatus.VERIFICATION].includes(
              business.status
            )
          );
          setPendingBusinesses(pending);
        } catch (error) {
          console.error("Error checking user business:", error);
          setUserHasBusiness(false);
          setPendingBusinesses([]);
        } finally {
          setBusinessCheckComplete(true);
        }
      } else {
        setUserHasBusiness(false);
        setPendingBusinesses([]);
        setBusinessCheckComplete(true);
      }
    };

    checkUserBusiness();
  }, [user?.uid]);

  // Fetch categories on mount only
  useEffect(() => {
    fetchCategories();
  }, []);

  // Handle opening item from URL parameters
  useEffect(() => {
    if (
      itemIdFromUrl &&
      itemTypeFromUrl &&
      items.length > 0 &&
      !loading &&
      !drawerOpen
    ) {
      // Find the item in the loaded items
      const item = items.find(
        (i) => i.id === itemIdFromUrl && i.type === itemTypeFromUrl
      );

      if (item) {
        // Check if user is logged in
        if (!user) {
          // Show login modal instead of redirecting
          openLoginModal();
          return;
        }

        // Open the item detail drawer (URL params will stay in the URL)
        setSelectedItem(item);
        setDrawerOpen(true);
      }
    }
  }, [
    itemIdFromUrl,
    itemTypeFromUrl,
    items,
    loading,
    user,
    navigate,
    drawerOpen,
  ]);

  const fetchCategories = async () => {
    const allCategories = await getAllAvailableCategories();
    setCategories(allCategories);
  };

  const fetchItems = async (reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      } else {
        setLoadingMore(true);
      }

      const currentPage = reset ? 1 : page;
      const offset = (currentPage - 1) * 20;

      const result = await getUnifiedMarketplaceItems({
        pageSize: 20,
        offset: offset,
        type: selectedType,
        category: undefined, // Fetch all, filter on client
        searchQuery: searchQuery || undefined,
        sortBy: sortBy,
      });

      // Filter by selected categories on client side
      let filteredItems = result.items;
      if (selectedCategories.length > 0) {
        filteredItems = result.items.filter((item) =>
          item.categories?.some((cat) => selectedCategories.includes(cat))
        );
      }

      if (reset) {
        setItems(filteredItems);
      } else {
        setItems((prev) => [...prev, ...filteredItems]);
      }

      setHasMore(result.hasMore);
    } catch (error) {
      console.error("Error fetching marketplace items:", error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Debounced search and filter changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems(true);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategories, selectedType, sortBy]);

  // Infinite scroll
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [target] = entries;
      if (target.isIntersecting && hasMore && !loadingMore) {
        setPage((prev) => prev + 1);
        fetchItems(false);
      }
    },
    [hasMore, loadingMore]
  );

  useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;

    const option = {
      root: null,
      rootMargin: "20px",
      threshold: 0,
    };

    const observer = new IntersectionObserver(handleObserver, option);
    observer.observe(element);

    return () => observer.unobserve(element);
  }, [handleObserver]);

  const getItemPrice = (item: MarketplaceItem) => {
    if (!item.price) {
      return t("marketplace.contactForPrice");
    }

    if (typeof item.price === "number") {
      return `₹${item.price.toLocaleString("en-IN")}`;
    }

    if (typeof item.price === "object" && "min" in item.price) {
      // Always show range if both min and max exist
      if (item.price.max && item.price.max > item.price.min) {
        return `₹${item.price.min.toLocaleString(
          "en-IN"
        )} - ${item.price.max.toLocaleString("en-IN")}`;
      }
      // If only min or both are same, show single value
      return `₹${item.price.min.toLocaleString("en-IN")}`;
    }

    return t("marketplace.contactForPrice");
  };

  const getSortLabel = (sort: SortOption) => {
    const labels = {
      latest: t("marketplace.sort.latest"),
      popular: t("marketplace.sort.popular"),
      alphabetical: t("marketplace.sort.alphabetical"),
    };
    return labels[sort];
  };

  const getBusinessInitials = (businessName: string) => {
    return businessName
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase())
      .join("")
      .substring(0, 2);
  };

  // Truncate business name to fit card width with checkmark
  const getTruncatedBusinessName = (
    businessName: string,
    maxLength: number = 35
  ) => {
    if (businessName.length <= maxLength) {
      return businessName;
    }
    return businessName.substring(0, maxLength - 3) + "...";
  };

  const handleViewContact = async (
    item: MarketplaceItem,
    e: React.MouseEvent
  ) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation();

    if (!user) {
      openLoginModal();
      return;
    }

    // Toggle view
    if (viewingContacts.has(item.id)) {
      // Close contact details
      setViewingContacts((prev) => {
        const newSet = new Set(prev);
        newSet.delete(item.id);
        return newSet;
      });
      return;
    }

    try {
      // Record inquiry (only for products and services)
      if (item.type === "product" || item.type === "service") {
        await recordInquiry(
          item.id,
          item.type,
          user!.uid,
          user!.name || "Anonymous"
        );

        // Fetch business details if not already cached
        if (item.businessId && !businessDetails[item.businessId]) {
          const business = await getBusiness(item.businessId);
          setBusinessDetails((prev) => ({
            ...prev,
            [item.businessId!]: business,
          }));
        }
      }

      // For businesses, increment contact count
      if (item.type === "business") {
        await incrementBusinessInquiry(item.id, user!.uid);
      }

      // Mark as viewing
      setViewingContacts((prev) => new Set(prev).add(item.id));
    } catch (error) {
      console.error("Error viewing contact:", error);
      alert(t("marketplace.alerts.errorLoadingContact"));
    }
  };

  const handleItemClick = async (item: MarketplaceItem) => {
    if (!user) {
      openLoginModal();
      return;
    }

    // Only open drawer for products and services
    if (item.type === "product" || item.type === "service") {
      // Record view when opening item details
      try {
        await recordProductServiceView(item.id, item.type, user.uid);
      } catch (error) {
        console.error("Error recording view:", error);
      }

      setSelectedItem(item);
      setDrawerOpen(true);
      setDrawerViewingContact(false);

      // Update URL with item parameters for sharing
      const newParams = new URLSearchParams(searchParams);
      newParams.set("itemId", item.id);
      newParams.set("itemType", item.type);
      setSearchParams(newParams, { replace: true });
    }
  };

  const handleDrawerClose = () => {
    setDrawerOpen(false);
    setDrawerViewingContact(false);

    // Remove item parameters from URL
    const newParams = new URLSearchParams(searchParams);
    newParams.delete("itemId");
    newParams.delete("itemType");
    setSearchParams(newParams, { replace: true });

    // Reset selected item after animation completes
    setTimeout(() => setSelectedItem(null), 300);
  };

  const handleDrawerViewContact = async () => {
    if (!user) {
      openLoginModal();
      return;
    }

    if (!selectedItem) {
      return;
    }

    // Toggle view
    if (drawerViewingContact) {
      setDrawerViewingContact(false);
      return;
    }

    try {
      // Record inquiry (only for products and services)
      if (selectedItem.type === "product" || selectedItem.type === "service") {
        await recordInquiry(
          selectedItem.id,
          selectedItem.type,
          user!.uid,
          user!.name || "Anonymous"
        );
      }

      // Fetch business details if not already cached
      if (
        selectedItem.businessId &&
        !businessDetails[selectedItem.businessId]
      ) {
        const business = await getBusiness(selectedItem.businessId);
        setBusinessDetails((prev) => ({
          ...prev,
          [selectedItem.businessId!]: business,
        }));
      }

      setDrawerViewingContact(true);
    } catch (error) {
      console.error("Error viewing contact:", error);
      alert(t("marketplace.alerts.errorLoadingContact"));
    }
  };

  // Get status message based on business status
  const getStatusInfo = (status: BusinessStatus) => {
    if (status === BusinessStatus.REQUESTED) {
      return {
        icon: <AlertCircle size={20} />,
        title: t("marketplace.businessStatus.requested.title"),
        message: t("marketplace.businessStatus.requested.message"),
        bgColor: "bg-amber-50",
        borderColor: "border-amber-200",
        textColor: "text-amber-900",
        iconColor: "text-amber-600",
      };
    } else if (status === BusinessStatus.VERIFICATION) {
      return {
        icon: <Info size={20} />,
        title: t("marketplace.businessStatus.verification.title"),
        message: t("marketplace.businessStatus.verification.message"),
        bgColor: "bg-amber-50",
        borderColor: "border-amber-200",
        textColor: "text-amber-900",
        iconColor: "text-amber-600",
      };
    }
    return null;
  };

  return (
    <ContentLayout>
      <div className={styles.container}>
        {/* Pending Business Status Banners */}
        {user && pendingBusinesses.length > 0 && (
          <div className="mb-4 space-y-3">
            {pendingBusinesses.map((business) => {
              const statusInfo = getStatusInfo(business.status);
              if (!statusInfo) return null;

              return (
                <motion.div
                  key={business.id}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`${statusInfo.bgColor} border ${statusInfo.borderColor} rounded-xl p-4 md:p-5`}
                >
                  {/* Heading Row with Icon and Badge */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-start gap-2 md:gap-3 flex-1">
                      <div className={`${statusInfo.iconColor} flex-shrink-0 mt-0.5`}>
                        {statusInfo.icon}
                      </div>
                      <div className="flex-1">
                        <h3 className={`font-semibold ${statusInfo.textColor} text-sm md:text-base`}>
                          {business.businessName}
                        </h3>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusInfo.bgColor} ${statusInfo.textColor} border ${statusInfo.borderColor} whitespace-nowrap`}>
                      {t(`marketplace.businessStatus.${business.status}.badge`)}
                    </span>
                  </div>

                  {/* Description - Full Width */}
                  <p className={`${statusInfo.textColor} opacity-90 text-xs md:text-sm mb-3`}>
                    {statusInfo.message}
                  </p>

                  {/* Timeline and Edit Button Row */}
                  <div className="flex items-start sm:items-center justify-between gap-2 sm:gap-3">
                    <div className="flex flex-col gap-1 text-xs flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Clock size={14} className={`${statusInfo.iconColor} flex-shrink-0`} />
                        <span className={`${statusInfo.textColor} opacity-75 truncate sm:whitespace-normal`}>
                          {t(`marketplace.businessStatus.${business.status}.requestedOn`)}: {business.createdAt?.toDate().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      {business.status === "verification" && business.verificationStartedAt && (
                        <div className="flex items-center gap-1.5 pl-5">
                          <span className={`${statusInfo.textColor} opacity-75 truncate sm:whitespace-normal`}>
                            {t(`marketplace.businessStatus.${business.status}.verificationStartedOn`)}: {business.verificationStartedAt?.toDate().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                      )}
                    </div>
                    <Link
                      to={`/business/edit/${business.id}`}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${statusInfo.textColor} bg-white/80 hover:bg-white border ${statusInfo.borderColor} hover:shadow-md flex items-center gap-1.5 whitespace-nowrap flex-shrink-0`}
                    >
                      <svg
                        className="w-3.5 h-3.5 flex-shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                      <span className="hidden sm:inline">Edit Details</span>
                      <span className="sm:hidden">Edit</span>
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Business Registration CTA - Show for users without business_owner role and no registered business */}
        {user &&
          businessCheckComplete &&
          !hasRole(user?.roles, UserRole.BUSINESS_OWNER) &&
          !userHasBusiness &&
          pendingBusinesses.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={styles.businessCTA}
            >
              <div className={styles.ctaContent}>
                <div className={styles.ctaHeader}>
                  <div className={styles.ctaIcon}>
                    <Briefcase size={20} />
                  </div>
                  <h3>{t("marketplace.cta.heading1")}</h3>
                  <Link to="/business/register" className={styles.ctaButton}>
                    <span>{t("marketplace.getStarted")}</span>
                    <ArrowRight size={18} />
                  </Link>
                </div>
                <p className={styles.ctaDescription}>{t("marketplace.cta.description1")}</p>
              </div>
            </motion.div>
          )}

        {/* Not logged in - Show login CTA */}
        {!user && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={styles.businessCTA}
          >
            <div className={styles.ctaContent}>
              <div className={styles.ctaHeader}>
                <div className={styles.ctaIcon}>
                  <Briefcase size={20} />
                </div>
                <h3>{t("marketplace.cta.heading2")}</h3>
                <button onClick={openLoginModal} className={styles.ctaButton}>
                  <span>{t("marketplace.getStarted")}</span>
                  <ArrowRight size={18} />
                </button>
              </div>
              <p className={styles.ctaDescription}>{t("marketplace.cta.description2")}</p>
            </div>
          </motion.div>
        )}

        {/* Header with Tabs */}
        <div className={styles.headerRow}>
          <div className={styles.headerLeft}>
            <h1>{t("marketplace.title")}</h1>
            <p>{t("marketplace.discover")}</p>
          </div>

          {/* Type Tabs - Right Side */}
          <div className={styles.typeTabs}>
            <button
              onClick={() => {
                setSelectedType("business");
                navigate("/marketplace?tab=business", { replace: true });
              }}
              className={`${styles.typeTab} ${
                selectedType === "business" ? styles.active : ""
              }`}
              title={t("marketplace.businesses")}
            >
              <Briefcase size={16} />
              <span className={styles.tabLabel}>
                {t("marketplace.type.business")}
              </span>
            </button>
            <button
              onClick={() => {
                setSelectedType("product");
                navigate("/marketplace?tab=product", { replace: true });
              }}
              className={`${styles.typeTab} ${
                selectedType === "product" ? styles.active : ""
              }`}
              title={t("marketplace.products")}
            >
              <Package size={16} />
              <span className={styles.tabLabel}>
                {t("marketplace.type.product")}
              </span>
            </button>
            <button
              onClick={() => {
                setSelectedType("service");
                navigate("/marketplace?tab=service", { replace: true });
              }}
              className={`${styles.typeTab} ${
                selectedType === "service" ? styles.active : ""
              }`}
              title={t("marketplace.services")}
            >
              <Tag size={16} />
              <span className={styles.tabLabel}>
                {t("marketplace.type.service")}
              </span>
            </button>
          </div>
        </div>

        {/* Search and Filters Row */}
        <div className={styles.searchSection}>
          <div className={styles.searchRow}>
            {/* Search Bar */}
            <div className={styles.searchBar}>
              <Search
                className={styles.searchIcon}
                size={18}
                style={{ cursor: user ? "default" : "pointer" }}
              />
              <input
                type="text"
                placeholder={t("marketplace.searchByName")}
                value={searchQuery}
                onFocus={() => {
                  if (!user) {
                    openLoginModal();
                  }
                }}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className={styles.clearSearch}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Category & Sort */}
            <div className={styles.filterActions}>
              {/* Category Multi-Select */}
              {categories.length > 0 && (
                <div
                  className={styles.categoryDropdownWrapper}
                  ref={categoryDropdownRef}
                >
                  <button
                    onClick={() => {
                      setShowCategoryDropdown(!showCategoryDropdown);
                    }}
                    className={styles.categoryButton}
                  >
                    <SlidersHorizontal size={16} />
                    <span>
                      {selectedCategories.length === 0
                        ? t("marketplace.allCategories")
                        : `${selectedCategories.length} ${t(
                            "marketplace.selected"
                          )}`}
                    </span>
                    <ChevronDown size={16} />
                  </button>

                  {showCategoryDropdown && (
                    <div className={styles.categoryDropdown}>
                      {selectedCategories.length > 0 && (
                        <div className={styles.categoryActionsTop}>
                          <button
                            onClick={() => setSelectedCategories([])}
                            className={styles.clearButton}
                          >
                            {t("marketplace.clearAll")}
                          </button>
                        </div>
                      )}
                      <div className={styles.categoryOptions}>
                        {categories.map((cat) => (
                          <label key={cat} className={styles.categoryOption}>
                            <input
                              type="checkbox"
                              checked={selectedCategories.includes(cat)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedCategories([
                                    ...selectedCategories,
                                    cat,
                                  ]);
                                } else {
                                  setSelectedCategories(
                                    selectedCategories.filter((c) => c !== cat)
                                  );
                                }
                              }}
                            />
                            <span>{cat}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sort Dropdown */}
              <div className={styles.sortDropdownWrapper} ref={sortDropdownRef}>
                <button
                  onClick={() => {
                    setShowSortDropdown(!showSortDropdown);
                  }}
                  className={styles.sortButton}
                >
                  <SortAsc size={16} />
                  <span>{getSortLabel(sortBy)}</span>
                  <ChevronDown size={16} />
                </button>

                {showSortDropdown && (
                  <div className={styles.sortDropdown}>
                    <div className={styles.sortOptions}>
                      <button
                        onClick={() => {
                          setSortBy("latest");
                          setShowSortDropdown(false);
                        }}
                        className={`${styles.sortOption} ${
                          sortBy === "latest" ? styles.active : ""
                        }`}
                      >
                        <Clock size={16} />
                        <span>{t("marketplace.sort.latest")}</span>
                      </button>
                      <button
                        onClick={() => {
                          setSortBy("popular");
                          setShowSortDropdown(false);
                        }}
                        className={`${styles.sortOption} ${
                          sortBy === "popular" ? styles.active : ""
                        }`}
                      >
                        <TrendingUp size={16} />
                        <span>{t("marketplace.sort.popular")}</span>
                      </button>
                      <button
                        onClick={() => {
                          setSortBy("alphabetical");
                          setShowSortDropdown(false);
                        }}
                        className={`${styles.sortOption} ${
                          sortBy === "alphabetical" ? styles.active : ""
                        }`}
                      >
                        <SortAsc size={16} />
                        <span>{t("marketplace.sort.alphabetical")}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Items Grid */}
        {loading ? (
          <div className={styles.listingsGrid}>
            {[...Array(8)].map((_, index) => (
              <div key={index} className={styles.skeletonCard}>
                <div className={styles.skeletonImage}></div>
                <div className={styles.skeletonContent}>
                  <div className={styles.skeletonTitle}></div>
                  <div className={styles.skeletonFooter}>
                    <div className={styles.skeletonPrice}></div>
                    <div className={styles.skeletonRating}></div>
                  </div>
                  <div className={styles.skeletonButton}></div>
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📦</div>
            <h3>{t("marketplace.noItemsFound")}</h3>
            <p>{t("marketplace.tryAdjustingFilters")}</p>
          </div>
        ) : (
          <>
            <div className={styles.listingsGrid}>
              {items.map((item, index) => {
                return (
                  <motion.div
                    key={`${item.type}-${item.id}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.02 }}
                  >
                    <div className={styles.listingCard}>
                      {/* Share Button - Top Right */}
                      <div className="absolute top-2 right-2 z-10">
                        <ShareButton
                          shareUrl={
                            item.type === "business"
                              ? `${window.location.origin}/business/${item.id}`
                              : `${window.location.origin}/marketplace?tab=${item.type}&itemId=${item.id}&itemType=${item.type}`
                          }
                          title={item.name}
                          iconSize={18}
                          className="!bg-white/90 !backdrop-blur-sm shadow-md"
                        />
                      </div>

                      {item.type === "business" ? (
                        <>
                          {/* Image - Clickable for business */}
                          <div
                            onClick={() => {
                              if (!user) {
                                openLoginModal();
                                return;
                              }
                              navigate(`/business/${item.id}`, {
                                state: { businessName: item.name },
                              });
                            }}
                            className={styles.imageContainer}
                            style={{ cursor: "pointer" }}
                          >
                            {item.images.length > 0 ? (
                              <img
                                src={item.images[0]}
                                alt={item.name}
                                className={styles.image}
                              />
                            ) : (
                              <div className={styles.businessInitials}>
                                {getBusinessInitials(item.name)}
                              </div>
                            )}
                          </div>

                          {/* Content */}
                          <div className={styles.content}>
                            {/* Business Card - Clickable title */}
                            <div className={styles.titleRow}>
                              <div
                                onClick={() => {
                                  if (!user) {
                                    openLoginModal();
                                    return;
                                  }
                                  navigate(`/business/${item.id}`, {
                                    state: { businessName: item.name },
                                  });
                                }}
                                className={styles.businessTitleLink}
                                style={{ cursor: "pointer" }}
                              >
                                <h3 className={styles.title} title={item.name}>
                                  {getTruncatedBusinessName(item.name)}{" "}
                                  <svg
                                    className={styles.verifiedCheckmark}
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                  >
                                    <path
                                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                      stroke="#22c55e"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                </h3>
                              </div>
                              <button
                                onClick={() => {
                                  if (!user) {
                                    openLoginModal();
                                    return;
                                  }
                                  navigate(`/business/${item.id}`, {
                                    state: { businessName: item.name },
                                  });
                                }}
                                className={styles.externalLinkIcon}
                              >
                                <ExternalLink size={16} />
                              </button>
                            </div>

                            <div className={styles.footer}>
                              {/* Contact Button for Business */}
                              <button
                                onClick={(e) => handleViewContact(item, e)}
                                className={`${styles.viewContactButton} ${
                                  viewingContacts.has(item.id)
                                    ? styles.active
                                    : ""
                                }`}
                              >
                                <Phone size={16} />
                                <span>Contact</span>
                              </button>

                              {/* Rating on right side for Business */}
                              {item.originalData?.customerRating?.average >
                                0 && (
                                <div className={styles.ratingRow}>
                                  <div className={styles.ratingBadge}>
                                    {item.originalData.customerRating.average.toFixed(
                                      1
                                    )}
                                    <Star
                                      size={10}
                                      fill="white"
                                      strokeWidth={0}
                                    />
                                  </div>
                                  <span className={styles.ratingCount}>
                                    (
                                    {item.originalData.customerRating.ratings
                                      ?.length || 0}
                                    )
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          {/* Image - Clickable for products/services */}
                          <div
                            className={styles.imageContainer}
                            onClick={() => handleItemClick(item)}
                            style={{ cursor: "pointer" }}
                          >
                            {item.images.length > 0 ? (
                              <img
                                src={item.images[0]}
                                alt={item.name}
                                className={styles.image}
                              />
                            ) : (
                              <div className={styles.noImage}>
                                <Package size={48} />
                              </div>
                            )}
                          </div>

                          {/* Content */}
                          <div className={styles.content}>
                            {/* Product/Service Card - Clickable title */}
                            <h3
                              className={styles.title}
                              onClick={() => handleItemClick(item)}
                              style={{ cursor: "pointer" }}
                              title={item.name}
                            >
                              {item.name}
                            </h3>

                            <div className={styles.footer}>
                              <div className={styles.price}>
                                {getItemPrice(item)}
                              </div>

                              {/* Rating on right side opposite to price */}
                              {item.originalData?.customerRating?.average >
                                0 && (
                                <div className={styles.ratingRow}>
                                  <div className={styles.ratingBadge}>
                                    {item.originalData.customerRating.average.toFixed(
                                      1
                                    )}
                                    <Star
                                      size={10}
                                      fill="white"
                                      strokeWidth={0}
                                    />
                                  </div>
                                  <span className={styles.ratingCount}>
                                    (
                                    {item.originalData.customerRating.ratings
                                      ?.length || 0}
                                    )
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Full-width Contact Button */}
                            <button
                              onClick={(e) => handleViewContact(item, e)}
                              className={`${styles.viewContactButton} ${
                                styles.fullWidth
                              } ${
                                viewingContacts.has(item.id)
                                  ? styles.active
                                  : ""
                              }`}
                            >
                              <Phone size={16} />
                              <span>Contact</span>
                            </button>
                          </div>
                        </>
                      )}

                      {/* Contact Details Overlay */}
                      <AnimatePresence mode="wait">
                        {viewingContacts.has(item.id) && (
                          <motion.div
                            key={`overlay-${item.id}`}
                            className={styles.contactOverlay}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{
                              duration: 0.25,
                              ease: [0.4, 0, 0.2, 1],
                            }}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleViewContact(item, e);
                            }}
                          >
                            <motion.div
                              className={styles.contactDetails}
                              initial={{
                                scale: 0.95,
                                opacity: 0,
                              }}
                              animate={{
                                scale: 1,
                                opacity: 1,
                              }}
                              exit={{
                                scale: 0.95,
                                opacity: 0,
                              }}
                              transition={{
                                duration: 0.2,
                                ease: [0.4, 0, 0.2, 1],
                              }}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                            >
                              <div className={styles.contactHeader}>
                                <Building2 size={18} />
                                <h4>{t("marketplace.businessContact")}</h4>
                                <button
                                  onClick={(e) => handleViewContact(item, e)}
                                  className={styles.closeButton}
                                  aria-label="Close"
                                >
                                  <X size={20} />
                                </button>
                              </div>
                              {/* For businesses, show contact details directly from originalData */}
                              {item.type === "business" &&
                                item.originalData && (
                                  <div className={styles.contactInfo}>
                                    {/* Owner Name */}
                                    <div className={styles.contactItem}>
                                      <User size={18} />
                                      <div>
                                        <span className={styles.contactLabel}>
                                          Owner
                                        </span>
                                        <span className={styles.contactValue}>
                                          {item.originalData.ownerName}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Phone Numbers */}
                                    <div className={styles.contactItem}>
                                      <Phone size={18} />
                                      <div>
                                        <span className={styles.contactLabel}>
                                          Contact
                                        </span>
                                        <span className={styles.contactValue}>
                                          {(() => {
                                            const business = item.originalData;
                                            const phones = new Set<string>();

                                            // Add all available phone numbers
                                            if (business.ownerPhone)
                                              phones.add(business.ownerPhone);
                                            if (business.contact?.phone)
                                              phones.add(
                                                business.contact.phone
                                              );
                                            if (business.contact?.whatsapp)
                                              phones.add(
                                                business.contact.whatsapp
                                              );

                                            const phoneList =
                                              Array.from(phones);

                                            return phoneList.map(
                                              (phone, index) => (
                                                <span key={phone}>
                                                  <a href={`tel:${phone}`}>
                                                    {phone}
                                                  </a>
                                                  {index <
                                                    phoneList.length - 1 &&
                                                    ", "}
                                                </span>
                                              )
                                            );
                                          })()}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )}

                              {/* For products/services, show business details */}
                              {item.type !== "business" &&
                                item.businessId &&
                                businessDetails[item.businessId] && (
                                  <div className={styles.contactInfo}>
                                    {/* Business Name */}
                                    <div className={styles.contactItem}>
                                      <Building2 size={18} />
                                      <div>
                                        <span className={styles.contactLabel}>
                                          Business
                                        </span>
                                        <span className={styles.contactValue}>
                                          {
                                            businessDetails[item.businessId]
                                              .businessName
                                          }
                                        </span>
                                      </div>
                                    </div>

                                    {/* Owner Name */}
                                    <div className={styles.contactItem}>
                                      <User size={18} />
                                      <div>
                                        <span className={styles.contactLabel}>
                                          Owner
                                        </span>
                                        <span className={styles.contactValue}>
                                          {
                                            businessDetails[item.businessId]
                                              .ownerName
                                          }
                                        </span>
                                      </div>
                                    </div>

                                    {/* Phone Numbers */}
                                    <div className={styles.contactItem}>
                                      <Phone size={18} />
                                      <div>
                                        <span className={styles.contactLabel}>
                                          Contact
                                        </span>
                                        <span className={styles.contactValue}>
                                          {(() => {
                                            const business =
                                              businessDetails[item.businessId];
                                            const phones = new Set<string>();

                                            // Add all available phone numbers
                                            if (business.ownerPhone)
                                              phones.add(business.ownerPhone);
                                            if (business.contact.phone)
                                              phones.add(
                                                business.contact.phone
                                              );
                                            if (business.contact.whatsapp)
                                              phones.add(
                                                business.contact.whatsapp
                                              );

                                            const phoneList =
                                              Array.from(phones);

                                            return phoneList.map(
                                              (phone, index) => (
                                                <span key={phone}>
                                                  <a href={`tel:${phone}`}>
                                                    {phone}
                                                  </a>
                                                  {index <
                                                    phoneList.length - 1 &&
                                                    ", "}
                                                </span>
                                              )
                                            );
                                          })()}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )}
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Infinite Scroll Section */}
            {loadingMore && (
              <div className={styles.listingsGrid}>
                {[...Array(4)].map((_, index) => (
                  <div key={index} className={styles.skeletonCard}>
                    <div className={styles.skeletonImage}></div>
                    <div className={styles.skeletonContent}>
                      <div className={styles.skeletonTitle}></div>
                      <div className={styles.skeletonFooter}>
                        <div className={styles.skeletonPrice}></div>
                        <div className={styles.skeletonRating}></div>
                      </div>
                      <div className={styles.skeletonButton}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Observer Target for Infinite Scroll */}
            {hasMore && (
              <div ref={observerTarget} style={{ height: "20px" }}></div>
            )}

            {/* End of Results Message */}
            {!hasMore && items.length > 0 && (
              <div className={styles.endMessage}>
                <div className={styles.endLine}></div>
                <span className={styles.endText}>
                  {t("marketplace.reachedEnd")}
                </span>
                <div className={styles.endLine}></div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Item Detail Drawer */}
      <ItemDetailDrawer
        item={selectedItem}
        isOpen={drawerOpen}
        onClose={handleDrawerClose}
        businessDetails={
          selectedItem?.businessId
            ? businessDetails[selectedItem.businessId]
            : null
        }
        onViewContact={handleDrawerViewContact}
        viewingContact={drawerViewingContact}
        getItemPrice={getItemPrice}
      />
    </ContentLayout>
  );
};

export default Marketplace;
