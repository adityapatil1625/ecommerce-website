import { useState } from 'react';
import { useAuth } from '@hooks/useAuth';
import { LogOut, UserCircle2, Settings, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '@/types/enums';

const AdminTopbar = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const handleSignOut = async () => {
    await signOut.mutateAsync();
    navigate('/');
  };

  const isAdminPanel = user?.role === UserRole.ADMIN;

  return (
    <header className={`bg-white border-b border-gray-200 sticky top-0 z-20 ${isAdminPanel ? 'px-8' : 'px-5 md:px-8'}`}>
      <div className={`flex items-center justify-between ${isAdminPanel ? 'h-16' : 'h-14 md:h-16'}`}>
        {/* Left: Page title */}
        <h2 className={`font-semibold text-gray-900 ${isAdminPanel ? 'text-xl' : 'text-lg md:text-xl ml-8 md:ml-0'}`}>{user?.role === UserRole.ADMIN ? "Dashboard" : "Overview"}</h2>

        {/* Right: User dropdown */}
        <div className="flex items-center gap-2">
          {/* User Dropdown */}
          <div className="relative">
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
                    {user?.role && (
                      <p className="text-xs text-gray-500 mt-0.5 capitalize">{user.role}</p>
                    )}
                  </div>

                  {/* Menu Items */}
                  {user?.role === UserRole.ADMIN ?
                 ( <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      navigate('/operations/profile');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <UserCircle2 className="text-base text-gray-500" />
                    <span>Manage Profile</span>
                  </button>
                  ): ( <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    navigate('/profile');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <UserCircle2 className="text-base text-gray-500" />
                  <span>My Profile</span>
                </button>
                )}

                {user?.role === UserRole.ADMIN ?
                 (<button
                    onClick={() => {
                      setShowUserDropdown(false);
                      navigate('/operations/preferences');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <Settings className="text-base text-gray-500" />
                    <span>Preferences</span>
                  </button>
                  ):(
                  <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    navigate('/manage/business-overview');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Settings className="text-base text-gray-500" />
                  <span>Business Dashboard</span>
                </button>)}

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
