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
  const { user } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch businesses when user is authenticated and is a business owner
  useEffect(() => {
    if (user && hasRole(user.roles, UserRole.BUSINESS_OWNER)) {
      fetchBusinesses();
    } else {
      setBusinesses([]);
      setSelectedBusinessId(null);
      setLoading(false);
    }
  }, [user]);

  // Auto-select first business if none is selected
  useEffect(() => {
    if (businesses.length > 0 && !selectedBusinessId) {
      setSelectedBusinessId(businesses[0].id);
    }
  }, [businesses, selectedBusinessId]);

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

      // If there was a previously selected business that still exists, keep it
      // Otherwise, if only one business, auto-select it
      const previouslySelectedExists = verifiedBusinesses.some(
        (b) => b.id === selectedBusinessId
      );

      if (!previouslySelectedExists && verifiedBusinesses.length === 1) {
        setSelectedBusinessId(verifiedBusinesses[0].id);
      } else if (!previouslySelectedExists) {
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
