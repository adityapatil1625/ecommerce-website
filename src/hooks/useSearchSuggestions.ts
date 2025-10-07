import { useState, useEffect, useCallback } from 'react';
import { searchUsersByName } from '@services/firebase/users';
import { User } from '@/types/user';

/**
 * Hook for search suggestions with debouncing
 * @param query Search query
 * @param minChars Minimum characters before searching (default: 2)
 * @param debounceMs Debounce delay in milliseconds (default: 300)
 * @returns Object with suggestions, loading state, and error
 */
export const useSearchSuggestions = (
  query: string,
  minChars: number = 2,
  debounceMs: number = 300
) => {
  const [suggestions, setSuggestions] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchUsers = useCallback(async (searchTerm: string) => {
    if (searchTerm.length < minChars) {
      setSuggestions([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const results = await searchUsersByName(searchTerm, 8);
      setSuggestions(results);
    } catch (err) {
      console.error('Search error:', err);
      setError('Failed to search users');
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, [minChars]);

  useEffect(() => {
    // Clear suggestions if query is too short
    if (query.length < minChars) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    // Debounce the search
    const timeoutId = setTimeout(() => {
      searchUsers(query);
    }, debounceMs);

    return () => clearTimeout(timeoutId);
  }, [query, minChars, debounceMs, searchUsers]);

  return { suggestions, loading, error };
};
