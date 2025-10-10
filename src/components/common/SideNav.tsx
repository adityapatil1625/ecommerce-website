import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, Info } from 'lucide-react';

const SideNav = () => {
  const location = useLocation();

  const navItems = [
    { label: 'Feeds', value: '/', icon: Home },
    { label: 'Marketplace', value: '/marketplace', icon: ShoppingBag },
    { label: 'About', value: '/about', icon: Info },
  ];

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/feeds';
    }
    return location.pathname === path;
  };

  return (
    <aside className="hidden md:block w-40 flex-shrink-0 sticky top-24 self-start">
      <div className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.value);
          return (
            <Link
              key={item.value}
              to={item.value}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all ${
                active
                  ? 'bg-blue-900 text-white hover:bg-blue-950 hover:text-white'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Icon className="text-lg flex-shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
};

export default SideNav;
