import { useState, useEffect } from 'react';
import { HiMagnifyingGlass, HiShieldCheck, HiShieldExclamation, HiCheck, HiXMark } from 'react-icons/hi2';
import { User } from '@/types/user';
import { UserRole, VerificationType, getRoleBadgeColor } from '@/types/enums';
import { getUsers, updateUserRole, verifyUser, toggleUserVerified } from '@services/firebase/firestore';
import { useAuth } from '@hooks/useAuth';
import toast from 'react-hot-toast';

const UsersManagement = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'manager' | 'verified' | 'regular'>('all');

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

  const handleRoleChange = async (userId: string, newRole: UserRole, userName: string) => {
    if (!currentUser) return;

    if (!confirm(`Are you sure you want to change "${userName}"'s role to ${newRole}?`)) return;

    try {
      await updateUserRole(userId, newRole, currentUser.uid);
      toast.success(`Successfully changed ${userName}'s role to ${newRole}`);
      fetchUsers();
    } catch (error) {
      console.error('Error updating role:', error);
      toast.error('Failed to update role');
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
        await toggleUserVerified(userId, false);
      }
      toast.success(`Successfully ${currentStatus ? 'unverified' : 'verified'} ${userName}`);
      fetchUsers();
    } catch (error) {
      console.error('Error toggling verified status:', error);
      toast.error('Failed to update verified status');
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

  const filteredUsers = users.filter((user) => {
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
      (filterRole === 'manager' && userRole === UserRole.MANAGER) ||
      (filterRole === 'verified' && user.isVerified && userRole === UserRole.USER) ||
      (filterRole === 'regular' && !user.isVerified && userRole === UserRole.USER);

    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users Management</h1>
          <p className="text-gray-600 mt-1">Manage user permissions and verification</p>
        </div>
        <div className="text-sm text-gray-500">
          Total: {users.length} users
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <HiMagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl" />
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
            {['all', 'admin', 'manager', 'verified', 'regular'].map((role) => (
              <button
                key={role}
                onClick={() => setFilterRole(role as typeof filterRole)}
                className={
                  filterRole === role
                    ? 'px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize bg-blue-900 text-white hover:bg-blue-800 hover:text-white'
                    : 'px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                }
              >
                {role}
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
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Activity</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Roles</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUsers.map((user) => (
                  <tr key={user.uid} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-semibold">
                          {user.photoURL ? (
                            <img src={user.photoURL} alt={user.name} className="w-10 h-10 rounded-full" />
                          ) : (
                            user.name?.charAt(0)?.toUpperCase() || 'U'
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{user.name}</p>
                          <p className="text-xs text-gray-500">Joined {formatDate(user.createdAt)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm">
                        {user.phoneNumber && <p className="text-gray-900">{user.phoneNumber}</p>}
                        {user.email && <p className="text-gray-500">{user.email}</p>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">{user.location || 'N/A'}</td>
                    <td className="px-4 py-3 text-sm">
                      <div>
                        <p className="text-gray-900">{user.totalPosts || 0} posts</p>
                        <p className="text-gray-500">{user.totalListings || 0} listings</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        {(() => {
                          const userRole = user.role || (user.isAdmin ? UserRole.ADMIN : UserRole.USER);
                          return (
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleBadgeColor(userRole)}`}>
                              {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
                            </span>
                          );
                        })()}
                        {user.isVerified && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <HiCheck className="inline-block mr-1" />Verified
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {/* Role Dropdown */}
                        <select
                          value={user.role || (user.isAdmin ? UserRole.ADMIN : UserRole.USER)}
                          onChange={(e) => handleRoleChange(user.uid, e.target.value as UserRole, user.name)}
                          className="px-3 py-1.5 rounded-md text-sm border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-white"
                        >
                          <option value={UserRole.ADMIN}>Admin</option>
                          <option value={UserRole.MANAGER}>Manager</option>
                          <option value={UserRole.USER}>User</option>
                        </select>

                        {/* Verify Button */}
                        <button
                          onClick={() => handleVerifyUser(user.uid, user.isVerified, user.name)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm transition-colors ${
                            user.isVerified
                              ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              : 'bg-green-600 text-white hover:bg-green-700'
                          }`}
                        >
                          {user.isVerified ? <><HiShieldExclamation />Unverify</> : <><HiCheck />Verify</>}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600">Total Users</p>
          <p className="text-2xl font-bold text-gray-900">{users.length}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600">Admins</p>
          <p className="text-2xl font-bold text-red-600">
            {users.filter(u => (u.role || (u.isAdmin ? UserRole.ADMIN : UserRole.USER)) === UserRole.ADMIN).length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600">Managers</p>
          <p className="text-2xl font-bold text-blue-600">
            {users.filter(u => u.role === UserRole.MANAGER).length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600">Verified</p>
          <p className="text-2xl font-bold text-green-600">{users.filter(u => u.isVerified).length}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600">Regular Users</p>
          <p className="text-2xl font-bold text-gray-600">
            {users.filter(u => {
              const role = u.role || (u.isAdmin ? UserRole.ADMIN : UserRole.USER);
              return role === UserRole.USER && !u.isVerified;
            }).length}
          </p>
        </div>
      </div>
    </div>
  );
};

export default UsersManagement;
