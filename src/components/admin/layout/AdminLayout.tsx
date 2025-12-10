import { ReactNode, useState } from 'react';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';
import BusinessMobileSidebar from './BusinessMobileSidebar';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { UserRole, hasRole } from '@/types/enums';

interface AdminLayoutProps {
  children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  // Determine which dashboard we're in based on BOTH route and user role for security
  // This ensures UI elements are only shown when BOTH conditions are met:
  // 1. User is on the correct route
  // 2. User has the required role
  const isBusinessPanel = location.pathname.startsWith('/manage-business') && hasRole(user?.roles, UserRole.BUSINESS_OWNER);

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Desktop Sidebar - always visible on desktop */}
      <AdminSidebar />

      {/* Mobile Sidebar - only for Business Dashboard */}
      {isBusinessPanel && (
        <BusinessMobileSidebar
          isOpen={isMobileSidebarOpen}
          onToggle={setIsMobileSidebarOpen}
        />
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <AdminTopbar />

        {/* Page content - add top padding on mobile for business dashboard due to fixed header */}
        <main className={`flex-1 p-4 overflow-y-auto overflow-x-hidden ${isBusinessPanel ? 'pt-16 md:pt-4' : ''}`}>
          <div className="max-w-[1600px] mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
