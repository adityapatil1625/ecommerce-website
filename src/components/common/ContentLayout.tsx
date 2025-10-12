import { ReactNode } from 'react';
import SideNav from './SideNav';

interface ContentLayoutProps {
  children: ReactNode;
  showSideNav?: boolean;
}

const ContentLayout = ({ children, showSideNav = true }: ContentLayoutProps) => {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Container matching header width */}
      <div className="max-w-[1400px] mx-auto px-4 md:px-6 py-4 md:py-6 min-h-[calc(100vh-80px)]">
        {/* Layout: Sidebar + Content */}
        <div className="flex items-start gap-6">
          {/* Sticky Side Navigation - Hidden on mobile */}
          {showSideNav && <div className="hidden md:block"><SideNav /></div>}

          {/* Main Content Area - Full width on mobile, aligned with search bar on desktop */}
          <div className="flex-1 w-full md:max-w-[850px] md:ml-28">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentLayout;
