import { MapPin, MoreVertical, Pencil, LogOut } from 'lucide-react';
import { User } from '@/types/user';
import { UserProfile } from '@/contexts/AuthContext';
import { UserRole } from '@/types/enums';
import { useTranslation } from 'react-i18next';

interface ProfileCardProps {
  user: User | UserProfile;
  postsCount?: number;
  isOwnProfile?: boolean;
  showMenu?: boolean;
  menuOpen?: boolean;
  onMenuToggle?: () => void;
  onEditProfile?: () => void;
  onLogout?: () => void;
  onManageBusiness?: () => void;
  showManageBusiness?: boolean;
  menuRef?: React.RefObject<HTMLDivElement>;
}

const ProfileCard = ({
  user,
  postsCount = 0,
  isOwnProfile = false,
  showMenu = false,
  menuOpen = false,
  onMenuToggle,
  onEditProfile,
  onLogout,
  onManageBusiness,
  showManageBusiness = false,
  menuRef,
}: ProfileCardProps) => {
  const { t } = useTranslation();

  // Use different gradient for own profile vs public profile
  const gradientClass = isOwnProfile
    ? 'bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500'
    : 'bg-gradient-to-br from-blue-900 to-blue-600';

  return (
    <div className="bg-white rounded-2xl shadow-sm mb-6" style={{ overflow: 'visible' }}>
      {/* Gradient Header Section */}
      <div className={`${gradientClass} h-24 md:h-32 rounded-t-2xl`}></div>

      {/* White Hero Section with Avatar and Info */}
      <div className="px-4 md:px-6 pb-2 md:pb-4 relative rounded-b-2xl">
        {/* Avatar and Info Section */}
        <div className="flex items-start gap-[0.5rem] md:gap-[1rem] -mt-12 md:-mt-16">
          {/* Avatar */}
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-white p-1 shadow-lg flex-shrink-0">
            <div className={`w-full h-full rounded-full ${gradientClass} flex items-center justify-center text-white font-bold text-3xl md:text-4xl overflow-hidden`}>
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                user.name?.charAt(0)?.toUpperCase() || 'U'
              )}
            </div>
          </div>

          {/* Name and Stats - Right of Avatar */}
          <div className="flex-1 pt-[1rem] md:pt-[1.6rem] flex flex-col gap-[0.8rem] md:gap-[1.2rem]">
            {/* Name and Badge */}
            <div className="flex items-center gap-2">
              <h1 className="text-xl md:text-2xl font-bold text-white">
                {user.name || t('profile.noNameSet')}
              </h1>
              {user.roles?.includes(UserRole.ADMIN) && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gradient-to-r from-red-500 to-pink-500 text-white">
                  {t('profile.admin')}
                </span>
              )}
            </div>

            {/* Location and Posts Count */}
            <div className="flex items-center gap-3">
              {/* Location */}
              {user.location && (
                <p className="text-gray-600 flex items-center gap-1 text-sm">
                  <MapPin size={14} className="flex-shrink-0" />
                  <span>{user.location}</span>
                </p>
              )}

              {/* Total Posts Count - only show on own profile */}
              {isOwnProfile && (
                <div className="flex items-center gap-1 text-sm">
                  <span className="text-gray-600">
                    <span className="font-bold">{postsCount}</span>{' '}
                    <span className="text-xs">{t('profile.posts')}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions - Manage Business and 3-dot menu (only for own profile) */}
        {isOwnProfile && showMenu && (
          <div className="flex items-center justify-end gap-2 mr-[-0.5rem]">
            {/* Manage Business Button */}
            {showManageBusiness && (
              <button
                onClick={onManageBusiness}
                className="inline-flex items-center justify-center px-2.5 py-1 md:px-3 md:py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-all text-[11px] md:text-xs font-semibold"
                style={{ border: '1px solid #2563eb' }}
                title={t('profile.manageBusiness')}
              >
                {t('profile.manageBusiness')}
              </button>
            )}

            {/* 3-dot menu */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={onMenuToggle}
                className="p-2 rounded-full transition-all"
                aria-label={t('profile.profileMenu')}
              >
                <MoreVertical size={20} className="text-gray-700" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-2xl border border-gray-200 py-1.5 z-[1000]">
                  <button
                    onClick={onEditProfile}
                    className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                  >
                    <Pencil size={16} />
                    <span>{t('nav.editProfile')}</span>
                  </button>
                  <button
                    onClick={onLogout}
                    className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                  >
                    <LogOut size={16} />
                    <span>{t('nav.logout')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileCard;
