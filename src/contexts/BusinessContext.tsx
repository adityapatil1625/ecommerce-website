import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Business } from '@/types/business';
import { getBusinessesByOwnerId } from '@services/firebase/business';
import { useAuth } from '@hooks/useAuth';
import { UserRole, hasRole, BusinessStatus } from '@/types/enums';

interface BusinessContextType {
  businesses: Business[];
  selectedBusiness: Business | null;
  selectedBusinessId: string | null;
  setSelectedBusinessId: (id: string | null) => void;
  loading: boolean;
  refreshBusinesses: () => Promise<void>;
}

const BusinessContext = createContext<BusinessContextType | undefined>(undefined);

export const BusinessProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusinessId, setSelectedBusinessIdState] = useState<string | null>(() => {
    // Initialize from localStorage
    if (typeof window !== 'undefined') {
      return localStorage.getItem('selectedBusinessId');
    }
    return null;
  });
  const [loading, setLoading] = useState(true);

  // Wrapper to persist selectedBusinessId to localStorage
  const setSelectedBusinessId = (id: string | null) => {
    setSelectedBusinessIdState(id);
    if (typeof window !== 'undefined') {
      if (id) {
        localStorage.setItem('selectedBusinessId', id);
      } else {
        localStorage.removeItem('selectedBusinessId');
      }
    }
  };

  // Fetch businesses when user is authenticated and is a business owner
  useEffect(() => {
    // Don't do anything while auth is still loading
    if (authLoading) {
      return;
    }

    if (user && hasRole(user.roles, UserRole.BUSINESS_OWNER)) {
      fetchBusinesses();
    } else {
      // Only clear when user is confirmed to be logged out (not loading)
      setBusinesses([]);
      setSelectedBusinessId(null);
      setLoading(false);
    }
  }, [user, authLoading]);

  const fetchBusinesses = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const userBusinesses = await getBusinessesByOwnerId(user.uid);

      // Filter to only show approved businesses
      const verifiedBusinesses = userBusinesses.filter(
        (b) => b.status === BusinessStatus.APPROVED
      );

      setBusinesses(verifiedBusinesses);

      // Check localStorage for previously selected business
      const savedBusinessId = localStorage.getItem('selectedBusinessId');

      const previouslySelectedExists = savedBusinessId && verifiedBusinesses.some(
        (b) => b.id === savedBusinessId
      );

      if (previouslySelectedExists && savedBusinessId) {
        // Keep the saved selection
        setSelectedBusinessId(savedBusinessId);
      } else if (verifiedBusinesses.length > 0) {
        // Auto-select first business if no valid saved selection
        setSelectedBusinessId(verifiedBusinesses[0].id);
      } else {
        setSelectedBusinessId(null);
      }
    } catch (error) {
      console.error('Error fetching businesses:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshBusinesses = async () => {
    await fetchBusinesses();
  };

  const selectedBusiness =
    businesses.find((b) => b.id === selectedBusinessId) || null;

  return (
    <BusinessContext.Provider
      value={{
        businesses,
        selectedBusiness,
        selectedBusinessId,
        setSelectedBusinessId,
        loading,
        refreshBusinesses,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
};

export const useBusiness = () => {
  const context = useContext(BusinessContext);
  if (context === undefined) {
    throw new Error('useBusiness must be used within a BusinessProvider');
  }
  return context;
};
