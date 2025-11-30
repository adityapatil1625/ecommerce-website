import { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Home,
  FileText,
  Users,
  ArrowLeft,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Package,
  BarChart3,
  Wrench
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { UserRole, hasRole } from '@/types/enums';

const AdminSidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  // Determine which dashboard we're in based on the current path
  const isAdminPanel = location.pathname.startsWith('/operations');
  const isBusinessPanel = location.pathname.startsWith('/manage-business');

  // Only show navigation items if BOTH conditions are met:
  // 1. User is on the correct route
  // 2. User has the required role for that panel
  const shouldShowAdminNav = isAdminPanel && hasRole(user?.roles, UserRole.ADMIN);
  const shouldShowBusinessNav = isBusinessPanel && hasRole(user?.roles, UserRole.BUSINESS_OWNER);

  const navItems = shouldShowAdminNav ? [
    { to: '/operations', icon: Home, label: 'Dashboard', end: true },
    { to: '/operations/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/operations/posts', icon: FileText, label: 'Posts' },
    { to: '/operations/businesses', icon: Briefcase, label: 'Businesses' },
    { to: '/operations/products', icon: Package, label: 'Products' },
    { to: '/operations/services', icon: Wrench, label: 'Services' },
    { to: '/operations/users', icon: Users, label: 'Users' },
  ] : shouldShowBusinessNav ? [
    { to: '/manage-business', icon: Home, label: 'Overview', end: true },
    { to: '/manage-business/products', icon: Package, label: 'Products' },
    { to: '/manage-business/services', icon: Briefcase, label: 'Services' },
  ] : [];

  return (
    <aside className={`
      ${isCollapsed ? 'w-16' : 'w-48'}
      bg-white border-r border-gray-200 h-screen sticky top-0 flex flex-col transition-all duration-300
      hidden md:flex
    `}>

      {/* Header */}
      <div className={`border-b border-gray-100 flex items-center justify-between ${isCollapsed ? 'px-5 py-4' : 'px-7 py-3'}`}>
        <div className="flex items-center gap-2 flex-1">
          {!isCollapsed && (
            <h1 className="text-lg font-bold text-blue-900">Humnabad</h1>
          )}
        </div>

        {/* Desktop collapse button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-md hover:bg-gray-100 transition-colors flex-shrink-0"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-5 h-5 text-gray-600" />
          ) : (
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 overflow-y-auto">
        <ul className="space-y-0.5">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive
                    ? `flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-md text-sm font-medium transition-all bg-blue-900 text-white hover:bg-blue-800 hover:text-white`
                    : `flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-md text-sm font-medium transition-all text-gray-700 hover:bg-gray-100 hover:text-gray-900`
                }
                title={isCollapsed ? item.label : ''}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {!isCollapsed && <span>{item.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="px-3 py-2 border-t border-gray-100">
        <Link
          to="/"
          className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-2.5'} px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-md transition-colors`}
          title={isCollapsed ? 'Public Site' : ''}
        >
          <ArrowLeft className="w-5 h-5" />
          {!isCollapsed && <span>Public Site</span>}
        </Link>
      </div>
    </aside>
  );
};

export default AdminSidebar;
