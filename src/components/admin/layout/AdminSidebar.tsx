import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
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
import { UserRole } from '@/types/enums';

const AdminSidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user } = useAuth();

  const navItems = user?.role === UserRole.ADMIN ? [
    { to: '/operations', icon: Home, label: 'Dashboard', end: true },
    { to: '/operations/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/operations/posts', icon: FileText, label: 'Posts' },
    { to: '/operations/businesses', icon: Briefcase, label: 'Businesses' },
    { to: '/operations/products', icon: Package, label: 'Products' },
    { to: '/operations/services', icon: Wrench, label: 'Services' },
    { to: '/operations/users', icon: Users, label: 'Users' },
  ] : [
    { to: '/manage/business-overview', icon: Home, label: 'Overview', end: true },
    { to: '/manage/businesses-owner', icon: FileText, label: 'Businesses' },
    { to: '/manage/business-products', icon: Package, label: 'Products' },
    { to: '/manage/business-services', icon: Briefcase, label: 'Services' },
  ];

  // Check if user is admin to determine if we need desktop-only layout
  const isAdminPanel = user?.role === UserRole.ADMIN;

  return (
    <>
      {/* Mobile toggle — only for non-admin (business dashboard) */}
      {!isAdminPanel && !isMobileMenuOpen && (
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="md:hidden fixed top-3 left-2 z-50 p-1 rounded-full bg-transparent hover:bg-gray-100 transition-colors"
          aria-label="Open menu"
        >
          <ChevronRight className="w-6 h-6 text-gray-700" />
        </button>
      )}

      {/* Sidebar - Desktop only for admin, responsive for business */}
      <aside className={`
        ${isCollapsed ? 'w-16' : 'w-48'}
        bg-white border-r border-gray-200 h-screen sticky top-0 flex flex-col transition-all duration-300
        ${isAdminPanel ? '' : 'max-md:fixed max-md:left-0 max-md:top-0 max-md:z-40 max-md:w-64'}
        ${isAdminPanel ? '' : (isMobileMenuOpen ? 'max-md:translate-x-0' : 'max-md:-translate-x-full')}
      `}>

        <div className={`border-b border-gray-100 flex items-center justify-between ${isCollapsed ? 'px-5 py-4' : 'px-7 py-3'}`}>
          <div className="flex items-center gap-2 flex-1">
            {(!isCollapsed || isMobileMenuOpen) && (
              <h1 className="text-lg font-bold text-blue-900">Humnabad</h1>
            )}

            {/* Mobile close button — only for non-admin (business dashboard) */}
            {!isAdminPanel && isMobileMenuOpen && (
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="md:hidden ml-auto p-1 rounded-full bg-transparent hover:bg-gray-100 transition-colors"
                aria-label="Close menu"
              >
                <ChevronLeft className="w-5 h-5 text-gray-700" />
              </button>
            )}
          </div>

          {/* Desktop collapse button - always visible */}
          {!isMobileMenuOpen && (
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
          )}
        </div>


        {/* Navigation - Compact */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto">
          <ul className="space-y-0.5">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    isActive
                      ? `flex items-center ${isCollapsed && !isMobileMenuOpen ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-md text-sm font-medium transition-all bg-blue-900 text-white hover:bg-blue-800 hover:text-white`
                      : `flex items-center ${isCollapsed && !isMobileMenuOpen ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-md text-sm font-medium transition-all text-gray-700 hover:bg-gray-100 hover:text-gray-900`
                  }
                  title={isCollapsed && !isMobileMenuOpen ? item.label : ''}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  {(!isCollapsed || isMobileMenuOpen) && <span>{item.label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Footer - Minimal */}
        <div className="px-3 py-2 border-t border-gray-100">
          <Link
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center ${isCollapsed && !isMobileMenuOpen ? 'justify-center' : 'gap-2.5'} px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-md transition-colors`}
            title={isCollapsed && !isMobileMenuOpen ? 'Public Site' : ''}
          >
            <ArrowLeft className="w-5 h-5" />
            {(!isCollapsed || isMobileMenuOpen) && <span>Public Site</span>}
          </Link>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
