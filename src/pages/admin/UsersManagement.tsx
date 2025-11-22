import { useState, useEffect } from 'react';
import { Search, ShieldCheck, ShieldAlert, X, MoreVertical, Eye, Lock, Users, Briefcase, UserCheck, Trash2 } from 'lucide-react';
import { User } from '@/types/user';
import { UserRole, VerificationType, getRoleBadgeColor } from '@/types/enums';
import { getUsers, updateUserRole, verifyUser, toggleUserVerified, deleteUser } from '@services/firebase/firestore';
import { useAuth } from '@hooks/useAuth';
import toast from 'react-hot-toast';

// UserCard Component - Reusable mobile card view
const UserCard = ({
  user,
  currentUserId,
  isMenuOpen,
  onToggleMenu,
  onViewDetails,
  onRoleChange,
  onVerifyToggle,
  onDelete,
}: {
  user: User;
  currentUserId?: string;
  isMenuOpen: boolean;
  onToggleMenu: () => void;
  onViewDetails: () => void;
  onRoleChange: (newRole: UserRole) => void;
  onVerifyToggle: () => void;
  onDelete: () => void;
}) => {
  const userRole = user.role || (user.isAdmin ? UserRole.ADMIN : UserRole.USER);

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
              onToggleMenu();
            }}
            className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
          >
            <MoreVertical className="w-5 h-5 text-gray-600" />
          </button>
          {isMenuOpen && (
            <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
              <div className="py-1">
                <button
                  onClick={onViewDetails}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  View Details
                </button>
                <div className="border-t border-gray-100 my-1" />
                <div className="px-4 py-2">
                  <label className="text-xs text-gray-500 block mb-1">Change Role</label>
                  <select
                    value={userRole}
                    onChange={(e) => onRoleChange(e.target.value as UserRole)}
                    disabled={user.uid === currentUserId}
                    className={`w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary ${
                      user.uid === currentUserId ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value={UserRole.ADMIN}>Admin</option>
                    <option value={UserRole.BUSINESS_OWNER}>Business Owner</option>
                    <option value={UserRole.USER}>User</option>
                  </select>
                </div>
                <div className="border-t border-gray-100 my-1" />
                <button
                  onClick={onVerifyToggle}
                  disabled={user.uid === currentUserId}
                  className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${
                    user.uid === currentUserId
                      ? 'text-gray-400 cursor-not-allowed'
                      : user.isVerified
                      ? 'text-orange-600 hover:bg-orange-50'
                      : 'text-green-600 hover:bg-green-50'
                  }`}
                >
                  {user.isVerified ? (
                    <>
                      <ShieldAlert className="w-4 h-4" />
                      Unverify User
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Verify User
                    </>
                  )}
                </button>
                <div className="border-t border-gray-100 my-1" />
                <button
                  onClick={onDelete}
                  disabled={user.uid === currentUserId}
                  className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${
                    user.uid === currentUserId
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
      <div className="space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Location:</span>
          <span className="text-gray-900 font-medium">{user.location || 'N/A'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Role:</span>
          <span className={`px-2 py-1 rounded text-xs font-medium ${getRoleBadgeColor(userRole)}`}>
            {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Status:</span>
          <div className="flex items-center gap-2">
            {user.isVerified && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 bg-green-50 rounded-full">
                <ShieldCheck className="w-3 h-3 text-green-600" />
                <span className="text-xs font-medium text-green-700">Verified</span>
              </div>
            )}
            {user.isPrivate && <Lock className="w-4 h-4 text-gray-400" />}
            {!user.isVerified && !user.isPrivate && <span className="text-xs text-gray-400">—</span>}
          </div>
        </div>
      </div>
    </div>
  );
};

const UsersManagement = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'business_owner' | 'verified' | 'regular'>('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = () => {
      if (openMenuUserId) {
        setOpenMenuUserId(null);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openMenuUserId]);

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

  const handleRoleChange = async (userId: string, newRole: UserRole, userName: string) => {
    if (!currentUser) return;

    if (!confirm(`Are you sure you want to change "${userName}"'s role to ${newRole}?`)) return;

    try {
      await updateUserRole(userId, newRole, currentUser.uid);
      toast.success(`Successfully changed ${userName}'s role to ${newRole}`);
      fetchUsers();
    } catch (error) {
      console.error('Error updating role:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update role');
    }
  };

  const handleVerifyUser = async (userId: string, currentStatus: boolean, userName: string) => {
    if (!currentUser) return;

    const action = currentStatus ? 'unverify' : 'verify';
    if (!confirm(`Are you sure you want to ${action} "${userName}"?`)) return;

    try {
      if (!currentStatus) {
        // Verifying user
        await verifyUser(userId, VerificationType.MANUAL, currentUser.uid);
      } else {
        // Unverifying user (using legacy function for now)
        await toggleUserVerified(userId, false, currentUser.uid);
      }
      toast.success(`Successfully ${currentStatus ? 'unverified' : 'verified'} ${userName}`);
      fetchUsers();
    } catch (error) {
      console.error('Error toggling verified status:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update verified status');
    }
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
      // Search filter
      const matchesSearch = searchQuery === '' ||
        user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.phoneNumber?.includes(searchQuery) ||
        user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.location?.toLowerCase().includes(searchQuery.toLowerCase());

      // Role filter (support both new role field and legacy isAdmin)
      const userRole = user.role || (user.isAdmin ? UserRole.ADMIN : UserRole.USER);
      const matchesRole =
        filterRole === 'all' ||
        (filterRole === 'admin' && userRole === UserRole.ADMIN) ||
        (filterRole === 'business_owner' && userRole === UserRole.BUSINESS_OWNER) ||
        (filterRole === 'verified' && user.isVerified === true) ||
        (filterRole === 'regular' && userRole === UserRole.USER);

      return matchesSearch && matchesRole;
    })
    .sort((a, b) => {
      // Sort by creation date (newest first)
      const aDate = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
      const bDate = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
      return bDate - aDate;
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users Management</h1>
          <p className="text-gray-600 mt-1">Manage user permissions and verification</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-gray-600" />
            <p className="text-xs text-gray-600">Total Users</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{users.length}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-4 h-4 text-red-600" />
            <p className="text-xs text-gray-600">Admins</p>
          </div>
          <p className="text-3xl font-bold text-red-600">
            {users.filter(u => (u.role || (u.isAdmin ? UserRole.ADMIN : UserRole.USER)) === UserRole.ADMIN).length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <p className="text-xs text-gray-600">Business Owners</p>
          </div>
          <p className="text-3xl font-bold text-blue-600">
            {users.filter(u => u.role === UserRole.BUSINESS_OWNER).length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <UserCheck className="w-4 h-4 text-green-600" />
            <p className="text-xs text-gray-600">Verified</p>
          </div>
          <p className="text-3xl font-bold text-green-600">{users.filter(u => u.isVerified).length}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-all">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-gray-600" />
            <p className="text-xs text-gray-600">Regular Users</p>
          </div>
          <p className="text-3xl font-bold text-gray-600">
            {users.filter(u => {
              const role = u.role || (u.isAdmin ? UserRole.ADMIN : UserRole.USER);
              return role === UserRole.USER && !u.isVerified;
            }).length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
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

          {/* Role Filter */}
          <div className="flex gap-2">
            {['all', 'admin', 'business_owner', 'verified', 'regular'].map((role) => (
              <button
                key={role}
                onClick={() => setFilterRole(role as typeof filterRole)}
                className={
                  filterRole === role
                    ? 'px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize bg-blue-900 text-white hover:bg-blue-800 hover:text-white'
                    : 'px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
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
              {filteredUsers.map((user) => (
                <UserCard
                  key={user.uid}
                  user={user}
                  currentUserId={currentUser?.uid}
                  isMenuOpen={openMenuUserId === user.uid}
                  onToggleMenu={() => setOpenMenuUserId(openMenuUserId === user.uid ? null : user.uid)}
                  onViewDetails={() => {
                    setSelectedUser(user);
                    setOpenMenuUserId(null);
                  }}
                  onRoleChange={(newRole) => {
                    handleRoleChange(user.uid, newRole, user.name);
                    setOpenMenuUserId(null);
                  }}
                  onVerifyToggle={() => {
                    handleVerifyUser(user.uid, user.isVerified, user.name);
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUsers.map((user) => {
                  const userRole = user.role || (user.isAdmin ? UserRole.ADMIN : UserRole.USER);
                  return (
                    <tr key={user.uid} className="hover:bg-gray-50">
                      <td className="px-4 py-3 cursor-pointer" onClick={() => setSelectedUser(user)}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-sm flex-shrink-0">
                            {user.photoURL ? (
                              <img src={user.photoURL} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                            ) : (
                              user.name?.charAt(0)?.toUpperCase() || 'U'
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 truncate">{user.name}</p>
                            <p className="text-xs text-gray-500 truncate">{user.email || user.phoneNumber || 'No contact'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-700 truncate block max-w-[150px]">{user.location || 'N/A'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getRoleBadgeColor(userRole)}`}>
                          {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {user.isVerified && (
                            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-green-50 rounded-full" title="Verified User">
                              <ShieldCheck className="w-4 h-4 text-green-600" />
                              <span className="text-xs font-medium text-green-700">Verified</span>
                            </div>
                          )}
                          {user.isPrivate && (
                            <div title="Private Account">
                              <Lock className="w-4 h-4 text-gray-400" />
                            </div>
                          )}
                          {!user.isVerified && !user.isPrivate && (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuUserId(openMenuUserId === user.uid ? null : user.uid);
                              }}
                              className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
                              title="More actions"
                            >
                              <MoreVertical className="w-4 h-4 text-gray-600" />
                            </button>

                            {openMenuUserId === user.uid && (
                              <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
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
                                  <div className="px-4 py-2">
                                    <label className="text-xs text-gray-500 block mb-1">Change Role</label>
                                    <select
                                      value={userRole}
                                      onChange={(e) => {
                                        handleRoleChange(user.uid, e.target.value as UserRole, user.name);
                                        setOpenMenuUserId(null);
                                      }}
                                      disabled={user.uid === currentUser?.uid}
                                      className={`w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary ${
                                        user.uid === currentUser?.uid ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                                      }`}
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <option value={UserRole.ADMIN}>Admin</option>
                                      <option value={UserRole.BUSINESS_OWNER}>Business Owner</option>
                                      <option value={UserRole.USER}>User</option>
                                    </select>
                                  </div>
                                  <div className="border-t border-gray-100 my-1" />
                                  <button
                                    onClick={() => {
                                      handleVerifyUser(user.uid, user.isVerified, user.name);
                                      setOpenMenuUserId(null);
                                    }}
                                    disabled={user.uid === currentUser?.uid}
                                    className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${
                                      user.uid === currentUser?.uid
                                        ? 'text-gray-400 cursor-not-allowed'
                                        : user.isVerified
                                        ? 'text-orange-600 hover:bg-orange-50'
                                        : 'text-green-600 hover:bg-green-50'
                                    }`}
                                  >
                                    {user.isVerified ? (
                                      <>
                                        <ShieldAlert className="w-4 h-4" />
                                        Unverify User
                                      </>
                                    ) : (
                                      <>
                                        <ShieldCheck className="w-4 h-4" />
                                        Verify User
                                      </>
                                    )}
                                  </button>
                                  <div className="border-t border-gray-100 my-1" />
                                  <button
                                    onClick={() => {
                                      handleDeleteUser(user.uid, user.name);
                                      setOpenMenuUserId(null);
                                    }}
                                    disabled={user.uid === currentUser?.uid}
                                    className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${
                                      user.uid === currentUser?.uid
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedUser(null)}>
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">User Details</h2>
              <button
                onClick={() => setSelectedUser(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* User Profile */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-2xl flex-shrink-0">
                  {selectedUser.photoURL ? (
                    <img src={selectedUser.photoURL} alt={selectedUser.name} className="w-20 h-20 rounded-full object-cover" />
                  ) : (
                    selectedUser.name?.charAt(0)?.toUpperCase() || 'U'
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-gray-900">{selectedUser.name}</h3>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`px-2.5 py-1 rounded text-xs font-medium ${getRoleBadgeColor(selectedUser.role || (selectedUser.isAdmin ? UserRole.ADMIN : UserRole.USER))}`}>
                      {(selectedUser.role || (selectedUser.isAdmin ? UserRole.ADMIN : UserRole.USER)).charAt(0).toUpperCase() + (selectedUser.role || (selectedUser.isAdmin ? UserRole.ADMIN : UserRole.USER)).slice(1)}
                    </span>
                    {selectedUser.isVerified && (
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded bg-green-100 text-green-800 text-xs font-medium">
                        <ShieldCheck className="w-3 h-3" />
                        Verified
                      </span>
                    )}
                    {selectedUser.isPrivate && (
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded bg-gray-100 text-gray-700 text-xs font-medium">
                        <Lock className="w-3 h-3" />
                        Private
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Contact Information</h4>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  {selectedUser.email && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Email</span>
                      <span className="text-sm font-medium text-gray-900">{selectedUser.email}</span>
                    </div>
                  )}
                  {selectedUser.phoneNumber && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Phone</span>
                      <span className="text-sm font-medium text-gray-900">{selectedUser.phoneNumber}</span>
                    </div>
                  )}
                  {selectedUser.location && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Location</span>
                      <span className="text-sm font-medium text-gray-900">{selectedUser.location}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bio */}
              {selectedUser.bio && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Bio</h4>
                  <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-4">{selectedUser.bio}</p>
                </div>
              )}

              {/* Activity Stats */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Activity</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <p className="text-sm text-blue-600 mb-1">Posts</p>
                    <p className="text-2xl font-bold text-blue-900">{selectedUser.totalPosts || 0}</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-green-600 mb-1">Listings</p>
                    <p className="text-2xl font-bold text-green-900">{selectedUser.totalListings || 0}</p>
                  </div>
                </div>
              </div>

              {/* Account Details */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Account Details</h4>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Joined</span>
                    <span className="text-sm font-medium text-gray-900">{formatDate(selectedUser.createdAt)}</span>
                  </div>
                  {selectedUser.lastActive && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Last Active</span>
                      <span className="text-sm font-medium text-gray-900">{formatDate(selectedUser.lastActive)}</span>
                    </div>
                  )}
                  {selectedUser.verifiedAt && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Verified On</span>
                      <span className="text-sm font-medium text-gray-900">{formatDate(selectedUser.verifiedAt)}</span>
                    </div>
                  )}
                  {selectedUser.dateOfBirth && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Date of Birth</span>
                      <span className="text-sm font-medium text-gray-900">{formatDate(selectedUser.dateOfBirth)}</span>
                    </div>
                  )}
                  {selectedUser.gender && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Gender</span>
                      <span className="text-sm font-medium text-gray-900 capitalize">{selectedUser.gender}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Preferences */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Preferences</h4>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Email Notifications</span>
                    <span className={`text-sm font-medium ${selectedUser.emailNotifications ? 'text-green-600' : 'text-gray-400'}`}>
                      {selectedUser.emailNotifications ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Push Notifications</span>
                    <span className={`text-sm font-medium ${selectedUser.pushNotifications ? 'text-green-600' : 'text-gray-400'}`}>
                      {selectedUser.pushNotifications ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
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
