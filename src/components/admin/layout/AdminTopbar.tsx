import { useState } from 'react';
import { useAuth } from '@hooks/useAuth';
import { HiBell, HiArrowRightOnRectangle, HiUserCircle, HiCog6Tooth, HiChevronDown } from 'react-icons/hi2';
import { useNavigate } from 'react-router-dom';

const AdminTopbar = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className="bg-white border-b border-gray-200 px-4 sticky top-0 z-20">
      <div className="flex items-center justify-between h-12">
        {/* Left: Page title - Minimal */}
        <h2 className="text-sm font-semibold text-gray-900">Dashboard</h2>

        {/* Right: Notifications + User dropdown */}
        <div className="flex items-center gap-2">
          {/* Notifications */}
          <button
            className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-md transition-colors relative"
            aria-label="Notifications"
          >
            <HiBell className="text-base" />
            {/* Notification badge */}
            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full"></span>
          </button>

          {/* User Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              className="flex items-center gap-2 pl-2 pr-1.5 py-1 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <img
                src={user?.photoURL || 'https://ui-avatars.com/api/?name=Admin&background=1E3A8A&color=fff'}
                alt="Admin"
                className="w-7 h-7 rounded-md"
              />
              <div className="text-left hidden sm:block">
                <p className="text-xs font-medium text-gray-900 leading-tight max-w-[120px] truncate">
                  {user?.name || 'Admin'}
                </p>
              </div>
              <HiChevronDown className={`text-gray-400 text-sm transition-transform ${showUserDropdown ? 'rotate-180' : ''}`} />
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
                    <p className="text-sm font-medium text-gray-900">{user?.name || 'Admin'}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{user?.email || 'admin@humnabad.com'}</p>
                  </div>

                  {/* Menu Items */}
                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      navigate('/admin/profile');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <HiUserCircle className="text-base text-gray-500" />
                    <span>Manage Profile</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      navigate('/admin/preferences');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <HiCog6Tooth className="text-base text-gray-500" />
                    <span>Preferences</span>
                  </button>

                  <div className="border-t border-gray-100 mt-1 pt-1">
                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        handleSignOut();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <HiArrowRightOnRectangle className="text-base" />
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
