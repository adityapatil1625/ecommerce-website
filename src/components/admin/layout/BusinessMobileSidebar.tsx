import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Home,
  Package,
  Briefcase,
  Menu,
  LogOut,
  UserCircle2,
  X
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface BusinessMobileSidebarProps {
  isOpen: boolean;
  onToggle: (open: boolean) => void;
}

const BusinessMobileSidebar = ({ isOpen, onToggle }: BusinessMobileSidebarProps) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    onToggle(false);
    await signOut.mutateAsync();
    navigate('/');
  };

  const navItems = [
    { to: '/manage/business-overview', icon: Home, label: 'Overview', end: true },
    { to: '/manage/business-products', icon: Package, label: 'Products' },
    { to: '/manage/business-services', icon: Briefcase, label: 'Services' },
  ];

  return (
    <>
      {/* Mobile hamburger menu button - only shown when sidebar is closed */}
      <button
        onClick={() => onToggle(true)}
        className={`md:hidden fixed top-2 left-3 z-50 p-2.5 transition-all duration-300 ${
          isOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5 text-gray-700" />
      </button>

      {/* Backdrop - no dimming */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-30"
          onClick={() => onToggle(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Sidebar */}
      <aside className={`
        md:hidden fixed left-0 top-0 z-40 w-56 h-screen
        bg-white border-r border-gray-200 flex flex-col
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Close (X) button - positioned outside sidebar, slides with it */}
        <button
          onClick={() => onToggle(false)}
          className={`absolute top-4 -right-8 p-1.5 transition-opacity duration-300 z-10 ${
            isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          aria-label="Close menu"
        >
          <X className="w-5 h-5 text-gray-700" />
        </button>

        {/* Profile section */}
        <div className="px-4 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <img
              src={user?.photoURL || 'https://ui-avatars.com/api/?name=' + (user?.name || 'User') + '&background=1E3A8A&color=fff'}
              alt={user?.name || 'User'}
              className="w-12 h-12 rounded-full flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">
                {user?.name || 'Business User'}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Business Owner'}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto">
          {/* Business Dashboard section title */}
          <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Business Dashboard
          </div>

          <ul className="space-y-0.5">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={() => onToggle(false)}
                  className={({ isActive }) =>
                    isActive
                      ? 'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all bg-blue-900 text-white hover:bg-blue-800 hover:text-white'
                      : 'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  }
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Additional links */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <ul className="space-y-0.5">
              <li>
                <Link
                  to="/"
                  onClick={() => onToggle(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-all"
                >
                  <Home className="w-5 h-5 flex-shrink-0" />
                  <span>Home</span>
                </Link>
              </li>
              <li>
                <button
                  onClick={() => {
                    onToggle(false);
                    navigate('/profile');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-all"
                >
                  <UserCircle2 className="w-5 h-5 flex-shrink-0" />
                  <span>My Profile</span>
                </button>
              </li>
              <li>
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 transition-all"
                >
                  <LogOut className="w-5 h-5 flex-shrink-0" />
                  <span>Logout</span>
                </button>
              </li>
            </ul>
          </div>
        </nav>
      </aside>
    </>
  );
};

export default BusinessMobileSidebar;
