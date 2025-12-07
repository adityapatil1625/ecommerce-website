import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  User,
  Search,
  X,
  ShoppingBag,
  LogOut,
  UserCircle,
  Briefcase,
  Shield,
  Sparkles,
  Edit,
  Eye,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@hooks/useAuth";
import { useLoginModal } from "@/contexts/LoginModalContext";
import { UserRole, hasRole } from "@/types/enums";
import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";
import { useBusiness } from "@contexts/BusinessContext";
import LoginModal from "@components/auth/LoginModal";
import UpdateProfileForm from "@components/auth/UpdateProfileForm";
import BusinessRegistrationForm from "@components/business/BusinessRegistrationForm";
import SearchSuggestions from "@components/search/SearchSuggestions";
import LanguageSwitcher from "@components/common/LanguageSwitcher";
import RegistrationModal from "../auth/RegistrationModal";

const Header = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, hasAdminAccess, logout } = useAuth();
  const { businesses } = useBusiness();
  const { showLogin, openLoginModal, closeLoginModal } = useLoginModal();
  const [showRegistration, setShowRegistration] = useState(false);
  const [showBusinessRegistration, setShowBusinessRegistration] =
    useState(false);
  const [redirectAfterAuth, setRedirectAfterAuth] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showMobileProfilePopover, setShowMobileProfilePopover] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const mobileProfileRef = useRef<HTMLDivElement>(null);
