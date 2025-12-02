import { useState, useEffect } from 'react';
import { Search, X, MoreVertical, Eye, Users, Briefcase, Trash2, Shield, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import { User } from '@/types/user';
import { UserRole, getRoleBadgeColor, hasRole } from '@/types/enums';
import { getUsers, addUserRole, removeUserRole, deleteUser } from '@services/firebase/firestore';
import { useAuth } from '@hooks/useAuth';
import toast from 'react-hot-toast';

// Confirmation Modal Component
const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  type = 'warning',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string | React.ReactNode;
  type?: 'warning' | 'danger';
  confirmText?: string;
  cancelText?: string;
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        <div className="text-sm text-gray-600 mb-6">{message}</div>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${
              type === 'danger'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-orange-600 hover:bg-orange-700'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

// Role Badge Component
const RoleBadge = ({
  role,
  isRemovable,
  onRemove,
  showInfo,
  infoMessage,
}: {
  role: UserRole;
  isRemovable?: boolean;
  onRemove?: () => void;
  showInfo?: boolean;
  infoMessage?: string;
}) => {
  const roleLabels: Record<UserRole, string> = {
    [UserRole.ADMIN]: 'Administrator',
    [UserRole.BUSINESS_OWNER]: 'Business Owner',
    [UserRole.BUSINESS_MANAGER]: 'Business Manager',
    [UserRole.USER]: 'User',
    [UserRole.OFFICIAL]: 'Official',
  };

  return (
    <div className="group relative inline-flex items-center">
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(role)}`}>
        {roleLabels[role]}
        {isRemovable && onRemove && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="hover:bg-white/20 rounded-full p-0.5 transition-colors"
            title="Revoke admin access"
          >
            <X className="w-3 h-3" />
          </button>
        )}
        {showInfo && (
          <Info className="w-3 h-3" />
        )}
      </span>
      {showInfo && infoMessage && (
        <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
          <div className="bg-gray-900 text-white text-xs rounded px-3 py-2 whitespace-nowrap">
            {infoMessage}
            <div className="absolute top-full left-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper function to get roles for display
// Hide "User" role if user has other roles, since it's a base role
const getDisplayRoles = (roles: UserRole[]): UserRole[] => {
  if (!roles || roles.length === 0) return [UserRole.USER];
  // If user has only USER role, show it
  if (roles.length === 1 && roles[0] === UserRole.USER) return roles;
  // If user has multiple roles, filter out USER role
  return roles.filter(role => role !== UserRole.USER);
};

// UserCard Component - Reusable mobile card view
const UserCard = ({
  user,
  currentUserId,
  isMenuOpen,
  menuPosition,
  onToggleMenu,
  onViewDetails,
  onGrantAdmin,
  onRevokeAdmin,
  onGrantOfficial,
  onRevokeOfficial,
  onDelete,
}: {
  user: User;
  currentUserId?: string;
  isMenuOpen: boolean;
  menuPosition: 'top' | 'bottom';
  onToggleMenu: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onViewDetails: () => void;
  onGrantAdmin: () => void;
  onRevokeAdmin: () => void;
  onGrantOfficial: () => void;
  onRevokeOfficial: () => void;
  onDelete: () => void;
}) => {
  const userRoles = user.roles || [UserRole.USER];
  const displayRoles = getDisplayRoles(userRoles);
  const isAdmin = hasRole(userRoles, UserRole.ADMIN);
  const isOfficial = hasRole(userRoles, UserRole.OFFICIAL);
  const isSelf = user.uid === currentUserId;

  return (
    <div className="p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-sm flex-shrink-0">
            {user.photoURL ? (
              <img src={user.photoURL} alt={user.name} className="w-10 h-10 rounded-full object-cover" />
            ) : (
              user.name?.charAt(0)?.toUpperCase() || 'U'
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-gray-900 truncate">{user.name}</p>
            <p className="text-xs text-gray-500 truncate">{user.email || user.phoneNumber || 'No contact'}</p>
          </div>
        </div>
        <div className="relative ml-2" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu(e);
            }}
            className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
          >
            <MoreVertical className="w-5 h-5 text-gray-600" />
          </button>
          {isMenuOpen && (
            <div className={`absolute right-0 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-[80vh] overflow-y-auto ${
              menuPosition === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'
            }`}>
              <div className="py-1">
                <button
                  onClick={onViewDetails}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  View Details
                </button>

                <div className="border-t border-gray-100 my-1" />

                {/* Role Management Section */}
                <div className="px-4 py-2 bg-gray-50">
                  <p className="text-xs font-medium text-gray-700 mb-2 text-left">Manage Roles</p>
                  {!isSelf && (
                    <div className="space-y-2">
                      {!isAdmin && (
                        <button
                          onClick={onGrantAdmin}
                          className="w-full px-3 py-1.5 text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 rounded hover:bg-orange-100 transition-colors flex items-center gap-1.5"
                        >
                          <Shield className="w-3 h-3" />
                          Grant Admin Access
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          onClick={onRevokeAdmin}
                          className="w-full px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors flex items-center gap-1.5"
                        >
                          <X className="w-3 h-3" />
                          Revoke Admin Access
                        </button>
                      )}
                      {!isOfficial && (
                        <button
                          onClick={onGrantOfficial}
                          className="w-full px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors flex items-center gap-1.5"
                        >
                          <Shield className="w-3 h-3" />
                          Grant Official Status
                        </button>
                      )}
                      {isOfficial && (
                        <button
                          onClick={onRevokeOfficial}
                          className="w-full px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors flex items-center gap-1.5"
                        >
                          <X className="w-3 h-3" />
                          Revoke Official Status
                        </button>
                      )}
                    </div>
                  )}
                  {isSelf && (
                    <p className="text-xs text-gray-500 italic text-left">You cannot modify your own roles</p>
                  )}
                </div>

                <div className="border-t border-gray-100 my-1" />
                <button
                  onClick={onDelete}
                  disabled={isSelf}
                  className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${
                    isSelf
                      ? 'text-gray-400 cursor-not-allowed'
                      : 'text-red-600 hover:bg-red-50'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  Delete User
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Roles Display */}
      <div className="flex flex-wrap gap-1.5 mb-2">
        {displayRoles.map((role) => (
          <RoleBadge key={role} role={role} />
        ))}
      </div>

      {/* Location */}
      <div className="text-xs text-gray-600">
        <span>{user.location || 'No location'}</span>
      </div>
    </div>
  );
};

const UsersManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'business_owner' | 'regular'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<'top' | 'bottom'>('bottom');
  const [showPolicyInfo, setShowPolicyInfo] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string | React.ReactNode;
    onConfirm: () => void;
    type?: 'warning' | 'danger';
    confirmText?: string;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const { user: currentUser } = useAuth();

  const handleMenuToggle = (userId: string, event: React.MouseEvent<HTMLButtonElement>) => {
    if (openMenuUserId === userId) {
      setOpenMenuUserId(null);
      return;
    }

    // Calculate available space above and below
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const menuHeight = 300;

    // Open upward if more space above, otherwise open downward
    if (spaceAbove > spaceBelow && spaceAbove >= menuHeight) {
      setMenuPosition('top');
    } else {
      setMenuPosition('bottom');
    }

    setOpenMenuUserId(userId);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { users: fetchedUsers } = await getUsers(100);
      setUsers(fetchedUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleGrantAdmin = async (userId: string, userName: string) => {
    if (!currentUser) return;

    setConfirmModal({
      isOpen: true,
      title: '⚠️ Grant Admin Access',
      message: (
        <div>
          <p className="mb-3">You are about to grant admin privileges to <strong>{userName}</strong>.</p>
          <p className="mb-2">Admins can:</p>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>Access the admin portal</li>
            <li>View all users and analytics</li>
            <li>Manage posts, listings, and content</li>
            <li>Promote/demote other admins</li>
          </ul>
          <p className="mt-3 text-orange-600 font-medium">Are you sure you want to proceed?</p>
        </div>
      ),
      onConfirm: async () => {
        try {
          await addUserRole(userId, UserRole.ADMIN, currentUser.uid);
          toast.success(`Successfully granted admin access to ${userName}`);
          fetchUsers();
        } catch (error) {
          console.error('Error granting admin:', error);
          toast.error(error instanceof Error ? error.message : 'Failed to grant admin access');
        }
      },
      type: 'warning',
      confirmText: 'Grant Admin Access',
    });
  };

  const handleRevokeAdmin = async (userId: string, userName: string) => {
    if (!currentUser) return;

    setConfirmModal({
      isOpen: true,
      title: '⚠️ Revoke Admin Access',
      message: (
        <div>
          <p className="mb-3">You are about to remove admin privileges from <strong>{userName}</strong>.</p>
          <p className="mb-2">They will lose access to:</p>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>Admin portal</li>
            <li>User management</li>
            <li>Content moderation</li>
            <li>System analytics</li>
          </ul>
          <p className="mt-3 text-orange-600 font-medium">Are you sure you want to proceed?</p>
        </div>
      ),
      onConfirm: async () => {
        try {
          await removeUserRole(userId, UserRole.ADMIN, currentUser.uid);
          toast.success(`Successfully revoked admin access from ${userName}`);
          fetchUsers();
        } catch (error) {
          console.error('Error revoking admin:', error);
          toast.error(error instanceof Error ? error.message : 'Failed to revoke admin access');
        }
      },
      type: 'danger',
      confirmText: 'Revoke Admin Access',
    });
  };

  const handleGrantOfficial = async (userId: string, userName: string) => {
    if (!currentUser) return;

    setConfirmModal({
      isOpen: true,
      title: '⚠️ Grant Official Status',
      message: (
        <div>
          <p className="mb-3">You are about to grant official status to <strong>{userName}</strong>.</p>
          <p className="mb-2">Official users can:</p>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>Create announcements</li>
            <li>Post official community updates</li>
          </ul>
          <p className="mt-3 text-blue-600 font-medium">Are you sure you want to proceed?</p>
        </div>
      ),
      onConfirm: async () => {
        try {
          await addUserRole(userId, UserRole.OFFICIAL, currentUser.uid);
          toast.success(`Successfully granted official status to ${userName}`);
          fetchUsers();
        } catch (error) {
          console.error('Error granting official status:', error);
          toast.error(error instanceof Error ? error.message : 'Failed to grant official status');
        }
      },
      type: 'warning',
      confirmText: 'Grant Official Status',
    });
  };

  const handleRevokeOfficial = async (userId: string, userName: string) => {
    if (!currentUser) return;

    setConfirmModal({
      isOpen: true,
      title: '⚠️ Revoke Official Status',
      message: (
        <div>
          <p className="mb-3">You are about to remove official status from <strong>{userName}</strong>.</p>
          <p className="mb-2">They will no longer be able to:</p>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>Create announcements</li>
            <li>Post as an official user</li>
          </ul>
          <p className="mt-3 text-orange-600 font-medium">Are you sure you want to proceed?</p>
        </div>
      ),
      onConfirm: async () => {
        try {
          await removeUserRole(userId, UserRole.OFFICIAL, currentUser.uid);
          toast.success(`Successfully revoked official status from ${userName}`);
          fetchUsers();
        } catch (error) {
          console.error('Error revoking official status:', error);
          toast.error(error instanceof Error ? error.message : 'Failed to revoke official status');
        }
      },
      type: 'danger',
      confirmText: 'Revoke Official Status',
    });
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!currentUser) return;

    if (!confirm(`Are you sure you want to delete "${userName}"? This action cannot be undone.`)) return;

    try {
      await deleteUser(userId, currentUser.uid);
      toast.success(`Successfully deleted ${userName}`);
      fetchUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete user');
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const filteredUsers = users
    .filter((user) => {
      const matchesSearch = searchQuery === '' ||
        user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.phoneNumber?.includes(searchQuery) ||
        user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.location?.toLowerCase().includes(searchQuery.toLowerCase());

      const userRoles = user.roles || [UserRole.USER];
      const matchesRole =
        filterRole === 'all' ||
        (filterRole === 'admin' && hasRole(userRoles, UserRole.ADMIN)) ||
        (filterRole === 'business_owner' && hasRole(userRoles, UserRole.BUSINESS_OWNER)) ||
        (filterRole === 'regular' && userRoles.length === 1 && hasRole(userRoles, UserRole.USER));

      return matchesSearch && matchesRole;
    })
    .sort((a, b) => {
      const aDate = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
      const bDate = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
      return bDate - aDate;
    });

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterRole, searchQuery, itemsPerPage]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

  return (
    <div className="space-y-6">
      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        type={confirmModal.type}
        confirmText={confirmModal.confirmText}
      />

      {/* Header */}
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold text-gray-900">Users Management</h1>

        {/* Policy Info Popover */}
        <div className="relative">
          <button
            onClick={() => setShowPolicyInfo(!showPolicyInfo)}
            className="p-1.5 rounded-full hover:bg-gray-100 transition-colors"
            title="Role Management Policy"
          >
            <Info className="w-5 h-5 text-gray-600" />
          </button>

          {showPolicyInfo && (
            <>
              {/* Backdrop */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowPolicyInfo(false)}
              />

              {/* Popover */}
              <div className="absolute left-0 top-full mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                <div className="p-4">
                  <div className="flex items-start gap-2 mb-3">
                    <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <h3 className="font-semibold text-gray-900">Role Management Policy</h3>
                  </div>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li className="flex gap-2">
                      <span className="text-gray-400">•</span>
                      <span><strong>User role:</strong> Base role assigned to all users (cannot be removed)</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-gray-400">•</span>
                      <span><strong>Business Owner role:</strong> Automatically added via business verification process</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-gray-400">•</span>
                      <span><strong>Admin role:</strong> Only role you can manually grant or revoke</span>
                    </li>
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-gray-600" />
            <p className="text-xs text-gray-600">Total Users</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{users.length}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-4 h-4 text-red-600" />
            <p className="text-xs text-gray-600">Admins</p>
          </div>
          <p className="text-3xl font-bold text-red-600">
            {users.filter(u => hasRole(u.roles, UserRole.ADMIN)).length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-4 h-4 text-cyan-600" />
            <p className="text-xs text-gray-600">Officials</p>
          </div>
          <p className="text-3xl font-bold text-cyan-600">
            {users.filter(u => hasRole(u.roles, UserRole.OFFICIAL)).length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <p className="text-xs text-gray-600">Business Owners</p>
          </div>
          <p className="text-3xl font-bold text-blue-600">
            {users.filter(u => hasRole(u.roles, UserRole.BUSINESS_OWNER)).length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by name, phone, email, or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            {['all', 'admin', 'business_owner', 'regular'].map((role) => (
              <button
                key={role}
                onClick={() => setFilterRole(role as typeof filterRole)}
                className={
                  filterRole === role
                    ? 'px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize bg-blue-900 text-white hover:bg-blue-800'
                    : 'px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize bg-gray-100 text-gray-700 hover:bg-gray-200'
                }
              >
                {role === 'business_owner' ? 'Business' : role}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading users...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No users found</p>
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-gray-200">
              {paginatedUsers.map((user) => (
                <UserCard
                  key={user.uid}
                  user={user}
                  currentUserId={currentUser?.uid}
                  isMenuOpen={openMenuUserId === user.uid}
                  menuPosition={menuPosition}
                  onToggleMenu={(e) => handleMenuToggle(user.uid, e)}
                  onViewDetails={() => {
                    setSelectedUser(user);
                    setOpenMenuUserId(null);
                  }}
                  onGrantAdmin={() => {
                    handleGrantAdmin(user.uid, user.name);
                    setOpenMenuUserId(null);
                  }}
                  onRevokeAdmin={() => {
                    handleRevokeAdmin(user.uid, user.name);
                    setOpenMenuUserId(null);
                  }}
                  onGrantOfficial={() => {
                    handleGrantOfficial(user.uid, user.name);
                    setOpenMenuUserId(null);
                  }}
                  onRevokeOfficial={() => {
                    handleRevokeOfficial(user.uid, user.name);
                    setOpenMenuUserId(null);
                  }}
                  onDelete={() => {
                    handleDeleteUser(user.uid, user.name);
                    setOpenMenuUserId(null);
                  }}
                />
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Roles</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedUsers.map((user) => {
                    const userRoles = user.roles || [UserRole.USER];
                    const displayRoles = getDisplayRoles(userRoles);
                    const isAdmin = hasRole(userRoles, UserRole.ADMIN);
                    const isOfficial = hasRole(userRoles, UserRole.OFFICIAL);
                    const isSelf = user.uid === currentUser?.uid;

                    return (
                      <tr key={user.uid} className="hover:bg-gray-50 transition-colors">
                        <td
                          className="px-4 py-3 cursor-pointer"
                          onClick={() => setSelectedUser(user)}
                          title="Click to view user details"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-sm flex-shrink-0">
                              {user.photoURL ? (
                                <img src={user.photoURL} alt={user.name} className="w-10 h-10 rounded-full object-cover" />
                              ) : (
                                user.name?.charAt(0)?.toUpperCase() || 'U'
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900 hover:text-blue-600 transition-colors">{user.name}</p>
                              <p className="text-xs text-gray-500">{user.email || user.phoneNumber || 'No contact'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-700">{user.location || 'N/A'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {displayRoles.map((role) => (
                              <RoleBadge
                                key={role}
                                role={role}
                                showInfo={role !== UserRole.ADMIN}
                                infoMessage={
                                  role === UserRole.USER
                                    ? 'Base role - assigned to all users'
                                    : 'Managed via business verification'
                                }
                              />
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="relative">
                            <button
                              onClick={(e) => handleMenuToggle(user.uid, e)}
                              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                              title="More actions"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openMenuUserId === user.uid && (
                              <>
                                {/* Backdrop to close menu */}
                                <div
                                  className="fixed inset-0 z-10"
                                  onClick={() => {
                                    setOpenMenuUserId(null);
                                  }}
                                />

                                {/* Menu - absolute positioned relative to button */}
                                <div className={`absolute right-0 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-[80vh] overflow-y-auto ${
                                  menuPosition === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'
                                }`}>
                                  <div className="py-1">
                                    <button
                                      onClick={() => {
                                        setSelectedUser(user);
                                        setOpenMenuUserId(null);
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                    >
                                      <Eye className="w-4 h-4" />
                                      View Details
                                    </button>

                                    <div className="border-t border-gray-100 my-1" />

                                    {/* Role Management */}
                                    <div className="px-4 py-2 bg-gray-50">
                                      <p className="text-xs font-medium text-gray-700 mb-2 text-left">Manage Roles</p>

                                      {!isSelf && (
                                        <div className="space-y-2">
                                          {!isAdmin && (
                                            <button
                                              onClick={() => {
                                                handleGrantAdmin(user.uid, user.name);
                                                setOpenMenuUserId(null);
                                              }}
                                              className="w-full px-3 py-1.5 text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 rounded hover:bg-orange-100 transition-colors flex items-center gap-1.5"
                                            >
                                              <Shield className="w-3 h-3" />
                                              Grant Admin Access
                                            </button>
                                          )}

                                          {isAdmin && (
                                            <button
                                              onClick={() => {
                                                handleRevokeAdmin(user.uid, user.name);
                                                setOpenMenuUserId(null);
                                              }}
                                              className="w-full px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors flex items-center gap-1.5"
                                            >
                                              <X className="w-3 h-3" />
                                              Revoke Admin Access
                                            </button>
                                          )}

                                          {!isOfficial && (
                                            <button
                                              onClick={() => {
                                                handleGrantOfficial(user.uid, user.name);
                                                setOpenMenuUserId(null);
                                              }}
                                              className="w-full px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors flex items-center gap-1.5"
                                            >
                                              <Shield className="w-3 h-3" />
                                              Grant Official Status
                                            </button>
                                          )}

                                          {isOfficial && (
                                            <button
                                              onClick={() => {
                                                handleRevokeOfficial(user.uid, user.name);
                                                setOpenMenuUserId(null);
                                              }}
                                              className="w-full px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors flex items-center gap-1.5"
                                            >
                                              <X className="w-3 h-3" />
                                              Revoke Official Status
                                            </button>
                                          )}
                                        </div>
                                      )}

                                      {isSelf && (
                                        <p className="text-xs text-gray-500 italic text-left">You cannot modify your own roles</p>
                                      )}
                                    </div>

                                    <div className="border-t border-gray-100 my-1" />

                                    <button
                                      onClick={() => {
                                        handleDeleteUser(user.uid, user.name);
                                        setOpenMenuUserId(null);
                                      }}
                                      disabled={isSelf}
                                      className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${
                                        isSelf
                                          ? 'text-gray-400 cursor-not-allowed'
                                          : 'text-red-600 hover:bg-red-50'
                                      }`}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      Delete User
                                    </button>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredUsers.length > 10 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center gap-2">
                  <select
                    value={itemsPerPage}
                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                    className="px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white cursor-pointer"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <span className="text-sm text-gray-600">
                    <span className="font-medium text-gray-900">{startIndex + 1}-{Math.min(endIndex, filteredUsers.length)}</span>
                    {' '}of{' '}
                    <span className="font-medium text-gray-900">{filteredUsers.length}</span>
                  </span>
                </div>
                {totalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="inline-flex items-center px-2 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                        // Show first page, last page, current page, and pages around current
                        const showPage = page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1;
                        const showEllipsis = (page === 2 && currentPage > 3) || (page === totalPages - 1 && currentPage < totalPages - 2);

                        if (showEllipsis) {
                          return <span key={page} className="px-2 text-gray-400">...</span>;
                        }

                        if (!showPage) return null;

                        return (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                              currentPage === page
                                ? 'bg-blue-600 text-white font-medium'
                                : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="inline-flex items-center px-2 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">User Details</h2>
              <button
                onClick={() => setSelectedUser(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-xl">
                  {selectedUser.photoURL ? (
                    <img src={selectedUser.photoURL} alt={selectedUser.name} className="w-16 h-16 rounded-full object-cover" />
                  ) : (
                    selectedUser.name?.charAt(0)?.toUpperCase() || 'U'
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{selectedUser.name}</h3>
                  <p className="text-sm text-gray-600">{selectedUser.email || selectedUser.phoneNumber}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Location</p>
                  <p className="text-sm text-gray-900">{selectedUser.location || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Gender</p>
                  <p className="text-sm text-gray-900 capitalize">{selectedUser.gender || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Roles</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {(selectedUser.roles || [UserRole.USER]).map((role) => (
                      <RoleBadge key={role} role={role} />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Joined</p>
                  <p className="text-sm text-gray-900">{formatDate(selectedUser.createdAt)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersManagement;
