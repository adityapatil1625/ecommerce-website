import { createContext, useState, useEffect, ReactNode } from 'react';
import {
  ConfirmationResult,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@config/firebase';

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
  isAdmin: boolean;
  createdAt: Date;
}

// Helper function to check if profile is complete
export const isProfileComplete = (user: UserProfile | null): boolean => {
  if (!user) return false;
  return !!(
    user.name &&
    user.location &&
    user.gender
  );
};

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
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
      console.log('🔧 DEV MODE: Mock OTP sent to', phoneNumber);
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
          isAdmin: true, // Dev users are admins
          createdAt: new Date(),
        };
        setUser(mockUser);
        console.log('🔧 DEV MODE: Mock user logged in', mockUser);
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
        isAdmin: false,
        createdAt: new Date(),
      };
      await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
      setUser(newUser);
    } else {
      setUser(userDoc.data() as UserProfile);
    }
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;

    const updatedUser = { ...user, ...data };

    if (IS_DEV_MODE) {
      // Dev mode: Just update local state
      setUser(updatedUser);
      console.log('🔧 DEV MODE: Profile updated locally', updatedUser);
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
      console.log('🔧 DEV MODE: User logged out');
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
        isAdmin: IS_DEV_MODE ? true : (user?.isAdmin || false), // DEV MODE: All users are admin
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
