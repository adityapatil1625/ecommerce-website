import {
  signInWithPopup,
  GoogleAuthProvider,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  ConfirmationResult,
  signOut as firebaseSignOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@config/firebase';

// Google Sign-In
export const signInWithGoogle = async (): Promise<FirebaseUser> => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: 'select_account',
  });

  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    // Check if user profile exists in Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));

    if (!userDoc.exists()) {
      // Create new user profile
      const newUser = {
        uid: user.uid,
        name: user.displayName || 'User',
        phoneNumber: user.phoneNumber || '',
        photoURL: user.photoURL || '',
        location: '',
        isAdmin: false,
        createdAt: new Date(),
      };
      await setDoc(doc(db, 'users', user.uid), newUser);
    }

    return user;
  } catch (error) {
    console.error('Google sign-in error:', error);
    throw error;
  }
};

// Phone Authentication - Setup RecaptchaVerifier
export const setupRecaptcha = (containerId: string): RecaptchaVerifier => {
  return new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
    callback: () => {
      // reCAPTCHA solved
    },
    'expired-callback': () => {
      // Response expired
      console.warn('reCAPTCHA expired');
    },
  });
};

// Send OTP to phone number
export const sendOTP = async (
  phoneNumber: string,
  recaptchaVerifier: RecaptchaVerifier
): Promise<ConfirmationResult> => {
  try {
    // Format phone number (ensure +91 prefix for India)
    const formattedPhone = phoneNumber.startsWith('+')
      ? phoneNumber
      : `+91${phoneNumber}`;

    const confirmationResult = await signInWithPhoneNumber(
      auth,
      formattedPhone,
      recaptchaVerifier
    );

    return confirmationResult;
  } catch (error: any) {
    console.error('Send OTP error:', error);

    // Provide more helpful error messages
    if (error.code === 'auth/invalid-app-credential') {
      throw new Error('reCAPTCHA verification failed. Please enable Phone Authentication in Firebase Console.');
    } else if (error.code === 'auth/quota-exceeded') {
      throw new Error('SMS quota exceeded. Please try again later.');
    } else if (error.code === 'auth/captcha-check-failed') {
      throw new Error('reCAPTCHA verification failed. Please try again.');
    }

    throw error;
  }
};

// Verify OTP
export const verifyOTP = async (
  confirmationResult: ConfirmationResult,
  otp: string
): Promise<FirebaseUser> => {
  try {
    const result = await confirmationResult.confirm(otp);
    const user = result.user;

    // Check if user profile exists in Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));

    if (!userDoc.exists()) {
      // Create new user profile
      const newUser = {
        uid: user.uid,
        name: '',
        phoneNumber: user.phoneNumber || '',
        photoURL: user.photoURL || '',
        location: '',
        isAdmin: false,
        createdAt: new Date(),
      };
      await setDoc(doc(db, 'users', user.uid), newUser);
    }

    return user;
  } catch (error) {
    console.error('Verify OTP error:', error);
    throw error;
  }
};

// Sign out
export const signOut = async (): Promise<void> => {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error('Sign out error:', error);
    throw error;
  }
};

// Check if user is authenticated
export const isAuthenticated = (): boolean => {
  return auth.currentUser !== null;
};

// Get current user
export const getCurrentUser = (): FirebaseUser | null => {
  return auth.currentUser;
};