const [showRegistrationModal, setShowRegistrationModal] = useState(false);


  // Get search suggestions
  const { suggestions, loading } = useSearchSuggestions(searchQuery);

  // Close suggestions and dropdown when clicking outside (desktop only)
  useEffect(() => {
  const isMobile = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(max-width: 767px)').matches;

  const handleClickOutside = (event: MouseEvent | TouchEvent) => {
    const target = event.target as Node;

    // If mobile overlay is open, do not close it via outside clicks/taps.
    if (isMobile() && showSuggestions) return;

    // Desktop: if clicked outside the search area, close suggestions
    if (
      searchRef.current &&
      !searchRef.current.contains(target) &&
      !isMobile()
    ) {
      setShowSuggestions(false);
    }

    // Close profile dropdown if clicking outside (works for both)
    if (profileRef.current && !profileRef.current.contains(target)) {
      setShowProfileDropdown(false);
    }

    // Close mobile profile popover if clicking outside
    if (mobileProfileRef.current && !mobileProfileRef.current.contains(target)) {
      setShowMobileProfilePopover(false);
    }
  };

  document.addEventListener('mousedown', handleClickOutside);
  document.addEventListener('touchstart', handleClickOutside, { passive: true });

  return () => {
    document.removeEventListener('mousedown', handleClickOutside);
    document.removeEventListener('touchstart', handleClickOutside);
  };
}, [showSuggestions]);

  const handleLoginSuccess = () => {
    // Check if user needs to complete profile
    if (user && !user.location) {
      setShowRegistration(true);
    } else if (redirectAfterAuth) {
      navigate(redirectAfterAuth);
      setRedirectAfterAuth(null);
    }
  };

  const handleRegistrationSuccess = () => {
    if (redirectAfterAuth) {
      navigate(redirectAfterAuth);
      setRedirectAfterAuth(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    setShowProfileDropdown(false);
    navigate("/");
  };

  const handleManageProfile = () => {
    setShowProfileDropdown(false);
    navigate("/profile");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Don't navigate to posts search - this is people search only
    // Keep the suggestions dropdown open for user to select a person
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAuthenticated) return openLoginModal();

    setSearchQuery(e.target.value);
    setShowSuggestions(true);
  };

  const handleSearchFocus = () => {
    if (!isAuthenticated) return openLoginModal();
    if (searchQuery.length < 2) return;

    setShowSuggestions(true);
  };

  const handleSearchClick = () => {
    if (!isAuthenticated) return openLoginModal();

    setShowSuggestions(true);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setShowSuggestions(false);
  };

  const clearSearchInput = () => {
    setSearchQuery("");
  };

  const handleSuggestionSelect = () => {
    setSearchQuery("");
    setShowSuggestions(false);
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      {/* ========================================
          DESKTOP TOP HEADER
          ======================================== */}
      <header className="hidden md:block fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 shadow-sm">
        <div className="flex items-center justify-between h-16 px-6 max-w-[1400px] mx-auto">
          {/* Left: Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <div className="w-9 h-9 bg-gradient-to-br from-blue-900 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-base shadow-lg">
              H
            </div>
            <span className="text-xl font-bold text-blue-900 tracking-tight">
              {t("home.hero.cityName")}
            </span>
          </Link>

          {/* Center: Search Bar */}
          <div className="flex-1 max-w-3xl mx-6" ref={searchRef}>
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
              <input
                type="text"
                placeholder={t("nav.searchPeople")}
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={handleSearchFocus}
                className="w-full pl-10 pr-10 py-2.5 bg-gray-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Clear search"
                >
                  <X className="text-lg" />
                </button>
              )}

              {/* Search Suggestions Dropdown */}
              {showSuggestions && (
                <SearchSuggestions
                  suggestions={suggestions}
                  loading={loading}
                  onSelect={handleSuggestionSelect}
                  query={searchQuery}
                />
              )}
            </form>
          </div>

          {/* Right: Language Switcher + Profile */}
          <div className="flex items-center gap-4">
            {/* Language Switcher */}
            <LanguageSwitcher />

            {/* Profile Dropdown - Avatar only, menu appears on click */}
            {isAuthenticated && user ? (
              <div className="relative" ref={profileRef}>
                <button
                  className="p-1 rounded-full hover:bg-gray-100 transition-all"
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                >
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      user.name?.charAt(0)?.toUpperCase() || "U"
                    )}
                  </div>
                </button>

                {/* Dropdown Menu */}
                {showProfileDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                    {/* User Info Section */}
                    <div className="px-4 py-3 border-b border-gray-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden">
                          {user.photoURL ? (
                            <img
                              src={user.photoURL}
                              alt={user.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            user.name?.charAt(0)?.toUpperCase() || "U"
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {user.name || "User"}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Menu Items */}
                    <button
                      onClick={handleManageProfile}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <UserCircle className="text-lg" />
                      <span>{t("nav.myProfile")}</span>
                    </button>

                    {hasRole(user?.roles, UserRole.BUSINESS_OWNER) && (
                      <button
                        onClick={() => {
                          setShowProfileDropdown(false);
                          navigate("/manage-business");
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <Briefcase className="text-lg" />
                        <span>{t("nav.businessDashboard")}</span>
                      </button>
                    )}

                    {hasAdminAccess && (
                      <button
                        onClick={() => {
                          setShowProfileDropdown(false);
                          navigate("/operations");
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <Shield className="text-lg" />
                        <span>{t("nav.adminPanel")}</span>
                      </button>
                    )}

                    <div className="border-t border-gray-200 my-2"></div>

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="text-lg" />
                      <span>{t("nav.logout")}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-all"
                onClick={openLoginModal}
              >
                <User className="w-[18px] h-[18px] text-gray-600" />
                <span className="text-sm font-medium text-gray-900">
                  {t("nav.signIn")}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ========================================
          MOBILE TOP HEADER
          ======================================== */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200 px-4 py-2 shadow-sm">
        <div className="flex justify-between items-center h-12">
          <Link
            to="/"
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-blue-900 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-lg">
              H
            </div>
            <span className="text-lg font-bold text-blue-900 tracking-tight">
              {t("home.hero.cityName")}
            </span>
          </Link>

          <div className="flex items-center gap-1">
            {/* Language Switcher for Mobile */}
            <LanguageSwitcher />

            {/* Show Login icon when not authenticated, Search icon when authenticated */}
            {isAuthenticated ? (
              <button
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                onClick={handleSearchClick}
              >
                <Search className="text-xl text-gray-600" />
              </button>
            ) : (
              <button
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                onClick={openLoginModal}
              >
                <User className="text-xl text-gray-600" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Search Dropdown - Autocomplete Style */}
        {showSuggestions && (
          <>
            {/* Backdrop */}
            <div
              className="md:hidden fixed inset-0 bg-black/30 z-[999]"
              onClick={() => setShowSuggestions(false)}
            />

            {/* Search Dropdown */}
            <div className="md:hidden fixed top-0 left-0 right-0 z-[1000] bg-white shadow-sm border-b border-gray-200 px-4 py-2 h-16">
              <form onSubmit={handleSearch} className="relative flex items-center h-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10" />
                <input
                  type="text"
                  placeholder={t("nav.searchPeople")}
                  value={searchQuery}
                  onChange={handleSearchChange}
                  autoFocus
                  className="w-full pl-10 pr-10 py-2.5 bg-gray-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:bg-white transition-all"
                  aria-label={t("nav.searchPeople")}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={clearSearchInput}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors z-10"
                    aria-label="Clear search"
                  >
                    <X className="text-lg" />
                  </button>
                )}
              </form>
            </div>

            {/* Search Suggestions - Separate dropdown below header - Only show when query is at least 2 characters */}
            {searchQuery.length >= 2 && (
              <div className="md:hidden fixed top-16 left-0 right-0 z-[1000] bg-white shadow-lg border-b border-gray-200 max-h-[calc(100vh-4rem)] overflow-y-auto">
                <SearchSuggestions
                  suggestions={suggestions}
                  loading={loading}
                  onSelect={handleSuggestionSelect}
                  query={searchQuery}
                  isMobileOverlay={true}
                />
              </div>
            )}
          </>
        )}
      </header>

      {/* ========================================
          MOBILE BOTTOM NAVIGATION
          ======================================== */}
      <nav className="md:hidden fixed left-0 right-0 z-[1001] bg-white border-t border-gray-200 flex justify-around py-2 shadow-lg" style={{ bottom: '-1px' }}>
        <Link
          to="/"
          className={`relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-md min-w-[60px] transition-all ${
            isActive("/") ? "text-blue-900" : "text-gray-600"
          }`}
        >
          {isActive("/") && (
            <div className="absolute -top-[9px] left-1/2 -translate-x-1/2 w-[52px] h-0.5 bg-blue-900" />
          )}
          {isActive("/") ? (
            <Home className="text-2xl" />
          ) : (
            <Home className="text-2xl" />
          )}
          <span className="text-xs font-medium mt-0.5">{t("nav.feeds")}</span>
        </Link>

        <Link
          to="/marketplace"
          className={`relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-md min-w-[60px] transition-all ${
            isActive("/marketplace") ? "text-blue-900" : "text-gray-600"
          }`}
        >
          {isActive("/marketplace") && (
            <div className="absolute -top-[9px] left-1/2 -translate-x-1/2 w-[52px] h-0.5 bg-blue-900" />
          )}
          {isActive("/marketplace") ? (
            <ShoppingBag className="text-2xl" />
          ) : (
            <ShoppingBag className="text-2xl" />
          )}
          <span className="text-xs font-medium mt-0.5">
            {t("nav.marketplace")}
          </span>
        </Link>

        <Link
          to="/about"
          className={`relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-md min-w-[60px] transition-all ${
            isActive("/about") ? "text-blue-900" : "text-gray-600"
          }`}
        >
          {isActive("/about") && (
            <div className="absolute -top-[9px] left-1/2 -translate-x-1/2 w-[52px] h-0.5 bg-blue-900" />
          )}
          {isActive("/about") ? (
            <Sparkles className="text-2xl" />
          ) : (
            <Sparkles className="text-2xl" />
          )}
          <span className="text-xs font-medium mt-0.5">{t("nav.why")}</span>
        </Link>

        {/* Profile Menu - Shows popover when authenticated */}
        <div ref={mobileProfileRef} className="relative">
          <button
            className={`relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-md min-w-[60px] transition-all ${
              isActive("/profile") || showMobileProfilePopover ? "text-blue-900" : "text-gray-600"
            }`}
            onClick={() => {
              if (isAuthenticated) {
                setShowMobileProfilePopover(!showMobileProfilePopover);
              } else {
                openLoginModal();
              }
            }}
          >
            {isActive("/profile") && (
              <div className="absolute -top-[9px] left-1/2 -translate-x-1/2 w-[52px] h-0.5 bg-blue-900" />
            )}
            {isActive("/profile") || showMobileProfilePopover ? (
              <User className="text-2xl" />
            ) : (
              <User className="text-2xl" />
            )}
            <span className="text-xs font-medium mt-0.5">{t("nav.profile")}</span>
          </button>

          {/* Mobile Profile Popover */}
          {isAuthenticated && showMobileProfilePopover && (
            <div className="absolute bottom-full right-0 mb-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-[1000]">
              {/* View Profile */}
              <button
                onClick={() => {
                  navigate("/profile");
                  setShowMobileProfilePopover(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span className="font-medium">{t("nav.viewProfile")}</span>
              </button>

              {/* Manage Business - Only show if user has businesses */}
              {businesses.length > 0 && (
                <button
                  onClick={() => {
                    navigate("/manage-business");
                    setShowMobileProfilePopover(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Briefcase className="w-4 h-4" />
                  <span className="font-medium">{t("nav.businessDashboard")}</span>
                </button>
              )}

              {/* Edit Profile */}
              <button
                onClick={() => {
                  setShowRegistration(true);
                  setShowMobileProfilePopover(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Edit className="w-4 h-4" />
                <span className="font-medium">{t("nav.editProfile")}</span>
              </button>

              {/* Divider */}
              <div className="border-t border-gray-200 my-1"></div>

              {/* Logout */}
              <button
                onClick={() => {
                  handleLogout();
                  setShowMobileProfilePopover(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="font-medium">{t("nav.logout")}</span>
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* ========================================
          MODALS
          ======================================== */}
{/* LOGIN MODAL */}
<LoginModal
  isOpen={showLogin}
  onClose={closeLoginModal}
  onSuccess={handleLoginSuccess}
  openRegistrationModal={() => {
    closeLoginModal();
    setShowRegistrationModal(true);
  }}
/>

{/* REGISTRATION MODAL */}
<RegistrationModal
  isOpen={showRegistrationModal}
  onClose={() => setShowRegistrationModal(false)}
  onSuccess={handleRegistrationSuccess}
  openLoginModal={() => {
    setShowRegistrationModal(false);
    openLoginModal();
  }}
/>


      <UpdateProfileForm
        isOpen={showRegistration}
        onClose={() => setShowRegistration(false)}
        onSuccess={handleRegistrationSuccess}
        redirectPath={redirectAfterAuth || undefined}
      />
      <BusinessRegistrationForm
        isOpen={showBusinessRegistration}
        onClose={() => setShowBusinessRegistration(false)}
        onSuccess={() => {
          setShowBusinessRegistration(false);
          // Optionally show a success message or navigate
        }}
      />
    </>
  );
};

export default Header;
