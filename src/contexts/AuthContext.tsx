import { createContext, useState, useEffect, ReactNode } from 'react';
import {
  ConfirmationResult,
  User as FirebaseUser,
  updateEmail,
  sendEmailVerification,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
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
  roles: UserRole[];
  status: UserStatus;

  // Legacy field
  isAdmin?: boolean;

  // Verification
  isVerified: boolean;
  verificationType: VerificationType;
  verifiedAt: Date | null;
  verifiedBy: string | null;

  createdAt: Date;
}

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
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
  refetchUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAndSetUser = async (firebaseUser: FirebaseUser) => {
    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (userDoc.exists()) {
      const userData = userDoc.data() as UserProfile;

      // Set default values for new fields if missing
      if (!userData.roles || userData.roles.length === 0) {
        userData.roles = [UserRole.USER];
      }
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
  };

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
        await fetchAndSetUser(firebaseUser);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const refetchUser = async () => {
    if (auth.currentUser) {
      await fetchAndSetUser(auth.currentUser);
    }
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;

    if (IS_DEV_MODE) {
      setUser({ ...user, ...data });
      return;
    }

    // Production mode: Update Firestore with merge and update local state
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, data, { merge: true });
    
    setUser({ ...user, ...data });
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
        isAdmin: IS_DEV_MODE ? true : (user?.isAdmin || false),
        hasAdminAccess: IS_DEV_MODE ? true : (user ? hasAdminAccess(user.roles) : false),
        updateProfile,
        logout,
        refetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};