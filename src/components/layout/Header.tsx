import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Info,
  Plus,
  ShoppingBag,
  User,
  ChevronUp,
  LogOut,
  UserCircle,
  Settings,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { UserRole, getRoleBadgeColor, BusinessStatus } from '@/types/enums';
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

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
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
          DESKTOP FLOATING CREATE BUTTON
          ======================================== */}
      <button
        className="hidden md:flex items-center justify-center fixed bottom-8 right-8 w-14 h-14 bg-blue-900 text-white rounded-full shadow-2xl hover:bg-blue-950 hover:-translate-y-1 hover:scale-105 active:-translate-y-0.5 active:scale-100 transition-all z-50"
        onClick={handleCreatePost}
        title="Create Post"
      >
        <Plus className="text-2xl" />
      </button>

      {/* ========================================
          DESKTOP SIDEBAR
          ======================================== */}
      <aside className="hidden md:block fixed top-0 left-0 h-screen w-64 lg:w-72 z-40 bg-white border-r border-gray-200 shadow-sm">
        <div className="flex flex-col h-full py-6 px-4 lg:px-6 overflow-y-auto">
        {/* Logo Section */}
        <Link to="/" className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-900 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-base shadow-lg">
            H
          </div>
          <span className="text-xl font-bold text-blue-900 tracking-tight">Humnabad</span>
        </Link>

        {/* Navigation */}
        <nav className="flex flex-col gap-1 flex-1 pb-4">
          <Link
            to="/"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-medium transition-all relative ${
              isActive('/')
                ? 'bg-gradient-to-r from-blue-900/8 to-blue-500/8 text-blue-900 font-semibold before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-0.5 before:h-3/5 before:bg-blue-900 before:rounded-r'
                : 'text-gray-600 hover:bg-blue-900/4 hover:text-blue-900 hover:translate-x-0.5'
            }`}
          >
            {isActive('/') ? <Home className="text-xl flex-shrink-0" /> : <Home className="text-xl flex-shrink-0" />}
            <span>Feed</span>
          </Link>

          <Link
            to="/marketplace"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-medium transition-all relative ${
              isActive('/marketplace')
                ? 'bg-gradient-to-r from-blue-900/8 to-blue-500/8 text-blue-900 font-semibold before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-0.5 before:h-3/5 before:bg-blue-900 before:rounded-r'
                : 'text-gray-600 hover:bg-blue-900/4 hover:text-blue-900 hover:translate-x-0.5'
            }`}
          >
            {isActive('/marketplace') ? <ShoppingBag className="text-xl flex-shrink-0" /> : <ShoppingBag className="text-xl flex-shrink-0" />}
            <span>Marketplace</span>
          </Link>

          <Link
            to="/about"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-medium transition-all relative ${
              isActive('/about')
                ? 'bg-gradient-to-r from-blue-900/8 to-blue-500/8 text-blue-900 font-semibold before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-0.5 before:h-3/5 before:bg-blue-900 before:rounded-r'
                : 'text-gray-600 hover:bg-blue-900/4 hover:text-blue-900 hover:translate-x-0.5'
            }`}
          >
            {isActive('/about') ? <Info className="text-xl flex-shrink-0" /> : <Info className="text-xl flex-shrink-0" />}
            <span>About</span>
          </Link>
        </nav>

        {/* Profile Section - Bottom of Sidebar */}
        <div className="mt-auto pt-4 border-t border-gray-100 relative">
          {/* Profile Dropdown Menu */}
          <div
            className={`absolute bottom-full left-4 right-4 mb-2 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden transition-all ${
              showProfileDropdown ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible translate-y-2'
            }`}
          >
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

          {/* Profile Button */}
          {isAuthenticated && user ? (
            <button
              className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg hover:bg-blue-900/4 transition-all"
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
            >
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  user.name?.charAt(0)?.toUpperCase() || 'U'
                )}
              </div>
              <div className="flex-1 text-left min-w-0 flex flex-col justify-center">
                <span className="text-sm font-semibold text-gray-900 whitespace-nowrap overflow-hidden text-ellipsis leading-tight">
                  {user.name || 'User'}
                </span>
                <span className="text-xs text-gray-500 leading-tight">
                  {(() => {
                    const userRole = user.role || (user.isAdmin ? UserRole.ADMIN : UserRole.USER);
                    return userRole.charAt(0).toUpperCase() + userRole.slice(1);
                  })()}
                </span>
              </div>
              <ChevronUp className={`text-lg text-gray-400 transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`} />
            </button>
          ) : (
            <button
              className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg hover:bg-blue-900/4 transition-all"
              onClick={() => setShowLogin(true)}
            >
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                <User className="text-lg" />
              </div>
              <div className="flex-1 text-left min-w-0 flex flex-col justify-center">
                <span className="text-sm font-semibold text-gray-900 leading-tight">Sign In</span>
                <span className="text-xs text-gray-500 leading-tight">Get started</span>
              </div>
            </button>
          )}
        </div>
        </div>
      </aside>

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
          {isActive('/about') ? <HiInformationCircle className="text-2xl" /> : <HiOutlineInformationCircle className="text-2xl" />}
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
