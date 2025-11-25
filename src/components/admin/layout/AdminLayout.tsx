import { ReactNode, useState } from 'react';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';
import BusinessMobileSidebar from './BusinessMobileSidebar';
import { useAuth } from '@/hooks/useAuth';
import { UserRole, hasRole } from '@/types/enums';

interface AdminLayoutProps {
  children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const { user } = useAuth();
  const isAdminPanel = hasRole(user?.roles, UserRole.ADMIN);

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Desktop Sidebar - always visible on desktop */}
      <AdminSidebar />

      {/* Mobile Sidebar - only for Business Dashboard */}
      {!isAdminPanel && (
        <BusinessMobileSidebar
          isOpen={isMobileSidebarOpen}
          onToggle={setIsMobileSidebarOpen}
        />
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col w-auto">
        {/* Topbar */}
        <AdminTopbar />

        {/* Page content - add top padding on mobile for business dashboard due to fixed header */}
        <main className={`flex-1 p-4 overflow-y-auto overflow-x-hidden ${!isAdminPanel ? 'pt-16 md:pt-4' : ''}`}>
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
