import { createContext, useState, useEffect, ReactNode } from 'react';
import {
  signInWithPhoneNumber,
  RecaptchaVerifier,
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
  location?: string;
  isAdmin: boolean;
  createdAt: Date;
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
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
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (IS_DEV_MODE) {
      // Dev mode: Skip Firebase initialization
      console.warn('🔧 Running in DEV MODE - Firebase auth bypassed');
      setLoading(false);
      return;
    }

    // Production mode: Initialize Firebase
    try {
      const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
      setRecaptchaVerifier(verifier);

      const unsubscribe = auth.onAuthStateChanged(async (firebaseUser: FirebaseUser | null) => {
        if (firebaseUser) {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            setUser(userDoc.data() as UserProfile);
          }
        } else {
          setUser(null);
        }
        setLoading(false);
      });

      return () => unsubscribe();
    } catch (error) {
      console.error('Firebase initialization error:', error);
      setLoading(false);
    }
  }, []);

  const sendOTP = async (phoneNumber: string): Promise<ConfirmationResult | any> => {
    if (IS_DEV_MODE) {
      // Dev mode: Return mock confirmation
      console.log('🔧 DEV MODE: Mock OTP sent to', phoneNumber);
      return new MockConfirmationResult(phoneNumber);
    }

    // Production mode: Use real Firebase auth
    if (!recaptchaVerifier) throw new Error('RecaptchaVerifier not initialized');
    const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber}`;
    const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, recaptchaVerifier);
    return confirmationResult;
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
    <AuthContext.Provider value={{ user, loading, sendOTP, verifyOTP, updateProfile, logout }}>
      {!IS_DEV_MODE && <div id="recaptcha-container" />}
      {children}
    </AuthContext.Provider>
  );
};
