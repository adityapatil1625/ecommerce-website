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
  Mail,
  User,
  ChevronDown,
  ChevronUp,
  Building2,
  X,
  SlidersHorizontal,
  TrendingUp,
  Clock,
  SortAsc,
  ExternalLink,
  Info,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  getUnifiedMarketplaceItems,
  MarketplaceItem,
  recordInquiry,
  getAllAvailableCategories,
} from "@services/firebase/marketplace";
import {
  getBusiness,
  getBusinessesByOwnerId,
} from "@services/firebase/business";
import { UserRole } from "@/types/enums";
import { useAuth } from "@hooks/useAuth";
import { useLoginModal } from "@contexts/LoginModalContext";
import ContentLayout from "@components/common/ContentLayout";
import ItemDetailDrawer from "@components/marketplace/ItemDetailDrawer";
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
  const itemTypeFromUrl = searchParams.get("itemType") as "product" | "service" | null;
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<TypeFilter>(
    tabFromUrl && ["service", "product", "business"].includes(tabFromUrl)
      ? tabFromUrl
      : "service"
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
  const [descriptionTooltipId, setDescriptionTooltipId] = useState<
    string | null
  >(null);
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(
    null
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerViewingContact, setDrawerViewingContact] = useState(false);
  const observerTarget = useRef(null);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Helper function to require authentication before executing an action
  const requireAuth = <T extends any[]>(
    callback: (...args: T) => void | Promise<void>
  ) => {
    return (...args: T) => {
      if (!user) {
        openLoginModal();
        return;
      }
      return callback(...args);
    };
  };

  // Helper function to require authentication for event handlers
  const requireAuthForEvent = <E extends React.SyntheticEvent>(
    callback?: (e: E) => void | Promise<void>,
    preventDefault: boolean = false
  ) => {
    return (e: E) => {
      if (!user) {
        e.preventDefault();
        if ((e as any).target?.blur) {
          (e.target as any).blur();
        }
        openLoginModal();
        return;
      }
      if (preventDefault) {
        e.preventDefault();
      }
      callback?.(e);
    };
  };

  // Helper function to check if text is truncated
  const isTextTruncated = (
    text: string,
    maxLines: number,
    fontSize: number,
    lineHeight: number,
    maxWidth: number
  ) => {
    // Create a temporary element to measure text
    const temp = document.createElement("div");
    temp.style.position = "absolute";
    temp.style.visibility = "hidden";
    temp.style.width = `${maxWidth}px`;
    temp.style.fontSize = `${fontSize}rem`;
    temp.style.lineHeight = `${lineHeight}`;
    temp.style.wordWrap = "break-word";
    temp.textContent = text;
    document.body.appendChild(temp);

    const height = temp.offsetHeight;
    const maxHeight = fontSize * lineHeight * maxLines * 16; // Convert rem to px (assuming 16px base)

    document.body.removeChild(temp);
    return height > maxHeight;
  };

  const needsTooltip = (item: MarketplaceItem) => {
    // Approximate card width (accounting for padding)
    const cardWidth = 250; // Based on grid minmax
    const contentPadding = 24; // 0.75rem * 2 = 1.5rem = 24px
    const iconSpace = 18; // Info icon + gap
    const maxWidth = cardWidth - contentPadding - iconSpace;

    // Check if title is truncated (1 line, 0.9375rem, 1.3 line-height)
    const titleTruncated = isTextTruncated(item.name, 1, 0.9375, 1.3, maxWidth);

    // Check if description is truncated (2 lines, 0.8125rem, 1.4 line-height)
    const descTruncated = isTextTruncated(
      item.description,
      2,
      0.8125,
      1.4,
      maxWidth
    );

    return titleTruncated || descTruncated;
  };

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

  // Check if user has a business
  useEffect(() => {
    const checkUserBusiness = async () => {
      if (user?.uid) {
        try {
          const businesses = await getBusinessesByOwnerId(user.uid);
          setUserHasBusiness(businesses.length > 0);
        } catch (error) {
          console.error("Error checking user business:", error);
          setUserHasBusiness(false);
        }
      } else {
        setUserHasBusiness(false);
      }
    };

    checkUserBusiness();
  }, [user?.uid]);

  useEffect(() => {
    fetchItems(true);
    fetchCategories();
  }, []);

  // Handle opening item from URL parameters
  useEffect(() => {
    if (itemIdFromUrl && itemTypeFromUrl && items.length > 0 && !loading && !drawerOpen) {
      // Find the item in the loaded items
      const item = items.find(i => i.id === itemIdFromUrl && i.type === itemTypeFromUrl);

      if (item) {
        // Check if user is logged in
        if (!user) {
          // Redirect to login with return URL
          navigate(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
          return;
        }

        // Open the item detail drawer (URL params will stay in the URL)
        setSelectedItem(item);
        setDrawerOpen(true);
      }
    }
  }, [itemIdFromUrl, itemTypeFromUrl, items, loading, user, navigate, drawerOpen]);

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

  const handleViewContact = requireAuth(async (
    item: MarketplaceItem,
    e: React.MouseEvent
  ) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation();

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

      // For businesses, contact details are in originalData, no need to fetch

      // Mark as viewing
      setViewingContacts((prev) => new Set(prev).add(item.id));
    } catch (error) {
      console.error("Error viewing contact:", error);
      alert(t("marketplace.alerts.errorLoadingContact"));
    }
  });

  const handleItemClick = requireAuth((item: MarketplaceItem) => {
    // Only open drawer for products and services
    if (item.type === "product" || item.type === "service") {
      setSelectedItem(item);
      setDrawerOpen(true);
      setDrawerViewingContact(false);

      // Update URL with item parameters for sharing
      const newParams = new URLSearchParams(searchParams);
      newParams.set('itemId', item.id);
      newParams.set('itemType', item.type);
      setSearchParams(newParams, { replace: true });
    }
  });

  const handleBusinessCardClick = requireAuthForEvent();

  const handleDrawerClose = () => {
    setDrawerOpen(false);
    setDrawerViewingContact(false);

    // Remove item parameters from URL
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('itemId');
    newParams.delete('itemType');
    setSearchParams(newParams, { replace: true });

    // Reset selected item after animation completes
    setTimeout(() => setSelectedItem(null), 300);
  };

  const handleDrawerViewContact = requireAuth(async () => {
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
  });

  return (
    <ContentLayout>
      <div className={styles.container}>
        {/* Business Registration CTA - Show for non-business users */}
        {user && user?.role !== UserRole.ADMIN && !userHasBusiness && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={styles.businessCTA}
          >
            <div className={styles.ctaContent}>
              <div className={styles.ctaIcon}>
                <Briefcase size={32} />
              </div>
              <div className={styles.ctaText}>
                <h3>{t("marketplace.cta.heading1")}</h3>
                <p>{t("marketplace.cta.description1")}</p>
              </div>
              <Link to="/business/register" className={styles.ctaButton}>
                <span>{t("marketplace.registerBusiness")}</span>
                <ArrowRight size={20} />
              </Link>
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
              <div className={styles.ctaIcon}>
                <Briefcase size={32} />
              </div>
              <div className={styles.ctaText}>
                <h3>{t("marketplace.cta.heading2")}</h3>
                <p>{t("marketplace.cta.description2")}</p>
              </div>
              <Link to="/business/register" className={styles.ctaButton}>
                <span>{t("marketplace.getStarted")}</span>
                <ArrowRight size={20} />
              </Link>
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
                onClick={requireAuthForEvent()}
                style={{ cursor: user ? 'default' : 'pointer' }}
              />
              <input
                type="text"
                placeholder={t("marketplace.searchByName")}
                value={searchQuery}
                onChange={requireAuthForEvent((e) => setSearchQuery(e.target.value))}
                onClick={requireAuthForEvent()}
                onFocus={requireAuthForEvent()}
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
                    onClick={requireAuth(() => setShowCategoryDropdown(!showCategoryDropdown))}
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
                  onClick={requireAuth(() => setShowSortDropdown(!showSortDropdown))}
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
                  <div className={styles.skeletonDescription}></div>
                  <div
                    className={styles.skeletonDescription}
                    style={{ width: "70%" }}
                  ></div>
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
                      {item.type === "business" ? (
                        <>
                          {/* Image - Clickable for business */}
                          <Link
                            to={`/business/${item.id}`}
                            className={styles.imageContainer}
                            onClick={handleBusinessCardClick}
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
                            {/* Business Rating Badge - Bottom Left of Image */}
                            {item.originalData?.customerRating?.average > 0 && (
                              <div className={styles.imageRatingBadge}>
                                ⭐{" "}
                                {item.originalData.customerRating.average.toFixed(
                                  1
                                )}{" "}
                                (
                                {item.originalData.customerRating.ratings
                                  ?.length || 0}
                                )
                              </div>
                            )}
                          </Link>

                          {/* Content */}
                          <div className={styles.content}>
                            {/* Business Card - Clickable title */}
                            <div className={styles.titleRow}>
                              <Link
                                to={`/business/${item.id}`}
                                className={styles.businessTitleLink}
                                onClick={handleBusinessCardClick}
                              >
                                <h3 className={styles.title}>
                                  {item.name}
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
                              </Link>
                              <Link
                                to={`/business/${item.id}`}
                                className={styles.externalLinkIcon}
                                onClick={handleBusinessCardClick}
                              >
                                <ExternalLink size={20} />
                              </Link>
                            </div>

                            <div className={styles.descriptionWrapper}>
                              <p className={styles.description}>
                                {item.description}
                              </p>
                              {needsTooltip(item) && (
                                <div
                                  className={styles.infoIconWrapper}
                                  onMouseEnter={() =>
                                    setDescriptionTooltipId(item.id)
                                  }
                                  onMouseLeave={() =>
                                    setDescriptionTooltipId(null)
                                  }
                                >
                                  <Info size={14} className={styles.infoIcon} />
                                  {descriptionTooltipId === item.id && (
                                    <div className={styles.descriptionTooltip}>
                                      <div className={styles.tooltipTitle}>
                                        {item.name}
                                      </div>
                                      <div
                                        className={styles.tooltipDescription}
                                      >
                                        {item.description}
                                      </div>
                                    </div>
                                  )}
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
                            >
                              {item.name}
                            </h3>

                            <div className={styles.descriptionWrapper}>
                              <p className={styles.description}>
                                {item.description}
                              </p>
                              {needsTooltip(item) && (
                                <div
                                  className={styles.infoIconWrapper}
                                  onMouseEnter={() =>
                                    setDescriptionTooltipId(item.id)
                                  }
                                  onMouseLeave={() =>
                                    setDescriptionTooltipId(null)
                                  }
                                >
                                  <Info size={14} className={styles.infoIcon} />
                                  {descriptionTooltipId === item.id && (
                                    <div className={styles.descriptionTooltip}>
                                      <div className={styles.tooltipTitle}>
                                        {item.name}
                                      </div>
                                      <div
                                        className={styles.tooltipDescription}
                                      >
                                        {item.description}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className={styles.footer}>
                              <div className={styles.price}>
                                {getItemPrice(item)}
                              </div>
                              {item.originalData?.customerRating?.average >
                                0 && (
                                <div className={styles.ratingBadge}>
                                  ⭐{" "}
                                  {item.originalData.customerRating.average.toFixed(
                                    1
                                  )}{" "}
                                  (
                                  {item.originalData.customerRating.ratings
                                    ?.length || 0}
                                  )
                                </div>
                              )}
                            </div>
                          </div>
                        </>
                      )}

                      {/* View Contact Button - For all types */}
                      <button
                        onClick={(e) => handleViewContact(item, e)}
                        className={`${styles.viewContactButton} ${
                          viewingContacts.has(item.id) ? styles.active : ""
                        }`}
                      >
                        <User size={18} />
                        <span>{t("marketplace.viewOwnerDetails")}</span>
                        {viewingContacts.has(item.id) ? (
                          <ChevronDown size={18} />
                        ) : (
                          <ChevronUp size={18} />
                        )}
                      </button>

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
                              duration: 0.2,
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
                              initial={{ y: "100%" }}
                              animate={{ y: 0 }}
                              exit={{ y: "100%" }}
                              transition={{
                                type: "spring",
                                stiffness: 300,
                                damping: 30,
                                mass: 0.8,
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
                                    {/* Owner Name - icon only */}
                                    <div className={styles.contactItem}>
                                      <User size={16} />
                                      <span className={styles.contactValue}>
                                        {item.originalData.ownerName}
                                      </span>
                                    </div>

                                    {/* Phone Numbers - comma separated */}
                                    <div className={styles.contactItem}>
                                      <Phone size={16} />
                                      <span className={styles.contactValue}>
                                        {(() => {
                                          const business = item.originalData;
                                          const phones = new Set<string>();

                                          // Add all available phone numbers
                                          if (business.ownerPhone)
                                            phones.add(business.ownerPhone);
                                          if (business.contact?.phone)
                                            phones.add(business.contact.phone);
                                          if (business.contact?.whatsapp)
                                            phones.add(
                                              business.contact.whatsapp
                                            );

                                          const phoneList = Array.from(phones);

                                          return phoneList.map(
                                            (phone, index) => (
                                              <span key={phone}>
                                                <a href={`tel:${phone}`}>
                                                  {phone}
                                                </a>
                                                {index < phoneList.length - 1 &&
                                                  ", "}
                                              </span>
                                            )
                                          );
                                        })()}
                                      </span>
                                    </div>

                                    {/* Email - icon only */}
                                    {item.originalData.contact?.email && (
                                      <div className={styles.contactItem}>
                                        <Mail size={16} />
                                        <span className={styles.contactValue}>
                                          <a
                                            href={`mailto:${item.originalData.contact.email}`}
                                          >
                                            {item.originalData.contact.email}
                                          </a>
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                )}

                              {/* For products/services, show business details */}
                              {item.type !== "business" &&
                                item.businessId &&
                                businessDetails[item.businessId] && (
                                  <div className={styles.contactInfo}>
                                    {/* Business Name - with title */}
                                    <div className={styles.contactItem}>
                                      <Building2 size={16} />
                                      <div>
                                        <span className={styles.contactLabel}>
                                          {t("marketplace.business")}
                                        </span>
                                        <span className={styles.contactValue}>
                                          {
                                            businessDetails[item.businessId]
                                              .businessName
                                          }
                                        </span>
                                      </div>
                                    </div>

                                    {/* Owner Name - icon only */}
                                    <div className={styles.contactItem}>
                                      <User size={16} />
                                      <span className={styles.contactValue}>
                                        {
                                          businessDetails[item.businessId]
                                            .ownerName
                                        }
                                      </span>
                                    </div>

                                    {/* Phone Numbers - comma separated */}
                                    <div className={styles.contactItem}>
                                      <Phone size={16} />
                                      <span className={styles.contactValue}>
                                        {(() => {
                                          const business =
                                            businessDetails[item.businessId];
                                          const phones = new Set<string>();

                                          // Add all available phone numbers
                                          if (business.ownerPhone)
                                            phones.add(business.ownerPhone);
                                          if (business.contact.phone)
                                            phones.add(business.contact.phone);
                                          if (business.contact.whatsapp)
                                            phones.add(
                                              business.contact.whatsapp
                                            );

                                          const phoneList = Array.from(phones);

                                          return phoneList.map(
                                            (phone, index) => (
                                              <span key={phone}>
                                                <a href={`tel:${phone}`}>
                                                  {phone}
                                                </a>
                                                {index < phoneList.length - 1 &&
                                                  ", "}
                                              </span>
                                            )
                                          );
                                        })()}
                                      </span>
                                    </div>

                                    {/* Email - icon only */}
                                    {businessDetails[item.businessId].contact
                                      .email && (
                                      <div className={styles.contactItem}>
                                        <Mail size={16} />
                                        <span className={styles.contactValue}>
                                          <a
                                            href={`mailto:${
                                              businessDetails[item.businessId]
                                                .contact.email
                                            }`}
                                          >
                                            {
                                              businessDetails[item.businessId]
                                                .contact.email
                                            }
                                          </a>
                                        </span>
                                      </div>
                                    )}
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
                      <div className={styles.skeletonDescription}></div>
                      <div
                        className={styles.skeletonDescription}
                        style={{ width: "70%" }}
                      ></div>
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
