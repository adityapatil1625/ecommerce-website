import { useState, useEffect } from 'react';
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

  useEffect(() => {
    // Clear suggestions if query is too short
    if (query.length < minChars) {
      setSuggestions([]);
      setLoading(false);
      setError(null);
      return;
    }

    // Set loading immediately
    setLoading(true);

    // Debounce the search
    const timeoutId = setTimeout(async () => {
      try {
        setError(null);
        const results = await searchUsersByName(query, 8);
        setSuggestions(results);
      } catch (err) {
        console.error('Search error:', err);
        setError('Failed to search users');
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, debounceMs);

    return () => {
      clearTimeout(timeoutId);
      setLoading(false);
    };
  }, [query, minChars, debounceMs]);

  return { suggestions, loading, error };
};
