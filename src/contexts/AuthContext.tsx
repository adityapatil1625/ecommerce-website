import { createContext, useState, useEffect, ReactNode } from 'react';
import {
  signInWithPhoneNumber,
  RecaptchaVerifier,
  ConfirmationResult,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@config/firebase';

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
  sendOTP: (phoneNumber: string) => Promise<ConfirmationResult>;
  verifyOTP: (code: string, confirmationResult: ConfirmationResult) => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);

  useEffect(() => {
    // Initialize RecaptchaVerifier
    const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
    });
    setRecaptchaVerifier(verifier);

    // Listen to auth state
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        // Fetch user profile from Firestore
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
  }, []);

  const sendOTP = async (phoneNumber: string): Promise<ConfirmationResult> => {
    if (!recaptchaVerifier) throw new Error('RecaptchaVerifier not initialized');

    const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber}`;
    const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, recaptchaVerifier);
    return confirmationResult;
  };

  const verifyOTP = async (code: string, confirmationResult: ConfirmationResult) => {
    const result = await confirmationResult.confirm(code);
    const firebaseUser = result.user;

    // Check if user profile exists
    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));

    if (!userDoc.exists()) {
      // New user - create profile (will be completed in next step)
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
    await setDoc(doc(db, 'users', user.uid), updatedUser);
    setUser(updatedUser);
  };

  const logout = async () => {
    await auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, sendOTP, verifyOTP, updateProfile, logout }}>
      <div id="recaptcha-container" />
      {children}
    </AuthContext.Provider>
  );
};
