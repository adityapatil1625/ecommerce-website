import { NavLink } from 'react-router-dom';
import {
  HiHome,
  HiDocumentText,
  HiShoppingBag,
  HiUsers,
  HiChartBar,
  HiCog,
} from 'react-icons/hi2';

const AdminSidebar = () => {
  const navItems = [
    { to: '/admin', icon: HiHome, label: 'Dashboard', end: true },
    { to: '/admin/posts', icon: HiDocumentText, label: 'Posts' },
    { to: '/admin/marketplace', icon: HiShoppingBag, label: 'Marketplace' },
    { to: '/admin/users', icon: HiUsers, label: 'Users' },
    { to: '/admin/analytics', icon: HiChartBar, label: 'Analytics' },
    { to: '/admin/settings', icon: HiCog, label: 'Settings' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 h-screen sticky top-0 flex flex-col">
      {/* Logo/Brand */}
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-primary">Humnabad</h1>
        <p className="text-sm text-gray-500 mt-1">Admin Panel</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`
                }
              >
                <item.icon className="text-xl" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 text-xs text-gray-500">
        © 2025 Humnabad
      </div>
    </aside>
  );
};

export default AdminSidebar;
