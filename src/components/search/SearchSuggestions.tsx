import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@hooks/useAuth';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { User } from '@/types/user';
import { Loader2, MapPin } from 'lucide-react';

interface SearchSuggestionsProps {
  suggestions: User[];
  loading: boolean;
  onSelect: () => void;
  query: string;
  isMobileOverlay?: boolean;
}

const SearchSuggestions = ({ suggestions, loading, onSelect, query, isMobileOverlay = false }: SearchSuggestionsProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openLoginModal } = useLoginModal();

  const handleUserClick = (userId: string, event: React.MouseEvent | React.TouchEvent) => {
    event.preventDefault();
    event.stopPropagation();

    if (!user) return openLoginModal();

    // Navigate to own profile or other user's profile
    const path = user.uid === userId ? '/profile' : `/user/${userId}`;
    navigate(path);
    onSelect();
  };

  if (query.length < 2) {
    return null;
  }

  const containerClasses = isMobileOverlay
    ? "bg-white overflow-hidden"
    : "absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden z-50 max-h-[400px] overflow-y-auto";

  return (
    <div className={containerClasses}>
      {loading && (
        <div className="flex items-center justify-center p-4">
          <Loader2 className="animate-spin text-blue-900" />
          <span className="ml-2 text-sm text-gray-600">{t('nav.searching')}</span>
        </div>
      )}

      {!loading && suggestions.length === 0 && (
        <div className="p-4 text-center text-sm text-gray-500">
          {t('nav.noPeopleFound', { query })}
        </div>
      )}

      {!loading && suggestions.length > 0 && (
        <div className="divide-y divide-gray-100">
          {suggestions.map((user) => (
            <button
              key={user.uid}
              onClick={(e) => handleUserClick(user.uid, e)}
              onTouchEnd={(e) => handleUserClick(user.uid, e)}
              className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 active:bg-gray-100 transition-colors cursor-pointer text-left"
            >
              {/* Avatar */}
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-900 to-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden">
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

              {/* User Info */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">
                  {user.name || 'Unknown User'}
                </p>
                {user.location && (
                  <p className="text-sm text-gray-500 truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 flex-shrink-0" />
                    <span>{user.location}</span>
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchSuggestions;
