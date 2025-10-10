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
      <div className="max-w-[1400px] mx-auto px-6 py-6 min-h-[calc(100vh-80px)]">
        {/* Layout: Sidebar + Content */}
        <div className="flex items-start gap-6">
          {/* Sticky Side Navigation */}
          {showSideNav && <SideNav />}

          {/* Main Content Area - Aligned with search bar */}
          <div className="flex-1 max-w-[850px] ml-16">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentLayout;
