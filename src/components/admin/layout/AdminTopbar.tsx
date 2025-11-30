import { useState } from 'react';
import { useAuth } from '@hooks/useAuth';
import { LogOut, UserCircle2, Settings, ChevronDown } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getRoleLabelsString, UserRole, hasRole } from '@/types/enums';
import BusinessSelector from '@components/layout/BusinessSelector';

const AdminTopbar = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const handleSignOut = async () => {
    await signOut.mutateAsync();
    navigate('/');
  };

  const handleMenuItemClick = (path: string) => {
    setShowUserDropdown(false);
    navigate(path);
  };

  // Determine which dashboard we're in based on BOTH route and user role
  const isAdminPanel = location.pathname.startsWith('/operations') && hasRole(user?.roles, UserRole.ADMIN);
  const isBusinessPanel = location.pathname.startsWith('/manage-business') && hasRole(user?.roles, UserRole.BUSINESS_OWNER);

  // Menu configuration based on current panel
  const profileMenuItem = isAdminPanel
    ? { path: '/operations/profile', label: 'Manage Profile' }
    : { path: '/profile', label: 'My Profile' };

  const settingsMenuItem = isAdminPanel
    ? { path: '/operations/preferences', label: 'Preferences' }
    : { path: '/manage-business', label: 'Manage Business' };

  return (
    <header className={`bg-white border-b border-gray-200 ${isAdminPanel ? 'sticky top-0 z-20 px-8' : 'fixed md:sticky top-0 w-full z-20 px-5 md:px-8'}`}>
      <div className={`flex items-center justify-between ${isAdminPanel ? 'h-16' : 'h-14 md:h-16'}`}>
        {/* Left: Page title */}
        <h2 className={`font-semibold text-gray-900 ${isAdminPanel ? 'text-xl' : 'text-lg md:text-xl ml-10 md:ml-0'}`}>
          {isAdminPanel ? 'Dashboard' : 'Overview'}
        </h2>

        {/* Right: Business Selector + User dropdown */}
        <div className="flex items-center gap-2">
          {/* Business Selector - Show only for business owners on business panel */}
          {isBusinessPanel && <BusinessSelector />}

          {/* User dropdown - hidden on mobile for business dashboard */}
          <div className={`relative ${isAdminPanel ? '' : 'hidden md:block'}`}>
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              className="flex items-center gap-2 pl-2 pr-1.5 py-1 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <img
                src={user?.photoURL || 'https://ui-avatars.com/api/?name=Admin&background=1E3A8A&color=fff'}
                alt="Admin"
                className="w-9 h-9 rounded-full"
              />
              <div className="text-left hidden sm:block">
                <p className="text-xs font-medium text-gray-900 leading-tight max-w-[120px] truncate">
                  {user?.name || 'Admin'}
                </p>
              </div>
              <ChevronDown className={`text-gray-400 w-5 h-5 transition-transform ${showUserDropdown ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            {showUserDropdown && (
              <>
                {/* Backdrop */}
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowUserDropdown(false)}
                />

                {/* Menu */}
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-1 z-20">
                  {/* User Info */}
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                    {user?.roles && user.roles.length > 0 && (
                      <p className="text-xs text-gray-500 mt-0.5">{getRoleLabelsString(user.roles)}</p>
                    )}
                  </div>

                  {/* Profile Menu Item */}
                  <button
                    onClick={() => handleMenuItemClick(profileMenuItem.path)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <UserCircle2 className="text-base text-gray-500" />
                    <span>{profileMenuItem.label}</span>
                  </button>

                  {/* Settings Menu Item */}
                  <button
                    onClick={() => handleMenuItemClick(settingsMenuItem.path)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <Settings className="text-base text-gray-500" />
                    <span>{settingsMenuItem.label}</span>
                  </button>

                  {/* Logout */}
                  <div className="border-t border-gray-100 mt-1 pt-1">
                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        handleSignOut();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="text-base" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;
