import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Plus,
  ShoppingBag,
  User,
  ChevronDown,
  LogOut,
  UserCircle,
  Settings,
  Briefcase,
  Search,
  X,
  Info,
} from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { UserRole } from '@/types/enums';
import LoginModal from '@components/auth/LoginModal';
import RegistrationForm from '@components/auth/RegistrationForm';
import BusinessRegistrationForm from '@components/business/BusinessRegistrationForm';

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, hasAdminAccess, logout } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);
  const [showBusinessRegistration, setShowBusinessRegistration] = useState(false);
  const [redirectAfterAuth, setRedirectAfterAuth] = useState<string | null>(null);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleCreatePost = () => {
    if (isAuthenticated) {
      // Check if user has completed profile
      if (user && !user.location) {
        setRedirectAfterAuth('/create-post');
        setShowRegistration(true);
      } else {
        navigate('/create-post');
      }
    } else {
      // User not logged in
      setRedirectAfterAuth('/create-post');
      setShowLogin(true);
    }
  };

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
    navigate('/');
  };

  const handleManageProfile = () => {
    setShowProfileDropdown(false);
    navigate('/profile');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const clearSearch = () => {
    setSearchQuery('');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      {/* ========================================
          DESKTOP TOP HEADER
          ======================================== */}
      <header className="hidden md:block fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 shadow-sm">
        <div className="flex items-center justify-between h-16 px-6 max-w-[1400px] mx-auto">
          {/* Left: Logo + Marketplace */}
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-9 h-9 bg-gradient-to-br from-blue-900 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-base shadow-lg">
                H
              </div>
              <span className="text-xl font-bold text-blue-900 tracking-tight">Humnabad</span>
            </Link>

            {/* Marketplace Icon */}
            <Link
              to="/marketplace"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg font-medium transition-all ${
                isActive('/marketplace')
                  ? 'bg-blue-900/10 text-blue-900'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-blue-900'
              }`}
              title="Marketplace"
            >
              <ShoppingBag className="text-xl" />
              <span className="text-sm font-semibold">Marketplace</span>
            </Link>
          </div>

          {/* Center: Search Bar */}
          <div className="flex-1 max-w-xl mx-6">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
              <input
                type="text"
                placeholder="Search posts and people..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="w-full pl-10 pr-10 py-2.5 bg-gray-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="text-lg" />
                </button>
              )}
            </form>
          </div>

          {/* Right: Create Post + Profile */}
          <div className="flex items-center gap-4">
            <button
              className="flex items-center gap-2 px-4 py-2 bg-blue-900 text-white rounded-lg font-medium text-sm shadow-md hover:bg-blue-950 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 transition-all"
              onClick={handleCreatePost}
            >
              <Plus className="text-lg" />
              <span>Post</span>
            </button>

            {/* Profile Section */}
            <div className="relative">
              {isAuthenticated && user ? (
                <button
                  className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-all"
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                >
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      user.name?.charAt(0)?.toUpperCase() || 'U'
                    )}
                  </div>
                  <span className="text-sm font-semibold text-gray-900 max-w-[120px] truncate">
                    {user.name || 'User'}
                  </span>
                  <ChevronDown className={`text-lg text-gray-400 transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`} />
                </button>
              ) : (
                <button
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-all"
                  onClick={() => setShowLogin(true)}
                >
                  <User className="text-lg text-gray-600" />
                  <span className="text-sm font-semibold text-gray-900">Sign In</span>
                </button>
              )}

              {/* Profile Dropdown Menu */}
              {showProfileDropdown && (
                <div className="absolute top-full right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden">
                  <button
                    className="flex items-center gap-3 px-4 py-3 w-full text-gray-900 font-medium hover:bg-blue-900/4 transition-all"
                    onClick={handleManageProfile}
                  >
                    <UserCircle className="text-xl text-gray-600" />
                    <span>Profile</span>
                  </button>
                  <button
                    className="flex items-center gap-3 px-4 py-3 w-full text-gray-900 font-medium hover:bg-blue-900/4 transition-all"
                    onClick={() => {
                      setShowProfileDropdown(false);
                      navigate('/settings');
                    }}
                  >
                    <Settings className="text-xl text-gray-600" />
                    <span>Settings</span>
                  </button>

                  {/* Business Owner Options */}
                  {user && user.role === UserRole.BUSINESS_OWNER && user.businessId && (
                    <>
                      <div className="border-t border-gray-100 my-1" />
                      <button
                        className="flex items-center gap-3 px-4 py-3 w-full text-blue-900 font-semibold hover:bg-blue-900/4 transition-all"
                        onClick={() => {
                          setShowProfileDropdown(false);
                          navigate('/business/dashboard');
                        }}
                      >
                        <Briefcase className="text-xl text-blue-900" />
                        <span>Business Dashboard</span>
                      </button>
                    </>
                  )}

                  {/* Register Business (for regular users) */}
                  {user && user.role === UserRole.USER && !user.hasPendingBusinessRegistration && !user.businessId && (
                    <>
                      <div className="border-t border-gray-100 my-1" />
                      <button
                        className="flex items-center gap-3 px-4 py-3 w-full text-green-700 font-semibold hover:bg-green-50 transition-all"
                        onClick={() => {
                          setShowProfileDropdown(false);
                          setShowBusinessRegistration(true);
                        }}
                      >
                        <Briefcase className="text-xl text-green-700" />
                        <span>Register Business</span>
                      </button>
                    </>
                  )}

                  {/* Pending Business Application */}
                  {user && user.hasPendingBusinessRegistration && (
                    <>
                      <div className="border-t border-gray-100 my-1" />
                      <div className="px-4 py-3 bg-yellow-50">
                        <p className="text-xs text-yellow-800 font-medium">
                          Business registration pending approval
                        </p>
                      </div>
                    </>
                  )}

                  {/* Admin Panel */}
                  {hasAdminAccess && (
                    <>
                      <div className="border-t border-gray-100 my-1" />
                      <button
                        className="flex items-center gap-3 px-4 py-3 w-full text-red-600 font-semibold hover:bg-red-50 transition-all"
                        onClick={() => {
                          setShowProfileDropdown(false);
                          navigate('/admin');
                        }}
                      >
                        <Home className="text-xl text-red-600" />
                        <span>Admin Panel</span>
                      </button>
                    </>
                  )}

                  <div className="border-t border-gray-100 my-1" />
                  <button
                    className="flex items-center gap-3 px-4 py-3 w-full text-red-600 font-medium hover:bg-red-50 transition-all"
                    onClick={handleLogout}
                  >
                    <LogOut className="text-xl text-red-600" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ========================================
          MOBILE TOP HEADER
          ======================================== */}
      <header className="md:hidden sticky top-0 z-40 bg-white border-b border-gray-200 px-4 py-2 shadow-sm">
        <div className="flex justify-between items-center h-12">
          <Link to="/" className="text-xl font-bold text-blue-900 tracking-tight">
            Humnabad
          </Link>

          <button
            className="flex items-center gap-2 px-4 py-2 bg-blue-900 text-white rounded-lg font-medium text-sm shadow-md hover:bg-blue-950 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 transition-all"
            onClick={handleCreatePost}
          >
            <Plus className="text-lg" />
            <span className="hidden sm:inline">Post</span>
          </button>
        </div>
      </header>

      {/* ========================================
          MOBILE BOTTOM NAVIGATION
          ======================================== */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 flex justify-around py-2 shadow-lg">
        <Link
          to="/"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md min-w-[60px] transition-all ${
            isActive('/') ? 'text-blue-900' : 'text-gray-600'
          }`}
        >
          {isActive('/') ? <Home className="text-2xl" /> : <Home className="text-2xl" />}
          <span className="text-xs font-medium mt-0.5">Feed</span>
        </Link>

        <Link
          to="/marketplace"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md min-w-[60px] transition-all ${
            isActive('/marketplace') ? 'text-blue-900' : 'text-gray-600'
          }`}
        >
          {isActive('/marketplace') ? <ShoppingBag className="text-2xl" /> : <ShoppingBag className="text-2xl" />}
          <span className="text-xs font-medium mt-0.5">Market</span>
        </Link>

        <Link
          to="/about"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md min-w-[60px] transition-all ${
            isActive('/about') ? 'text-blue-900' : 'text-gray-600'
          }`}
        >
          {isActive('/about') ? <Info className="text-2xl" /> : <Info className="text-2xl" />}
          <span className="text-xs font-medium mt-0.5">About</span>
        </Link>

        <button
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md min-w-[60px] transition-all ${
            isActive('/profile') ? 'text-blue-900' : 'text-gray-600'
          }`}
          onClick={() => {
            if (isAuthenticated) {
              navigate('/profile');
            } else {
              setShowLogin(true);
            }
          }}
        >
          {isActive('/profile') ? <User className="text-2xl" /> : <User className="text-2xl" />}
          <span className="text-xs font-medium mt-0.5">Profile</span>
        </button>
      </nav>

      {/* ========================================
          MODALS
          ======================================== */}
      <LoginModal
        isOpen={showLogin}
        onClose={() => setShowLogin(false)}
        onSuccess={handleLoginSuccess}
      />
      <RegistrationForm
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
