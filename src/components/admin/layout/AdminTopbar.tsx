import { useAuth } from '@hooks/useAuth';
import { HiBell, HiArrowRightOnRectangle } from 'react-icons/hi2';
import { useNavigate } from 'react-router-dom';

const AdminTopbar = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
      <div className="flex items-center justify-between">
        {/* Left: Page title / breadcrumb */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Admin Dashboard</h2>
        </div>

        {/* Right: User info + actions */}
        <div className="flex items-center gap-4">
          {/* Notifications */}
          <button
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors relative"
            aria-label="Notifications"
          >
            <HiBell className="text-xl" />
            {/* Notification badge */}
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          {/* User menu */}
          <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">{user?.name || 'Admin'}</p>
              <p className="text-xs text-gray-500">Administrator</p>
            </div>
            <img
              src={user?.photoURL || 'https://ui-avatars.com/api/?name=Admin&background=1E3A8A&color=fff'}
              alt="Admin"
              className="w-10 h-10 rounded-full border-2 border-primary"
            />
          </div>

          {/* Sign out */}
          <button
            onClick={handleSignOut}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Sign out"
            title="Sign out"
          >
            <HiArrowRightOnRectangle className="text-xl" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;
