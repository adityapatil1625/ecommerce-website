import { createContext, useState, useEffect, ReactNode } from 'react';
import {
  ConfirmationResult,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@config/firebase';
import { UserRole, UserStatus, VerificationType, hasAdminAccess } from '@/types/enums';

// Development mode flag
const IS_DEV_MODE = import.meta.env.DEV && !import.meta.env.VITE_FIREBASE_API_KEY;

export interface UserProfile {
  uid: string;
  name: string;
  phoneNumber: string;
  email?: string;
  photoURL?: string;
  location?: string;
  gender?: 'male' | 'female' | 'other';
  dateOfBirth?: Date;
  emailNotifications?: boolean;

  // Role-based access control
  roles: UserRole[]; // New: Array of roles
  status: UserStatus;

  // Legacy fields - keep for backward compatibility during migration
  role?: UserRole; // @deprecated - use roles array instead
  isAdmin?: boolean; // @deprecated - use roles array instead

  // Verification
  isVerified: boolean;
  verificationType: VerificationType;
  verifiedAt: Date | null;
  verifiedBy: string | null;

  createdAt: Date;
}

// Helper function to convert legacy single role to roles array
const convertLegacyRoleToRoles = (role: UserRole): UserRole[] => {
  switch (role) {
    case UserRole.ADMIN:
      return [UserRole.USER, UserRole.ADMIN];
    case UserRole.BUSINESS_OWNER:
      return [UserRole.USER, UserRole.BUSINESS_OWNER];
    case UserRole.USER:
      return [UserRole.USER];
    default:
      return [UserRole.USER];
  }
};

// Helper function to check if profile is complete
export const isProfileComplete = (user: UserProfile | null): boolean => {
  if (!user) return false;
  return !!(
    user.name &&
    user.phoneNumber &&
    user.location &&
    user.gender
  );
};

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean; // Keep for backward compatibility
  hasAdminAccess: boolean; // New role-based check
  sendOTP: (phoneNumber: string) => Promise<ConfirmationResult | any>;
  verifyOTP: (code: string, confirmationResult?: ConfirmationResult | any) => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock confirmation result for dev mode
class MockConfirmationResult {
  constructor(private phoneNumber: string) {}

  async confirm(code: string) {
    // In dev mode, accept any 6-digit code
    if (code.length === 6) {
      return {
        user: {
          uid: 'dev-user-' + Date.now(),
          phoneNumber: this.phoneNumber,
        }
      };
    }
    throw new Error('Invalid OTP');
  }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (IS_DEV_MODE) {
      // Dev mode: Skip Firebase initialization
      console.warn('🔧 Running in DEV MODE - Firebase auth bypassed');
      setLoading(false);
      return;
    }

    // Production mode: Initialize Firebase auth state listener
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data() as UserProfile;

          // Migration logic: Convert legacy single role to roles array
          if (!userData.roles || userData.roles.length === 0) {
            // If user has isAdmin but no role field, infer role
            if (userData.isAdmin && !userData.role) {
              userData.role = UserRole.ADMIN;
            } else if (!userData.role) {
              userData.role = UserRole.USER;
            }

            // Convert the single role to roles array
            userData.roles = convertLegacyRoleToRoles(userData.role);
          }

          // Set default values for new fields if missing
          if (!userData.status) userData.status = UserStatus.ACTIVE;
          if (userData.isVerified === undefined) userData.isVerified = false;
          if (!userData.verificationType) userData.verificationType = VerificationType.NONE;
          if (!userData.verifiedAt) userData.verifiedAt = null;
          if (!userData.verifiedBy) userData.verifiedBy = null;

          // Ensure photoURL is included
          setUser({
            ...userData,
            photoURL: firebaseUser.photoURL || userData.photoURL
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const sendOTP = async (phoneNumber: string): Promise<ConfirmationResult | any> => {
    if (IS_DEV_MODE) {
      // Dev mode: Return mock confirmation
      return new MockConfirmationResult(phoneNumber);
    }

    // Production mode: This method is deprecated in favor of the new auth flow in useAuth hook
    throw new Error('sendOTP is deprecated. Use the LoginModal component with setupRecaptcha instead.');
  };

  const verifyOTP = async (code: string, confirmationResult?: ConfirmationResult | any) => {
    if (IS_DEV_MODE) {
      // Dev mode: Create mock user
      if (confirmationResult && code.length === 6) {
        const mockUser: UserProfile = {
          uid: 'dev-user-' + Date.now(),
          name: 'Dev User',
          phoneNumber: confirmationResult.phoneNumber || '+919999999999',
          location: 'Humnabad',
          roles: [UserRole.USER, UserRole.ADMIN], // Dev users are admins
          status: UserStatus.ACTIVE,
          isVerified: true,
          verificationType: VerificationType.PHONE,
          verifiedAt: new Date(),
          verifiedBy: null,
          // Legacy fields for backward compatibility
          role: UserRole.ADMIN,
          isAdmin: true,
          createdAt: new Date(),
        };
        setUser(mockUser);
        return;
      }
      throw new Error('Invalid OTP');
    }

    // Production mode: Use real Firebase auth
    if (!confirmationResult) throw new Error('No confirmation result');
    const result = await confirmationResult.confirm(code);
    const firebaseUser = result.user;

    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));

    if (!userDoc.exists()) {
      const newUser: UserProfile = {
        uid: firebaseUser.uid,
        name: '',
        phoneNumber: firebaseUser.phoneNumber || '',
        location: '',
        roles: [UserRole.USER], // Default to regular user
        status: UserStatus.PENDING_VERIFICATION,
        isVerified: false,
        verificationType: VerificationType.NONE,
        verifiedAt: null,
        verifiedBy: null,
        // Legacy fields for backward compatibility
        role: UserRole.USER,
        isAdmin: false,
        createdAt: new Date(),
      };
      await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
      setUser(newUser);
    } else {
      const userData = userDoc.data() as UserProfile;

      // Migration logic: Convert legacy single role to roles array
      if (!userData.roles || userData.roles.length === 0) {
        // If user has isAdmin but no role field, infer role
        if (userData.isAdmin && !userData.role) {
          userData.role = UserRole.ADMIN;
        } else if (!userData.role) {
          userData.role = UserRole.USER;
        }

        // Convert the single role to roles array
        userData.roles = convertLegacyRoleToRoles(userData.role);
      }

      // Set default values for new fields if missing
      if (!userData.status) userData.status = UserStatus.ACTIVE;
      if (userData.isVerified === undefined) userData.isVerified = false;
      if (!userData.verificationType) userData.verificationType = VerificationType.NONE;
      if (!userData.verifiedAt) userData.verifiedAt = null;
      if (!userData.verifiedBy) userData.verifiedBy = null;

      setUser(userData);
    }
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;

    const updatedUser = { ...user, ...data };

    if (IS_DEV_MODE) {
      // Dev mode: Just update local state
      setUser(updatedUser);
      return;
    }

    // Production mode: Update Firestore
    await setDoc(doc(db, 'users', user.uid), updatedUser);
    setUser(updatedUser);
  };

  const logout = async () => {
    if (IS_DEV_MODE) {
      // Dev mode: Just clear local state
      setUser(null);
      return;
    }

    // Production mode: Sign out from Firebase
    await auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isAdmin: IS_DEV_MODE ? true : (user?.isAdmin || false), // Legacy, kept for backward compatibility
        hasAdminAccess: IS_DEV_MODE ? true : (user ? hasAdminAccess(user.roles) : false), // Role-based check using roles array
        sendOTP,
        verifyOTP,
        updateProfile,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
