import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Home,
  FileText,
  ShoppingBag,
  Users,
  BarChart3,
  Settings,
  ArrowLeft,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Package
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/types/enums';

const AdminSidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const{user} = useAuth();

  const navItems = user?.role === UserRole.ADMIN?[
    { to: '/admin', icon: Home, label: 'Dashboard', end: true },
    { to: '/admin/posts', icon: FileText, label: 'Posts' },
    { to: '/admin/marketplace', icon: ShoppingBag, label: 'Marketplace' },
    { to: '/admin/businesses', icon: Briefcase, label: 'Businesses' },
    { to: '/admin/users', icon: Users, label: 'Users' },
    { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/admin/settings', icon: Settings, label: 'Settings' },
  ] :[
    { to: '/manage/business-overview', icon: Home, label: 'Overview', end: true },
    { to: '/manage/businesses-owner', icon: FileText, label: 'Businesses' }, 
    { to: '/manage/business-products', icon: Package, label: 'Products' },
    { to: '/manage/business-services', icon: Briefcase, label: 'Services' },
  ];

  return (
    <aside className={`${isCollapsed ? 'w-16' : 'w-48'} bg-white border-r border-gray-200 h-screen sticky top-0 flex flex-col transition-all duration-300`}>
      {/* Logo/Brand - Compact */}
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        {!isCollapsed && (
          <div>
            <h1 className="text-lg font-bold text-blue-900">Humnabad</h1>
          </div>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-md hover:bg-gray-100 transition-colors ml-auto"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-600" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          )}
        </button>
      </div>

      {/* Navigation - Compact */}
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

      {/* Footer - Minimal */}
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
