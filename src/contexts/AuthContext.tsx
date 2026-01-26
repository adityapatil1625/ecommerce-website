import { createContext, useState, useEffect, ReactNode } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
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
  roles: UserRole[];
  status: UserStatus;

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
  hasAdminAccess: boolean; // Role-based admin check
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
  refetchUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAndSetUser = async (firebaseUser: FirebaseUser) => {
    try {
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
      } else {
        // User document doesn't exist - create a basic profile
        const newUser = {
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || 'User',
          email: firebaseUser.email || null,
          phoneNumber: firebaseUser.phoneNumber || null,
          photoURL: firebaseUser.photoURL || null,
          location: '',
          gender: null,
          dateOfBirth: null,
          roles: [UserRole.USER],
          status: UserStatus.ACTIVE,
          isVerified: false,
          verificationType: VerificationType.NONE,
          verifiedAt: null,
          verifiedBy: null,
          createdAt: new Date(),
          lastActive: new Date(),
          updatedAt: new Date(),
        };

        try {
          await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
          setUser(newUser);
        } catch (createError) {
          console.warn('Could not create user document, setting temp user:', createError);
          // Still set user even if doc creation fails
          setUser(newUser);
        }
      }
    } catch (error: any) {
      console.error('Error fetching user:', error);
      // Fail gracefully - still authenticate user
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || 'User',
          phoneNumber: firebaseUser.phoneNumber || null,
          email: firebaseUser.email || null,
          photoURL: firebaseUser.photoURL || null,
          location: '',
          gender: null,
          dateOfBirth: null,
          roles: [UserRole.USER],
          status: UserStatus.ACTIVE,
          isVerified: false,
          verificationType: VerificationType.NONE,
          verifiedAt: null,
          verifiedBy: null,
          createdAt: new Date(),
          lastActive: new Date(),
          updatedAt: new Date(),
        });
      }
    }
  };

  useEffect(() => {
    if (IS_DEV_MODE) {
      // Dev mode: Skip Firebase initialization
      console.warn('🔧 Running in DEV MODE - Firebase auth bypassed');
      setLoading(false);
      return;
    }

    // Production mode: Initialize Firebase auth state listener with timeout
    let timeoutId: NodeJS.Timeout;
    let isMounted = true;

    const unsubscribe = auth.onAuthStateChanged(
      async (firebaseUser: FirebaseUser | null) => {
        if (!isMounted) return;

        try {
          if (firebaseUser) {
            await fetchAndSetUser(firebaseUser);
          } else {
            setUser(null);
          }
        } catch (error) {
          console.error('Error fetching user:', error);
          setUser(null);
        }

        if (isMounted) {
          setLoading(false);
        }
      },
      (error) => {
        console.error('Auth state change error:', error);
        if (isMounted) {
          setLoading(false);
        }
      }
    );

    // Safety timeout: if loading takes more than 5 seconds, stop it
    timeoutId = setTimeout(() => {
      if (isMounted && loading) {
        console.warn('Auth initialization timeout - proceeding without user');
        setLoading(false);
      }
    }, 5000);

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      unsubscribe();
    };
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