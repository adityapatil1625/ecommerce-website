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
} from 'lucide-react';

const AdminSidebar = () => {
  const navItems = [
    { to: '/admin', icon: Home, label: 'Dashboard', end: true },
    { to: '/admin/posts', icon: FileText, label: 'Posts' },
    { to: '/admin/marketplace', icon: ShoppingBag, label: 'Marketplace' },
    { to: '/admin/businesses', icon: Briefcase, label: 'Businesses' },
    { to: '/admin/users', icon: Users, label: 'Users' },
    { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/admin/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <aside className="w-56 bg-white border-r border-gray-200 h-screen sticky top-0 flex flex-col">
      {/* Logo/Brand - Compact */}
      <div className="px-4 py-3 border-b border-gray-100">
        <h1 className="text-base font-bold text-blue-900">Humnabad</h1>
        <p className="text-sm text-gray-500">Admin Panel</p>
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
                    ? 'flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-all bg-blue-900 text-white'
                    : 'flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-all text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }
              >
                <item.icon className="text-base flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer - Minimal */}
      <div className="px-3 py-2 border-t border-gray-100">
        <Link
          to="/"
          className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
        >
          <ArrowLeft className="text-sm" />
          <span>Public Site</span>
        </Link>
      </div>
    </aside>
  );
};

export default AdminSidebar;
