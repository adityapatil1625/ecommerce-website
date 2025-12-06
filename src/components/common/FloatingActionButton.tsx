import { useState, useEffect, useRef } from "react";
import {
  Plus,
  X,
  FileText,
  Calendar,
  Megaphone,
  Briefcase,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@hooks/useAuth";
import { useBusiness } from "@contexts/BusinessContext";
import LoginModal from "@components/auth/LoginModal";
import RegistrationModal from "@components/auth/RegistrationModal";
import styles from "./FloatingActionButton.module.scss";
import {
  PostType,
  postTypeToParam,
  getPostTypeTranslationKey,
  UserRole,
} from "@/types/enums";

const FloatingActionButton = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, loading, user } = useAuth();
  const { businesses } = useBusiness();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [pendingPostType, setPendingPostType] = useState<PostType | null>(null);
  const fabRef = useRef<HTMLDivElement>(null);

  const [modalView, setModalView] = useState<"none" | "login" | "register">(
    "none"
  );

  // Check if on marketplace page
  const isMarketplace = location.pathname.startsWith("/marketplace");
  const hasBusinesses = businesses.length > 0;

  // Show FAB only on specific routes: '/', '/marketplace', '/about', '/create-post', '/profile', and '/post/:id'
  const allowedRoutes = [
    "/",
    "/marketplace",
    "/about",
    "/create-post",
    "/profile",
  ];
  const isAllowedRoute =
    allowedRoutes.some((route) => {
      if (route === "/marketplace") {
        return location.pathname.startsWith("/marketplace");
      }
      return location.pathname === route;
    }) || location.pathname.startsWith("/post/");

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isMenuOpen &&
        fabRef.current &&
        !fabRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMenuOpen]);

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (!isMarketplace && isMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen, isMarketplace]);

  if (loading) return null;

  if (!isAllowedRoute) return null;

  // Handle business navigation on marketplace
  const handleBusinessClick = () => {
    if (!isAuthenticated) {
      setModalView("login");
      return;
    }

    if (hasBusinesses) {
      navigate("/manage-business");
    } else {
      navigate("/business/register");
    }
  };

  const handleMainClick = () => {
    // If on marketplace, directly handle business action
    if (isMarketplace) {
      handleBusinessClick();
    } else {
      setIsMenuOpen(!isMenuOpen);
    }
  };

  const handleMenuItemClick = (postType: PostType) => {
    setIsMerging(true);
    setTimeout(() => {
      if (!isAuthenticated) {
        // Show login modal instead of navigating away
        setPendingPostType(postType);
        setModalView("login");
      } else {
        // Stay on current page and open composer with postType param
        const currentPath = location.pathname;
        const searchParams = new URLSearchParams(location.search);
        searchParams.set("postType", postTypeToParam(postType));
        navigate(`${currentPath}?${searchParams.toString()}`, {
          replace: currentPath === "/",
        });
      }
      setIsMenuOpen(false);
      setIsMerging(false);
    }, 300);
  };

  const handleLoginSuccess = () => {
    setModalView("none");
    if (pendingPostType) {
      // Stay on current page and open composer
      const currentPath = location.pathname;
      const searchParams = new URLSearchParams(location.search);
      searchParams.set("postType", postTypeToParam(pendingPostType));
      navigate(`${currentPath}?${searchParams.toString()}`, {
        replace: currentPath === "/",
      });
      setPendingPostType(null);
    }
  };

  const handleLoginClose = () => {
    setModalView("none");
    setPendingPostType(null);
  };

  // Check if user has OFFICIAL role
  const isOfficial = user?.roles?.includes(UserRole.OFFICIAL) || false;

  // Display order from top to bottom: Post → Event → Announcement
  // Opening: Post (0ms) → Event (80ms) → Announcement (160ms)
  // Closing: Announcement (0ms) → Event (80ms) → Post (160ms)
  const allMenuItems = [
    {
      type: PostType.ANNOUNCEMENT,
      icon: Megaphone,
      label: t(getPostTypeTranslationKey(PostType.ANNOUNCEMENT)),
    },
    {
      type: PostType.EVENT,
      icon: Calendar,
      label: t(getPostTypeTranslationKey(PostType.EVENT)),
    },
    {
      type: PostType.POST,
      icon: FileText,
      label: t(getPostTypeTranslationKey(PostType.POST)),
    },
  ];

  // Filter menu items - only show announcement option to official users
  const menuItems = allMenuItems.filter(
    (item) => item.type !== PostType.ANNOUNCEMENT || isOfficial
  );

  // Determine FAB icon and label based on context
  const getFabContent = () => {
    if (isMarketplace) {
      return {
        icon: Briefcase,
        label: hasBusinesses ? "Manage Business" : "Create Business",
        ariaLabel: hasBusinesses ? "Manage Business" : "Create Business",
      };
    }
    return {
      icon: isMenuOpen ? X : Plus,
      label: t("nav.createPost"),
      ariaLabel: t("nav.createPost"),
    };
  };

  const fabContent = getFabContent();
  const FabIcon = fabContent.icon;

  return (
    <>
      {/* Backdrop - Only show on non-marketplace pages when menu is open */}
      {!isMarketplace && isMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[998] transition-opacity duration-300"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      <div ref={fabRef}>
        {/* Menu Items - Only show on non-marketplace pages */}
        {!isMarketplace && isMenuOpen && (
          <div className="fixed bottom-[94px] right-6 flex flex-col gap-3 z-[999] md:bottom-[94px] md:right-8 max-md:bottom-[138px] max-md:right-5">
            {menuItems.map((item, index) => {
              const Icon = item.icon;
              const delay = isMerging
                ? (menuItems.length - 1 - index) * 0.08
                : index * 0.08;

              return (
                <div
                  key={item.type}
                  className={`flex items-center justify-end gap-4 relative cursor-pointer ${
                    styles.fabMenuItem
                  } ${isMerging ? styles.merging : ""}`}
                  style={{ animationDelay: `${delay}s` }}
                >
                  <span className="text-sm font-semibold whitespace-nowrap text-white leading-none max-md:text-xs">
                    {item.label}
                  </span>
                  <button
                    className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-900 to-blue-800 text-white border-0 flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all flex-shrink-0 max-md:w-11 max-md:h-11"
                    onClick={() => handleMenuItemClick(item.type)}
                    aria-label={item.label}
                    title={item.label}
                  >
                    <Icon
                      size={20}
                      strokeWidth={2.5}
                      className="max-md:w-[18px] max-md:h-[18px]"
                    />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Main FAB */}
        <button
          className={`fixed bottom-6 right-6 w-[60px] h-[60px] rounded-full bg-gradient-to-br from-blue-900 to-blue-800 text-white border-0 cursor-pointer flex items-center justify-center shadow-lg z-[999] transition-all duration-300 hover:scale-110 active:scale-95 max-md:w-[52px] max-md:h-[52px] max-md:bottom-[76px] max-md:right-4 ${
            !isMarketplace && isMenuOpen ? "rotate-180" : ""
          }`}
          onClick={handleMainClick}
          aria-label={fabContent.ariaLabel}
          title={fabContent.label}
        >
          <FabIcon
            size={28}
            strokeWidth={2.5}
            className="max-md:w-[22px] max-md:h-[22px]"
          />
        </button>
      </div>

      {/* Modals */}
      <LoginModal
        isOpen={modalView === "login"}
        onClose={handleLoginClose}
        onSuccess={handleLoginSuccess}
        openRegistrationModal={() => {
          setModalView("register");
        }}
      />

      <RegistrationModal
        isOpen={modalView === "register"}
        onClose={() => setModalView("none")}
        onSuccess={() => setModalView("none")}
        openLoginModal={() => {
          setModalView("login");
        }}
      />
    </>
  );
};

export default FloatingActionButton;
